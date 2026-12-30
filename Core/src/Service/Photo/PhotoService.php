<?php
    namespace Core\Service\Photo;

    use Common\Client\Cache\CacheClient;
    use Common\Client\Http\HttpClient;
    use Common\Client\Http\HttpMethod;
    use Core\Client\CloudStorage\CloudStorageClient;
    use Core\Client\Database\DatabaseClient;
    use Core\Client\Database\TransactionManager;
    use Core\Client\Embedding\EmbeddingClient;
    use Core\Client\Google\GoogleClient;
    use Core\Client\Translation\TranslationClient;
    use Core\Common\CommonConstants;
    use Core\Event\Event;
    use Core\Event\EventPublisher;
    use Core\Service\Place\PlaceIdentifier;

    class PhotoService {

        private const PENDING_PHOTOS_EXPIRATION_INTERVAL = CommonConstants::ONE_HOUR_SECONDS;
        
        private const ALBUM_PHOTOS_CACHE_KEY_FORMAT = "PhotoService:AlbumPhotos:%s";
        private const ALBUM_PHOTOS_CACHE_TTL = 1800;

        private const PENDING_PHOTO_EMBEDDING_CACHE_KEY_FORMAT = "PhotoService:PendingPhotos:Embeddings:%s";
        private const PENDING_PHOTO_EMBEDDING_CACHE_TTL = self::PENDING_PHOTOS_EXPIRATION_INTERVAL;

        private const PHOTO_EMBEDDING_CACHE_KEY_FORMAT = "PhotoService:AlbumPhotos:Embeddings:%s";
        private const PHOTO_EMBEDDING_CACHE_TTL = CommonConstants::ONE_DAY_SECONDS;

        private const GET_PHOTO_EMBEDDING_RETRY_COUNT = 3;

        private const CREATE_PENDING_PHOTOS_BATCH_SIZE = 50;

        private const UPDATE_ALBUM_LOCK_FORMAT = "PhotoService:Lock:UpdateAlbum:%s";
        private const UPDATE_ALBUM_LOCK_TTL = 120;

        private const TRASH_ALBUM_NAME = "Trash bin";
        private const TRASH_ALBUM_NAME_LANGUAGE = "en";
        private const TRASH_ALBUM_LOCK_KEY = "PhotoService:Lock:TrashAlbum";
        private const TRASH_ALBUM_LOCK_TTL = 30;

        private readonly PhotoMapper $photoMapper;
        private readonly EmbeddingClient $embeddingClient;
        private readonly GoogleClient $googleClient;        
        private readonly EventPublisher $eventPublisher;
        private readonly CloudStorageClient $cloudStorageClient;        
        private readonly CacheClient $distributedCacheClient;
        private readonly HttpClient $httpClient;
        private readonly TransactionManager $transactionManager;
        private readonly TranslationClient $translationClient;

        private readonly string $coreBaseUrl;
        private readonly string $albumThumbnailBucket;
        private readonly int $thumbnailWidth;
        private readonly int $thumbnailHeight;
        private readonly int $embeddingWidth;
        private readonly int $embeddingHeight;
        private readonly string $defaultLanguage;

        public function __construct(DatabaseClient $databaseClient, EmbeddingClient $embeddingClient, GoogleClient $googleClient,
            EventPublisher $eventPublisher, CloudStorageClient $cloudStorageClient, CacheClient $distributedCacheClient,
            HttpClient $httpClient, TranslationClient $translationClient, string $coreBaseUrl, string $albumThumbnailBucket, int $thumbnailWidth,
            int $thumbnailHeight, int $embeddingWidth, int $embeddingHeight, int $indoorPhotoIsoThreshold, string $defaultLanguage) {
            $this->photoMapper = new PhotoMapper($databaseClient, $googleClient, $indoorPhotoIsoThreshold);
            $this->embeddingClient = $embeddingClient;
            $this->googleClient = $googleClient;
            $this->eventPublisher = $eventPublisher;
            $this->cloudStorageClient = $cloudStorageClient;
            $this->distributedCacheClient = $distributedCacheClient;
            $this->transactionManager = $databaseClient;
            $this->httpClient = $httpClient;
            $this->translationClient = $translationClient;
            $this->coreBaseUrl = $coreBaseUrl;
            $this->albumThumbnailBucket = $albumThumbnailBucket;
            $this->thumbnailWidth = $thumbnailWidth;
            $this->thumbnailHeight = $thumbnailHeight;
            $this->embeddingWidth = $embeddingWidth;
            $this->embeddingHeight = $embeddingHeight;
            $this->defaultLanguage = $defaultLanguage;
        }

        public function getAllAlbums() : array {
            return $this->photoMapper->selectAllAlbums();            
        }

        public function getTrashAlbum() : ?Album {
            $trashAlbumId = $this->photoMapper->selectTrashAlbumId();
            if ($trashAlbumId === null) {
                return null;
            }

            try {
                $album = $this->googleClient->getAlbum($this->photoMapper->selectAlbumExternalId($trashAlbumId));
            }
            catch (\Throwable $e) {
                // The album no longer exists in Google Photos.
                return null;
            }

            return new Album($trashAlbumId, $album["title"], null, null, $album["productUrl"], intval($album["mediaItemsCount"] ?? 0), 0, false, null, null);
        }

        public function getPhotoEmbeddings(string $albumId) : array {
            return $this->photoMapper->selectPhotoEmbeddings($albumId);
        }

        public function getPhotoEmbedding(string $photoId) : ?PhotoEmbedding {
            return $this->photoMapper->selectPhotoEmbedding($photoId);
        }
        
        public function getAlbum(string $albumId) : ?Album {
            return $this->photoMapper->selectAlbum($albumId);
        }
        
        public function getAlbumForPlaceAndDate(string $placeName, int $timestamp, string $timezone) : ?Album {
            return $this->photoMapper->selectAlbumByName($this->getAlbumName($placeName, $timestamp, $timezone));
        }
        
        public function getAlbumsForPlace(string $placeName) : array {
            return $this->photoMapper->selectAlbumsForPlaceName($placeName);
        }
        
        public function getAlbumForPhotoId(string $photoId) : ?Album {
            return $this->photoMapper->selectAlbumForPhotoId($photoId);
        }

        public function getPendingPhotosCount(string $albumId, string $batchId) : int {
            return count($this->photoMapper->selectPendingPhotosWithFixedPosition($albumId, $batchId, PHP_INT_MAX))
                + count($this->photoMapper->selectPendingPhotosWithRelativePosition($albumId, $batchId));
        }

        public function createAlbum(PlaceIdentifier $placeIdentifier, int $timestamp) : Album {
            $albumName = $this->getAlbumName($placeIdentifier->getName(), $timestamp, $placeIdentifier->getTimezone());
            $createdAlbumExternalId = $this->googleClient->createAlbum($albumName);
            $albumId = $this->getOrCreateAlbumId($createdAlbumExternalId);
            $this->updateAlbum($albumId);
            return $this->getAlbum($albumId);
        }

        public function updateAllAlbums() : void {            
            $objectKeys = $this->doUpdateAlbums(null, false);
            $this->pruneUnusedObjects($objectKeys);
        }

        public function updateAlbum(string $albumId, string | int | null $mainPhotoIdOrPosition = null, ?string $batchId = null) : void {
            // Updates of the same album must not run concurrently. Otherwise, one update may read the album from Google
            // while another one is changing its main photo and then store a stale main photo in the database.
            $this->distributedCacheClient->lock(sprintf(self::UPDATE_ALBUM_LOCK_FORMAT, $albumId), self::UPDATE_ALBUM_LOCK_TTL, function() use(&$albumId, &$mainPhotoIdOrPosition, &$batchId) {
                $this->doUpdateAlbum($albumId, $mainPhotoIdOrPosition, $batchId);
            });
        }

        private function doUpdateAlbum(string $albumId, string | int | null $mainPhotoIdOrPosition, ?string $batchId) : void {            
            if ($batchId !== null) {
                $this->createPendingPhotos($albumId, $batchId);
            }

            if ($mainPhotoIdOrPosition !== null) {
                $externalAlbumId = $this->photoMapper->selectAlbumExternalId($albumId);       
                if ($externalAlbumId === null) {
                    throw new \InvalidArgumentException("An album with the identifier '$albumId' does not exist.");
                }

                $mainPhotoId = null;
                if (is_int($mainPhotoIdOrPosition) || ctype_digit((string) $mainPhotoIdOrPosition)) {
                    $photos = $this->getPhotosForAlbum($albumId, true);

                    $mainPhotoPosition = $mainPhotoIdOrPosition - 1;
                    if ($mainPhotoPosition < 0 || $mainPhotoPosition >= count($photos)) {
                        throw new \InvalidArgumentException("Cannot set main photo because there are only " . count($photos) . " photos in the album.");
                    }

                    $mainPhotoId = $photos[$mainPhotoPosition]->getId();
                }
                else {
                    $mainPhotoId = $mainPhotoIdOrPosition;
                }
        
                $externalPhotoId = $this->photoMapper->selectPhotoExternalId($mainPhotoId);
                if ($externalPhotoId === null) {
                    throw new \InvalidArgumentException("A photo with the identifier '" . $mainPhotoId . "' does not exist.");
                }
    
                try {
                    $this->googleClient->updateAlbumMainPhoto($externalAlbumId, $externalPhotoId);
                }
                catch (\Throwable $e) {
                    // Avoid getting quota exceeded for concurrent writes, retry after a few seconds.
                    sleep(5);
                    $this->googleClient->updateAlbumMainPhoto($externalAlbumId, $externalPhotoId);
                }
            }

            $this->doUpdateAlbums($albumId, true);
        }

        public function getUsedCameras() : array {
            return $this->photoMapper->selectUsedCameras();
        }

        public function getPhotosCountForCamera(string $camera, int $start, int $end) : int {
            return $this->photoMapper->selectPhotosCountForcamera($camera, $start, $end);
        }

        public function getPhoto(string $photoId) : ?Photo {
            return $this->photoMapper->selectPhoto($photoId);
        }

        public function getPhotosByIds(array $photoIds) : array {
            return $this->photoMapper->selectPhotos($photoIds);
        }

        public function getPhotosForAlbum(string $albumId, bool $forceRefetch = false) : array {
            $fetchedAlbumKey = sprintf(self::ALBUM_PHOTOS_CACHE_KEY_FORMAT, $albumId);
            if ($forceRefetch) {
                $this->distributedCacheClient->delete($fetchedAlbumKey);
            }

            $cachedPhotos = $this->distributedCacheClient->get($fetchedAlbumKey);
            if ($cachedPhotos !== null) {
                if (count($cachedPhotos) === 0) {
                    return $cachedPhotos;
                }
                
                $photo = $cachedPhotos[0];
                if ($this->httpClient->returns2xx(HttpMethod::HEAD, $photo["url"])) {
                    return $cachedPhotos;
                }
                
                $this->distributedCacheClient->delete($fetchedAlbumKey);
            }

            $photos = array();

            // Fetch photos.
            $response = $this->getPhotosResponse($albumId);
            while (isset($response["mediaItems"] )) {
                foreach ($response["mediaItems"] as &$mediaItem) {
                    $photos[] = new Photo(
                        $this->getOrCreatePhotoId($mediaItem["id"], $mediaItem["baseUrl"]),
                        fn() => $this->getGooglePhotoProxyUrl($mediaItem["baseUrl"]),
                        $mediaItem["productUrl"],
                        implode(" ", array_filter(array($mediaItem["mediaMetadata"]["photo"]["cameraMake"] ?? null, $mediaItem["mediaMetadata"]["photo"]["cameraModel"] ?? null))) ?: null,
                        $mediaItem["mediaMetadata"]["photo"]["focalLength"] ?? null,
                        $mediaItem["mediaMetadata"]["photo"]["apertureFNumber"] ?? null,
                        isset($mediaItem["mediaMetadata"]["photo"]["exposureTime"]) ? doubleval(rtrim($mediaItem["mediaMetadata"]["photo"]["exposureTime"], "s")) : null,
                        $mediaItem["mediaMetadata"]["photo"]["isoEquivalent"] ?? null,
                        strtotime($mediaItem["mediaMetadata"]["creationTime"])
                    );
                }
                
                if (isset($response["nextPageToken"])) {
                    $response = $this->getPhotosResponse($albumId, $response["nextPageToken"]);
                }
                else {
                    $response = array();
                }
            }
        
            // Persist photos.
            $this->transactionManager->executeAtomically(function() use(&$photos, &$albumId) {
                $deletedPhotosCount = $this->photoMapper->deletePhotos($albumId);        
                foreach ($photos as &$photo) {
                    $this->photoMapper->insertPhoto($photo, $albumId);
                }

                // The count of photos is different from what was previously stored in the database. Invalidate the album.
                if (count($photos) !== $deletedPhotosCount) {
                    $this->eventPublisher->publish(Event::AlbumInvalidated($albumId));
                }
            });

            // Cache photos for faster access in the future.
            $this->distributedCacheClient->set($fetchedAlbumKey, $photos, self::ALBUM_PHOTOS_CACHE_TTL);

            return $photos;
        }

        public function updateAlbumReviewed(string $albumId) : bool {
            return $this->photoMapper->updateAlbumReviewed($albumId);
        }

        public function updateAlbumName(string $albumId, string $oldPlaceName, string $newPlaceName) : bool {
            $externalAlbumId = $this->photoMapper->selectAlbumExternalId($albumId);
            $wasUpdated = $this->googleClient->updateAlbumName($externalAlbumId, str_replace($oldPlaceName, $newPlaceName, $this->getAlbum($albumId)->getName()));
            $this->updateAlbum($albumId);
            return $wasUpdated;
        }

        public function uploadPhoto(string $fileName, string $albumId, string $batchId, int $expectedBatchSize, int $batchPosition, string $data, ?string $replacedPhotoId = null) : PendingPhoto {
            $uploadToken = $this->googleClient->uploadPhoto($data);
            $embedding = $this->fetchPhotoEmbeddingFromData($data);

            $this->distributedCacheClient->set($this->getPendingPhotoEmbeddingCacheKey($uploadToken), $embedding, self::PENDING_PHOTO_EMBEDDING_CACHE_TTL);

            $pendingPhoto = new PendingPhoto(null, $albumId, $fileName, $batchId, $expectedBatchSize, $batchPosition, $replacedPhotoId, $uploadToken);
            $this->photoMapper->insertPendingPhoto($pendingPhoto, self::PENDING_PHOTOS_EXPIRATION_INTERVAL);
            return $pendingPhoto;
        }

        public function replacePhoto(string $fileName, string $albumId, string $replacedPhotoId, string $data) : PendingPhoto {        
            $uploadToken = $this->googleClient->uploadPhoto($data);
            $embedding = $this->fetchPhotoEmbeddingFromData($data);

            $this->distributedCacheClient->set($this->getPendingPhotoEmbeddingCacheKey($uploadToken), $embedding, self::PENDING_PHOTO_EMBEDDING_CACHE_TTL);

            $pendingPhoto = new PendingPhoto(null, $albumId, $fileName, $replacedPhotoId, 1, 1, $replacedPhotoId, $uploadToken);
            $this->photoMapper->insertPendingPhoto($pendingPhoto, self::PENDING_PHOTOS_EXPIRATION_INTERVAL);
            return $pendingPhoto;
        }

        public function trashPhoto(string $albumId, string $photoId) : void {
            $albumExternalId = $this->photoMapper->selectAlbumExternalId($albumId);
            $photoExternalId = $this->photoMapper->selectPhotoExternalId($photoId);
            $trashAlbumExternalId = $this->getOrCreateTrashAlbumExternalId();

            // Photos cannot be deleted via API. Move the photo to the trash album instead.
            // The database is cleaned up when the album photos are refreshed.
            $this->googleClient->addPhotosToAlbum($trashAlbumExternalId, array($photoExternalId));
            $this->googleClient->removePhotosFromAlbum($albumExternalId, array($photoExternalId));
        }

        public function removePendingPhotosForAlbum(string $albumId) : void {
            $this->photoMapper->deletePendingPhotosForAlbum($albumId);
        }
        
        private function doUpdateAlbums(?string $albumId, bool $overwrite) : array {        
            $objectKeys = array();
            $existingObjectKeys = $this->cloudStorageClient->list($this->albumThumbnailBucket);
            $existingKeysMap = array_flip($existingObjectKeys);

            $albums = array();
            $trashAlbumExternalId = $this->getTrashAlbumExternalId();
        
            // Fetch albums.
            $response = $this->getAlbumsResponse($albumId);
            if ($response === null && $albumId !== null) {
                $this->photoMapper->deleteAlbums($albumId);
            }

            while ($response !== null && isset($response["albums"])) {
                foreach ($response["albums"] as &$album) {
                    if ($album["id"] === $trashAlbumExternalId) {
                        continue;
                    }

                    $mainPhotoId = null;
                    $mainImageUrl = null;

                    if (isset($album["coverPhotoMediaItemId"])) {
                        $objectKey = $album["coverPhotoMediaItemId"] . CommonConstants::JPG_FILE_EXTENSION;
            
                        if ($overwrite || !isset($existingKeysMap[$objectKey])) {
                            $data = $this->httpClient->executeRequest(HttpMethod::GET,
                                $album["coverPhotoBaseUrl"] . "=w" . $this->thumbnailWidth . "-h" . $this->thumbnailHeight);
                            $this->cloudStorageClient->put($this->albumThumbnailBucket, $objectKey, $data);
                        }

                        $objectKeys[] = $objectKey;
                        $mainImageUrl = $this->cloudStorageClient->getPath($this->albumThumbnailBucket, $objectKey);
                        
                        $mainPhotoId = $this->getOrCreatePhotoId($album["coverPhotoMediaItemId"], $album["coverPhotoBaseUrl"]);
                    }
        
                    $imagesCount = 0;
                    if (isset($album["mediaItemsCount"])) {
                        $imagesCount = intval($album["mediaItemsCount"]);
                    }

                    $currentAlbumId = $this->getOrCreateAlbumId($album["id"]);
                    $albums[] = new Album($currentAlbumId, $album["title"], $mainPhotoId === null ? null : new Photo($mainPhotoId,
                        fn() => $this->getGooglePhotoProxyUrl($album["coverPhotoBaseUrl"]), null, null, null, null, null, null, null),
                        $mainImageUrl, $album["productUrl"], $imagesCount, 0, false, null, null);                         
                }
        
                if (isset($response["nextPageToken"])) {
                    $response = $this->getAlbumsResponse($albumId, $response["nextPageToken"]);
                }
                else {
                    $response = array();
                }
            }
        
            // Persist albums.
            $this->transactionManager->executeAtomically(function() use(&$albumId, &$albums) {
                $this->photoMapper->deleteAlbums($albumId);        
                foreach ($albums as &$album) {
                    $this->photoMapper->insertAlbum($album);
                }

                // Trigger an event for updated albums.
                // As of now, the event is only triggered if the count of photos in the album has changed.
                if ($albumId === null) {
                    $changedAlbumIds = $this->photoMapper->selectAlbumIdsWithOutdatedPhotos();
                    foreach ($changedAlbumIds as &$changedAlbumId) {
                        $this->eventPublisher->publish(Event::AlbumUpdated($changedAlbumId));
                    }
                }
                else {
                    $this->eventPublisher->publish(Event::AlbumUpdated($albumId));
                }
            });

            // Final clean-up.
            $this->photoMapper->deleteStaleAlbumIdentifiers();
            $this->photoMapper->deleteStalePhotoIdentifiers();
            $this->photoMapper->deleteStalePendingPhotos();

            return $objectKeys;
        }
        
        private function createPendingPhotos(string $albumId, string $batchId) : void {
            // The new photos in a batch replacing photos are inserted one by one after the photo preceding them in the batch
            // (either a photo being replaced or another new photo). Otherwise they would end up at the end of the album.
            $replacingPhotos = $this->photoMapper->selectPendingPhotosWithRelativePosition($albumId, $batchId);
            if (count($replacingPhotos) > 0) {
                $externalPhotoIds = array();
                foreach ($replacingPhotos as &$replacingPhoto) {
                    $externalPhotoIds[$replacingPhoto->getBatchPosition()] = $this->photoMapper->selectPhotoExternalId($replacingPhoto->getReplacedPhotoId());
                }

                $newPendingPhotos = $this->photoMapper->selectPendingPhotosWithFixedPosition($albumId, $batchId, PHP_INT_MAX);
                foreach ($newPendingPhotos as &$newPendingPhoto) {
                    $newPhoto = array(
                        "uploadToken" => $newPendingPhoto->getUploadToken(),
                        "fileName" => $newPendingPhoto->getFileName()
                    );

                    $this->transactionManager->executeAtomically(function() use(&$albumId, &$externalPhotoIds, &$newPhoto, &$newPendingPhoto) {
                        $this->photoMapper->deletePendingPhoto($newPendingPhoto->getId());
                        $externalPhotoIds[$newPendingPhoto->getBatchPosition()] = $this->createGooglePhotos($albumId, array($newPhoto), null,
                            $externalPhotoIds[$newPendingPhoto->getBatchPosition() - 1] ?? null, $newPendingPhoto->getBatchPosition() === 1)["newMediaItemResults"][0]["mediaItem"]["id"];
                    });
                }
            }

            // Process pending photos with fixed position.
            $newPendingPhotos = $this->photoMapper->selectPendingPhotosWithFixedPosition($albumId, $batchId, self::CREATE_PENDING_PHOTOS_BATCH_SIZE);        
            while (count($newPendingPhotos) > 0) {
                $this->transactionManager->executeAtomically(function() use(&$albumId, &$newPendingPhotos) {
                    $newPhotos = array();
                    foreach ($newPendingPhotos as &$newPendingPhoto) {
                        $newPhotos[] = array(
                            "uploadToken" => $newPendingPhoto->getUploadToken(),
                            "fileName" => $newPendingPhoto->getFileName()
                        );
                        $this->photoMapper->deletePendingPhoto($newPendingPhoto->getId());
                    }

                    $this->createGooglePhotos($albumId, $newPhotos, null);                      
                });

                $newPendingPhotos = $this->photoMapper->selectPendingPhotosWithFixedPosition($albumId, $batchId, self::CREATE_PENDING_PHOTOS_BATCH_SIZE);
            }
                   
            // Process pending photos with relative position.
            $trashAlbumExternalId = count($replacingPhotos) > 0 ? $this->getOrCreateTrashAlbumExternalId() : null;
            foreach ($replacingPhotos as &$replacingPhoto) {
                $newPhoto = array(
                    "uploadToken" => $replacingPhoto->getUploadToken(),
                    "fileName" => $replacingPhoto->getFileName()
                );

                $oldPhotoExternalId = $this->photoMapper->selectPhotoExternalId($replacingPhoto->getReplacedPhotoId());
                $albumExternalId = $this->photoMapper->selectAlbumExternalId($albumId);

                $this->transactionManager->executeAtomically(function() use(&$albumId, &$albumExternalId, &$trashAlbumExternalId, &$newPhoto, &$oldPhotoExternalId, &$replacingPhoto) {
                    $this->photoMapper->deletePendingPhoto($replacingPhoto->getId());
                    $createdPhoto = $this->createGooglePhotos($albumId, array($newPhoto), $replacingPhoto->getReplacedPhotoId())["newMediaItemResults"][0]["mediaItem"];
                    // TODO: Update the photo permalink as well (it is bound to the album and the original photo).
                    $this->photoMapper->updatePhotoExternalId($replacingPhoto->getReplacedPhotoId(), $createdPhoto["id"]);
                    $this->photoMapper->updatePhotoEmbedding($replacingPhoto->getReplacedPhotoId(), $this->distributedCacheClient->get($this->getPhotoEmbeddingCacheKey($createdPhoto["id"])));
                    if ($this->getAlbum($albumId)?->getMainPhoto()?->getId() == $replacingPhoto->getReplacedPhotoId()) {
                        $this->googleClient->updateAlbumMainPhoto($albumExternalId, $createdPhoto["id"]);
                    }
                    
                    // Move the replaced photo to the trash album (photos cannot be deleted via API).
                    $this->googleClient->addPhotosToAlbum($trashAlbumExternalId, array($oldPhotoExternalId));
                    $this->googleClient->removePhotosFromAlbum($albumExternalId, array($oldPhotoExternalId));

                    $this->eventPublisher->publish(Event::PhotoInvalidated($replacingPhoto->getReplacedPhotoId()));
                });
            }
        }

        private function pruneUnusedObjects(array $usedObjectKeys) : void {
            $existingObjectKeys = $this->cloudStorageClient->list($this->albumThumbnailBucket);
            $unusedObjectKeys = array_diff($existingObjectKeys, $usedObjectKeys);
            foreach ($unusedObjectKeys as $objectKey) {
                $this->cloudStorageClient->delete($this->albumThumbnailBucket, $objectKey);
            }
        }

        private function getAlbumName(string $placeName, int $timestamp, string $timezone) : string {
            return $placeName . " " . (new \DateTime("@$timestamp"))->setTimezone(new \DateTimeZone($timezone))->format(CommonConstants::DMY_DATE_FORMAT);
        }
        
        private function getOrCreateAlbumId(string $externalId) : string {
            $albumId = $this->photoMapper->selectAlbumId($externalId);
            if ($albumId !== null) {
                return $albumId;
            }

            $this->photoMapper->insertAlbumId($externalId);

            return $this->photoMapper->selectAlbumId($externalId);
        }
    
        private function getTrashAlbumExternalId() : ?string {
            $trashAlbumId = $this->photoMapper->selectTrashAlbumId();
            return $trashAlbumId === null ? null : $this->photoMapper->selectAlbumExternalId($trashAlbumId);
        }

        private function getOrCreateTrashAlbumExternalId() : string {
            $trashAlbumExternalId = null;

            // The lock prevents concurrent creation of multiple trash albums.
            $this->distributedCacheClient->lock(self::TRASH_ALBUM_LOCK_KEY, self::TRASH_ALBUM_LOCK_TTL, function() use(&$trashAlbumExternalId) {
                $trashAlbumExternalId = $this->getTrashAlbumExternalId();
                if ($trashAlbumExternalId !== null) {
                    try {
                        $this->googleClient->getAlbum($trashAlbumExternalId);
                    }
                    catch (\Throwable $e) {
                        // The album no longer exists in Google Photos.
                        $this->photoMapper->deleteTrashAlbumIdentifier();
                        $trashAlbumExternalId = null;
                    }
                }

                if ($trashAlbumExternalId === null) {
                    $trashAlbumName = $this->defaultLanguage === self::TRASH_ALBUM_NAME_LANGUAGE ? self::TRASH_ALBUM_NAME
                        : ($this->translationClient->translate(self::TRASH_ALBUM_NAME, self::TRASH_ALBUM_NAME_LANGUAGE, $this->defaultLanguage) ?? self::TRASH_ALBUM_NAME);
                    $trashAlbumExternalId = $this->googleClient->createAlbum($trashAlbumName);
                    $this->photoMapper->insertTrashAlbumId($trashAlbumExternalId);
                }
            });

            return $trashAlbumExternalId;
        }

        private function getOrCreatePhotoId(string $externalId, string | array $baseUrlOrEmbedding) : string {
            $photoId = $this->photoMapper->selectPhotoId($externalId);
            if ($photoId !== null) {                
                return $photoId;
            }

            $embedding = $this->distributedCacheClient->get($this->getPhotoEmbeddingCacheKey($externalId));
            if ($embedding === null) {
                $embedding = is_string($baseUrlOrEmbedding) ? $this->fetchPhotoEmbeddingFromBaseUrl($baseUrlOrEmbedding) : $baseUrlOrEmbedding;
            }

            $this->photoMapper->insertPhotoId($externalId, $embedding);

            return $this->photoMapper->selectPhotoId($externalId);
        }

        private function fetchPhotoEmbeddingFromBaseUrl(string $baseUrl) : array {
            $url = $baseUrl . "=w" . $this->embeddingWidth . "-h" . $this->embeddingHeight;
            $data = base64_encode($this->httpClient->executeRequest(HttpMethod::GET, $url));
            return $this->fetchPhotoEmbeddingFromData($data);            
        }

        private function fetchPhotoEmbeddingFromData(string $data) : array {
            for ($i = 0; $i < self::GET_PHOTO_EMBEDDING_RETRY_COUNT; $i++) {
                $embedding = $this->embeddingClient->getPhotoEmbedding($data);

                if ($embedding !== null) {
                    return $embedding;
                }                
            }

            throw new \RuntimeException("Failed to get embedding for the uploaded photo (after " . self::GET_PHOTO_EMBEDDING_RETRY_COUNT . " attempts).");
        }

        private function getAlbumsResponse(?string $albumId, ?string $pageToken = null) : ?array {
            if ($albumId === null) {
                return $this->googleClient->getAlbums($pageToken);
            }
            else {
                $externalAlbumId = $this->photoMapper->selectAlbumExternalId($albumId);
                if ($externalAlbumId === null) {
                    throw new \InvalidArgumentException("An album with the identifier " . $albumId . " does not exist.");
                }

                try {
                    $album = $this->googleClient->getAlbum($externalAlbumId);
                }
                catch (\Throwable $e) {
                    return null;
                }

                return array("albums" => array($album));
            }
        }

        private function getPhotosResponse(string $albumId, ?string $pageToken = null) : array {
            $externalAlbumId = $this->photoMapper->selectAlbumExternalId($albumId);
            if ($externalAlbumId === null) {
                throw new \InvalidArgumentException("An album with the identifier " . $albumId . " does not exist.");
            }

            return $this->googleClient->getPhotos($externalAlbumId, $pageToken);            
        }

        private function createGooglePhotos(string $albumId, array $newPhotos, ?string $replacedPhotoId, ?string $externalPrecedingPhotoId = null, bool $atStart = false) : array {
            $externalAlbumId = $this->photoMapper->selectAlbumExternalId($albumId);
            if ($externalAlbumId === null) {
                throw new \InvalidArgumentException("An album with the identifier " . $albumId . " does not exist.");
            }

            $externalReplacedPhotoId = null;
            if ($replacedPhotoId !== null) {
                $externalReplacedPhotoId = $this->photoMapper->selectPhotoExternalId($replacedPhotoId);    
                if ($externalReplacedPhotoId == null) {
                    throw new \InvalidArgumentException("A photo with the identifier " . $externalReplacedPhotoId . " does not exist.");
                }
            }  
            
            $createdPhotos = $this->googleClient->createPhotos($externalAlbumId, $newPhotos, $externalReplacedPhotoId ?? $externalPrecedingPhotoId, $atStart);

            foreach ($createdPhotos["newMediaItemResults"] as &$createdPhoto) {
                if (isset($createdPhoto["status"]["message"]) && $createdPhoto["status"]["message"] !== "Success") {
                    throw new \RuntimeException($createdPhoto["status"]["message"]);
                }

                $pendingPhotoEmbeddingCacheKey = $this->getPendingPhotoEmbeddingCacheKey($createdPhoto["uploadToken"]);
                $pendingPhotoEmbedding = $this->distributedCacheClient->get($pendingPhotoEmbeddingCacheKey);
                if ($pendingPhotoEmbedding !== null) {
                    $this->distributedCacheClient->set($this->getPhotoEmbeddingCacheKey($createdPhoto["mediaItem"]["id"]), $pendingPhotoEmbedding, self::PHOTO_EMBEDDING_CACHE_TTL);
                    $this->distributedCacheClient->delete($pendingPhotoEmbeddingCacheKey);
                }
            } 

            return $createdPhotos;
        }

        private function getGooglePhotoProxyUrl(string $url) : string {
            return str_replace(CommonConstants::GOOGLE_USER_CONTENT_BASE_URL, $this->coreBaseUrl . CommonConstants::GOOGLE_USER_CONTENT_PROXY_BASE_URL, $url);
        }

        private function getPendingPhotoEmbeddingCacheKey(string $uploadToken) : string {
            // TODO: Why is this not in the photo_pending table?
            return sprintf(self::PENDING_PHOTO_EMBEDDING_CACHE_KEY_FORMAT, $uploadToken);
        }

        private function getPhotoEmbeddingCacheKey(string $externalId) : string {
            return sprintf(self::PHOTO_EMBEDDING_CACHE_KEY_FORMAT, $externalId);
        }
    }
?>
