package cz.lriedel.agent.photo;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import static java.util.Comparator.comparing;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Queue;
import java.util.Set;
import java.util.TimeZone;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.function.Predicate;
import static java.util.stream.Collectors.toCollection;
import static java.util.stream.Collectors.toSet;
import java.util.stream.Stream;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.lang.Nullable;
import org.springframework.retry.support.RetryTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import com.drew.imaging.ImageMetadataReader;
import com.drew.metadata.Directory;
import com.drew.metadata.Metadata;
import static com.drew.metadata.exif.ExifDirectoryBase.TAG_DATETIME_ORIGINAL;
import static com.drew.metadata.exif.ExifDirectoryBase.TAG_EXPOSURE_TIME;
import static com.drew.metadata.exif.ExifDirectoryBase.TAG_FNUMBER;
import static com.drew.metadata.exif.ExifDirectoryBase.TAG_ISO_EQUIVALENT;
import com.drew.metadata.exif.ExifSubIFDDirectory;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import cz.lriedel.agent.AgentContextDataProvider;
import cz.lriedel.agent.client.CoreClient;
import cz.lriedel.agent.model.api.Album;
import cz.lriedel.agent.model.api.PendingPhoto;
import cz.lriedel.agent.model.api.Photo;
import cz.lriedel.agent.model.api.Place;
import cz.lriedel.agent.persistance.Configuration;
import cz.lriedel.agent.persistance.ConfigurationRepository;
import static cz.lriedel.agent.persistance.ConfigurationRepository.DEFAULT_PHOTO_FOLDER_CONFIGURATION_KEY;
import static cz.lriedel.agent.persistance.ConfigurationRepository.SYNCHRONIZED_FOLDERS_CONFIGURATION_KEY;
import cz.lriedel.agent.persistance.FlaggedPhoto;
import cz.lriedel.agent.persistance.FlaggedPhotoRepository;
import cz.lriedel.agent.persistance.UploadedPhoto;
import cz.lriedel.agent.persistance.UploadedPhotoRepository;
import cz.lriedel.agent.photo.fetcher.PhotoFetcher;
import lombok.SneakyThrows;
import lombok.Synchronized;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class PhotoService implements AgentContextDataProvider {

    private static final Duration MIN_PHOTO_AGE = Duration.ofSeconds(10);
    private static final Duration UPLOADED_PHOTOS_RETENTION_POLICY = Duration.ofDays(365);
    private static final Duration FLAGGED_PHOTOS_RETENTION_POLICY = Duration.ofDays(365);
    private static final Duration ASYNC_UPLOADING_TIMEOUT = Duration.ofHours(1);
    private static final String JPG_SUFFIX = ".jpg";
    private static final double EXPOSURE_RELATIVE_TOLERANCE = 0.01;

    private static final String PHOTO_UPLOADING_TRIGGERED_EVENT_NAME = "PhotoUploadingTriggered";

    private final CoreClient coreClient;
    private final RetryTemplate retryTemplate;
    private final PhotoFetcher photoFetcher;
    private final HomeTimezoneProvider homeTimezoneProvider;
    private final ConfigurationRepository configurationRepository;
    private final UploadedPhotoRepository uploadedPhotoRepository;
    private final FlaggedPhotoRepository flaggedPhotoRepository;
    private final ObjectMapper objectMapper;
    private final ExecutorService executorService;

    private final String agentIdentifier;
    private final int availableWorkers;
    private final boolean asyncUploadingEnabled;
    private final Path dataFolder;
    private final Path flaggedPhotosFolder;
    private final Path replacementPhotosFolder;

    private final Map<String, CompletableFuture<Void>> pendingAsyncUploads = new ConcurrentHashMap<>();

    public PhotoService(CoreClient coreClient, RetryTemplate retryTemplate, PhotoFetcher photoFetcher, HomeTimezoneProvider homeTimezoneProvider,
            ConfigurationRepository configurationRepository, UploadedPhotoRepository uploadedPhotoRepository,
            FlaggedPhotoRepository flaggedPhotoRepository, ObjectMapper objectMapper, ExecutorService executorService, String agentIdentifier,
            @Value("${agent.core.workers}") int availableWorkers,
            @Value("${agent.photo.uploading.asynchronous}") boolean asyncUploadingEnabled,
            @Value("${agent.photo.folder.data}") Path dataFolder,
            @Value("${agent.photo.folder.scratch}") Path scratchFolder,
            @Value("${agent.photo.folder.scratch.flagged}") String flaggedPhotosFolder,
            @Value("${agent.photo.folder.scratch.replacement}") String replacementPhotosFolder) {
        this.coreClient = coreClient;
        this.retryTemplate = retryTemplate;
        this.photoFetcher = photoFetcher;
        this.homeTimezoneProvider = homeTimezoneProvider;
        this.configurationRepository = configurationRepository;
        this.uploadedPhotoRepository = uploadedPhotoRepository;
        this.flaggedPhotoRepository = flaggedPhotoRepository;
        this.objectMapper = objectMapper;
        this.executorService = executorService;
        this.agentIdentifier = agentIdentifier;
        this.availableWorkers = availableWorkers;
        this.asyncUploadingEnabled = asyncUploadingEnabled;
        this.dataFolder = dataFolder;
        this.flaggedPhotosFolder = scratchFolder.resolve(flaggedPhotosFolder);
        this.replacementPhotosFolder = scratchFolder.resolve(replacementPhotosFolder);
    }

    @SneakyThrows
    @Scheduled(fixedDelayString = "${agent.photo.replacement.interval}", timeUnit = TimeUnit.SECONDS)
    public void replaceFlaggedPhotos() {
        try {
            createWritableDirectory(replacementPhotosFolder);

            List<ReplacementCandidate> replacementCandidates;
            try (Stream<Path> files = Files.list(replacementPhotosFolder)) {
                replacementCandidates = files
                        .filter(Files::isRegularFile)
                        .filter(this::isPathCreated)
                        .map(this::getReplacementCandidate)
                        .filter(Objects::nonNull)
                        .toList();
            }

            if (replacementCandidates.isEmpty()) {
                return;
            }

            log.info("Found {} photo(s) to replace in '{}'.", replacementCandidates.size(), replacementPhotosFolder);
            Map<String, PhotoLocation> locations = findPhotoLocations(replacementCandidates.stream().map(candidate -> candidate.flaggedPhoto().getPhotoId()).collect(toSet()));

            for (ReplacementCandidate replacementCandidate : replacementCandidates) {
                String photoId = replacementCandidate.flaggedPhoto().getPhotoId();
                PhotoLocation location = locations.get(photoId);
                if (location == null) {
                    log.warn("Photo {} for the file '{}' was not found in any album. Skipping...", photoId, replacementCandidate.path());
                    continue;
                }

                try {
                    replacePhoto(location.placeId(), location.albumId(), photoId, replacementCandidate.path());
                    flaggedPhotoRepository.deleteAll(replacementCandidate.matches());
                    Files.deleteIfExists(replacementCandidate.path());
                }
                catch (Exception e) {
                    log.error("Could not replace the photo {} with the file '{}'.", photoId, replacementCandidate.path(), e);
                }
            }
        }
        finally {
            flaggedPhotoRepository.deleteByFlaggedBefore(Instant.now().minus(FLAGGED_PHOTOS_RETENTION_POLICY));

            if (Files.isDirectory(flaggedPhotosFolder)) {
                Set<String> flaggedFileNames = flaggedPhotoRepository.findAll().stream().map(FlaggedPhoto::getFileName).collect(toSet());
                try (Stream<Path> files = Files.list(flaggedPhotosFolder)) {
                    for (Path path : files.filter(Files::isRegularFile).filter(this::isPathCreated).toList()) {
                        if (!flaggedFileNames.contains(path.getFileName().toString().toLowerCase())) {
                            log.info("Photo '{}' is no longer flagged. Deleting it from '{}'...", path.getFileName(), flaggedPhotosFolder);
                            Files.delete(path);
                        }
                    }
                }
            }
        }
    }

    @Nullable
    private ReplacementCandidate getReplacementCandidate(Path path) {
        List<FlaggedPhoto> sameNameFlaggedPhotos = flaggedPhotoRepository.findByFileName(path.getFileName().toString().toLowerCase());
        if (sameNameFlaggedPhotos.isEmpty()) {
            return null;
        }

        PhotoMetadata metadata = getPhotoMetadata(path);
        if (metadata == null) {
            log.warn("File '{}' has the same name as a flagged photo, but its creation date could not be read. Skipping...", path);
            return null;
        }

        List<FlaggedPhoto> matches = sameNameFlaggedPhotos.stream()
                .filter(flaggedPhoto -> Math.abs(metadata.creationSeconds() - flaggedPhoto.getCreated().getEpochSecond()) <= 1)
                .toList();
        if (matches.isEmpty()) {
            log.warn("File '{}' has the same name as a flagged photo, but a different creation date. Skipping...", path);
            return null;
        }

        FlaggedPhoto latest = matches.stream().max(comparing(FlaggedPhoto::getFlagged)).orElseThrow();
        return new ReplacementCandidate(path, latest, matches);
    }

    private Map<String, PhotoLocation> findPhotoLocations(Set<String> photoIds) {
        Map<String, PhotoLocation> locations = new HashMap<>();

        for (String photoId : photoIds) {
            PhotoLocation location = findPhotoLocation(photoId);
            if (location != null) {
                locations.put(photoId, location);
            }
        }

        return locations;
    }

    @Nullable
    private PhotoLocation findPhotoLocation(String photoId) {
        for (Place place : coreClient.getPlacesByPhotoId(photoId)) {
            for (cz.lriedel.agent.model.api.Date date : place.getDates()) {
                Album album = date.getAlbum();
                if (album != null) {
                    return new PhotoLocation(place.getId(), album.getId());
                }
            }
        }

        return null;
    }

    @Scheduled(fixedDelayString = "${agent.photo.synchronization.interval}", timeUnit = TimeUnit.SECONDS)
    public void synchronizeFolders() {
        List<SynchronizedFolder> synchronizedFolders = getAndUpdateNonExpiredSynchronizedFolders();

        if (!synchronizedFolders.isEmpty()) {
            Set<String> uploadedPaths = uploadedPhotoRepository.findAll().stream().map(UploadedPhoto::getPath).collect(toSet());

            for (Place place : coreClient.getPlaces()) {
                for (cz.lriedel.agent.model.api.Date date : place.getDates()) {
                    String expectedAlbumName = getExpectedAlbumName(place.getName(), Instant.ofEpochSecond(date.getStart()));

                    for (SynchronizedFolder synchronizedFolder : synchronizedFolders) {
                        Path albumFolder = getAlbumFolder(synchronizedFolder, expectedAlbumName);

                        if (albumFolder != null) {
                            log.info("Synchronizing '{}'...", albumFolder);
                            Album album = date.getAlbum();

                            if (album == null) {
                                album = coreClient.createAlbum(place.getId(), Instant.ofEpochSecond(date.getStart()));
                            }

                            String batchId = uploadPhotos(place.getId(), album.getId(), albumFolder,
                                    path -> !uploadedPaths.contains(path.toString().toLowerCase()) && isPathCreated(path), null, Map.of());
                            if (!asyncUploadingEnabled && batchId != null) {
                                String albumId = album.getId();
                                retryTemplate.execute(context -> {
                                    coreClient.refreshAlbum(place.getId(), albumId, null, batchId);
                                    return null;
                                });
                            }
                        }
                    }
                }
            }
        }
    }

    public void completeUpload(String batchId) {
        CompletableFuture<Void> future = pendingAsyncUploads.remove(batchId);
        if (future != null) {
            future.complete(null);
        }
    }

    @Synchronized
    @SneakyThrows
    public void requestFolderSynchronization(Path path, Instant expiration) {
        List<SynchronizedFolder> synchronizedFolders = new ArrayList<>(getAndUpdateNonExpiredSynchronizedFolders());
        synchronizedFolders.removeIf(folder -> folder.path().equals(path));
        synchronizedFolders.add(new SynchronizedFolder(path, expiration));
        saveSynchronizedFolders(synchronizedFolders);
    }

    @SneakyThrows
    public void flagPhoto(String albumName, Photo photo) {
        log.info("Flagging the photo {}...", photo.getId());

        Path albumDir = findAlbumFolder(albumName, photo.getTimestamp());
        if (albumDir == null) {
            throw new IllegalStateException(String.format("Album folder '%s' was not found in '%s'.", albumName, dataFolder));
        }

        List<PhotoMetadata> photos = findPhotosInFolder(albumDir, photo);
        if (photos.isEmpty()) {
            throw new IllegalStateException(String.format("Photo with timestamp '%s' was not found in album folder '%s'.", photo.getTimestamp(), albumDir));
        }

        createWritableDirectory(flaggedPhotosFolder);

        for (PhotoMetadata metadata : photos) {
            Path photoPath = metadata.path();
            Path targetPath = flaggedPhotosFolder.resolve(photoPath.getFileName());
            Files.copy(photoPath, targetPath, StandardCopyOption.REPLACE_EXISTING);
            flaggedPhotoRepository.save(new FlaggedPhoto(UUID.randomUUID().toString(), photoPath.getFileName().toString().toLowerCase(), photo.getId(),
                    Instant.ofEpochSecond(metadata.creationSeconds()), Instant.now()));
            log.info("Photo '{}' from album '{}' successfully copied to '{}'.", photoPath.getFileName(), albumName, targetPath);
        }
    }

    @SneakyThrows
    private static void createWritableDirectory(Path directory) {
        Files.createDirectories(directory);
        if (directory.getFileSystem().supportedFileAttributeViews().contains("posix")) {
            Files.setPosixFilePermissions(directory, PosixFilePermissions.fromString("rwxrwxrwx"));
        }
    }

    @SneakyThrows
    @Nullable
    private Path findAlbumFolder(String albumName, Integer timestamp) {
        int year = Instant.ofEpochSecond(timestamp).atZone(ZoneId.systemDefault()).getYear();
        Path yearPath = dataFolder.resolve(String.valueOf(year));

        try (Stream<Path> stream = Files.find(yearPath, 10, (path, attrs) -> attrs.isDirectory() && path.getFileName().toString().equals(albumName))) {
            return stream.findFirst().orElse(null);
        }
    }

    @SneakyThrows
    private List<PhotoMetadata> findPhotosInFolder(Path folder, Photo photo) {
        return findMatchingPhotos(readPhotosMetadata(folder), photo);
    }

    @SneakyThrows
    private List<PhotoMetadata> readPhotosMetadata(Path folder) {
        try (Stream<Path> stream = Files.list(folder)) {
            return stream
                    .filter(Files::isRegularFile)
                    .map(this::getPhotoMetadata)
                    .filter(Objects::nonNull)
                    .toList();
        }
    }

    private List<PhotoMetadata> findMatchingPhotos(List<PhotoMetadata> photoMetadata, Photo photo) {
        long timestamp = photo.getTimestamp();
        List<PhotoMetadata> exactMatches = photoMetadata.stream()
                .filter(metadata -> Math.abs(metadata.creationSeconds() - timestamp) <= 1)
                .toList();

        if (!exactMatches.isEmpty()) {
            return exactMatches;
        }

        long minuteStart = timestamp / 60 * 60;
        List<PhotoMetadata> minuteMatches = photoMetadata.stream()
                .filter(metadata -> metadata.creationSeconds() >= minuteStart && metadata.creationSeconds() < minuteStart + 60)
                .filter(metadata -> matchesExposure(metadata, photo))
                .toList();

        if (!minuteMatches.isEmpty()) {
            log.warn("No photo with the exact timestamp '{}' found. Found {} photo(s) taken within the same minute with the same exposure settings.",
                    timestamp, minuteMatches.size());
        }

        return minuteMatches;
    }

    @Nullable
    private PhotoMetadata getPhotoMetadata(Path path) {
        try (InputStream inputStream = Files.newInputStream(path)) {
            ExifSubIFDDirectory exif = ImageMetadataReader.readMetadata(inputStream).getFirstDirectoryOfType(ExifSubIFDDirectory.class);
            if (exif == null) {
                return null;
            }

            Date creationDate = exif.getDate(TAG_DATETIME_ORIGINAL, TimeZone.getTimeZone(homeTimezoneProvider.getTimezone()));
            if (creationDate == null) {
                return null;
            }

            Integer iso = exif.containsTag(TAG_ISO_EQUIVALENT) ? exif.getInteger(TAG_ISO_EQUIVALENT) : null;
            Double exposureTime = exif.containsTag(TAG_EXPOSURE_TIME) ? exif.getRational(TAG_EXPOSURE_TIME).doubleValue() : null;
            Double aperture = exif.containsTag(TAG_FNUMBER) ? exif.getRational(TAG_FNUMBER).doubleValue() : null;
            return new PhotoMetadata(path, creationDate.getTime() / 1000, iso, exposureTime, aperture);
        }
        catch (Exception e) {
            log.warn("Could not read metadata for '{}': {}", path, e.getMessage());
            return null;
        }
    }

    private static boolean matchesExposure(PhotoMetadata photoMetadata, Photo photo) {
        return Objects.equals(photoMetadata.iso(), photo.getIso())
                && closeTo(photoMetadata.exposureTime(), photo.getShutterSpeed())
                && closeTo(photoMetadata.aperture(), photo.getAperture());
    }

    private static boolean closeTo(@Nullable Double actual, @Nullable Float expected) {
        if (actual == null || expected == null) {
            return actual == null && expected == null;
        }
        return Math.abs(actual - expected) <= EXPOSURE_RELATIVE_TOLERANCE * Math.abs(expected);
    }

    public void replacePhoto(String placeId, String albumId, String replacedPhotoId, Path path) {
        log.info("Uploading a replacement for the photo {}...", replacedPhotoId);
        byte[] data = photoFetcher.fetch(path);

        PendingPhoto pendingPhoto = coreClient.uploadPhoto(placeId, albumId, getPhotoName(), replacedPhotoId, data);

        log.info("Uploading of the replacement has finished. Refreshing the album...");
        retryTemplate.execute(context -> {
            coreClient.refreshAlbum(placeId, albumId, null, pendingPhoto.getBatchId());
            return null;
        });
    }

    public String uploadPhotos(String placeId, @Nullable Instant timestamp, @Nullable String albumId, @Nullable Integer mainPhotoPosition, Path path,
            boolean replaceExisting) {
        ReplacementPlan replacementPlan = ReplacementPlan.EMPTY;
        if (albumId == null) {
            log.info("Album for place {} does not exist. Creating a new album...", placeId);
            albumId = coreClient.createAlbum(placeId, Objects.requireNonNull(timestamp)).getId();
        }
        else if (replaceExisting) {
            replacementPlan = getReplacementPlan(coreClient.getPhotos(placeId, albumId), path);
        }

        for (String photoId : replacementPlan.photoIdsToTrash()) {
            String effectiveAlbumId = albumId;
            retryTemplate.execute(context -> {
                coreClient.removePhoto(placeId, effectiveAlbumId, photoId);
                return null;
            });
        }

        log.info("Starting photos uploading for album {}...", albumId);
        String batchId = uploadPhotos(placeId, albumId, path, whatever -> true, mainPhotoPosition, replacementPlan.replacedPhotoIds());

        if (!asyncUploadingEnabled) {
            log.info("Uploading has finished. Refreshing the album...");
            String effectiveAlbumId = albumId;
            retryTemplate.execute(context -> {
                coreClient.refreshAlbum(placeId, effectiveAlbumId, mainPhotoPosition, batchId);
                return null;
            });
        }

        return coreClient.getPhotos(placeId, albumId).get(mainPhotoPosition != null ? mainPhotoPosition - 1 : 0).getUrl().toString();
    }

    private ReplacementPlan getReplacementPlan(List<Photo> existingPhotos, Path folder) {
        List<PhotoMetadata> files = readPhotosMetadata(folder);

        Map<String, List<PhotoMetadata>> matchesByPhotoId = new HashMap<>();
        Map<Path, Integer> matchedPhotosCountByPath = new HashMap<>();
        for (Photo photo : existingPhotos) {
            List<PhotoMetadata> matches = findMatchingPhotos(files, photo);
            matchesByPhotoId.put(photo.getId(), matches);
            matches.forEach(match -> matchedPhotosCountByPath.merge(match.path(), 1, Integer::sum));
        }

        // Only unambiguous pairs are replaced. Any other existing photo (including all ambiguous candidates) is moved to the trash
        // and the matching files are uploaded as new photos.
        Map<Path, String> replacedPhotoIds = new HashMap<>();
        List<String> photoIdsToTrash = new ArrayList<>();
        for (Photo photo : existingPhotos) {
            List<PhotoMetadata> matches = matchesByPhotoId.get(photo.getId());
            if (matches.size() == 1 && matchedPhotosCountByPath.get(matches.get(0).path()) == 1) {
                replacedPhotoIds.put(matches.get(0).path(), photo.getId());
            }
            else {
                photoIdsToTrash.add(photo.getId());
            }
        }

        log.info("Replacing {} photo(s), moving {} photo(s) to the trash and uploading {} new photo(s).",
                replacedPhotoIds.size(), photoIdsToTrash.size(), files.size() - replacedPhotoIds.size());
        return new ReplacementPlan(replacedPhotoIds, photoIdsToTrash);
    }

    private static Date getPhotoCreationTime(Path path) {
        return getPhotoCreationTime(path, null);
    }

    @SneakyThrows
    private static Date getPhotoCreationTime(Path path, @Nullable TimeZone timeZone) {
        try (InputStream inputStream = Files.newInputStream(path)) {
            Metadata metadata = ImageMetadataReader.readMetadata(inputStream);

            for (Directory directory : metadata.getDirectories()) {
                if (directory.containsTag(TAG_DATETIME_ORIGINAL)) {
                    return directory.getDate(TAG_DATETIME_ORIGINAL, timeZone);
                }
            }
        }

        throw new IllegalStateException("Could not obtain creation date for '" + path + "'.");
    }

    @Nullable
    @SneakyThrows
    private String uploadPhotos(String placeId, String albumId, Path path, Predicate<Path> pathFilter, @Nullable Integer albumMainPhotoPosition,
            Map<Path, String> replacedPhotoIds) {
        try (Stream<Path> paths = Files.list(path)) {
            String batchId = UUID.randomUUID().toString();
            boolean anyUploaded = uploadPhotos(placeId, albumId, batchId, paths.filter(pathFilter), albumMainPhotoPosition, replacedPhotoIds);

            // TODO: When no photos are uploaded, the future always times out.
            if (asyncUploadingEnabled) {
                log.info("Waiting for photos to be processed...");

                CompletableFuture<Void> future = registerUpload(batchId);

                try {
                    future.get(ASYNC_UPLOADING_TIMEOUT.toSeconds(), TimeUnit.SECONDS);
                }
                catch (TimeoutException e) {
                    log.warn("Timed out when waiting for uploading completion.");
                    pendingAsyncUploads.remove(batchId);
                }
                catch (Exception e) {
                    log.error("An unexpected error occurred while waiting for uploading completion.", e);
                    pendingAsyncUploads.remove(batchId);
                }
            }

            return anyUploaded ? batchId : null;
        }
        finally {
            uploadedPhotoRepository.deleteByUploadedBefore(Instant.now().minus(UPLOADED_PHOTOS_RETENTION_POLICY));
        }
    }

    private CompletableFuture<Void> registerUpload(String batchId) {
        CompletableFuture<Void> future = new CompletableFuture<>();
        pendingAsyncUploads.put(batchId, future);
        return future;
    }

    @SneakyThrows
    private boolean uploadPhotos(String placeId, String albumId, String batchId, Stream<Path> paths, @Nullable Integer albumMainPhotoPosition,
            Map<Path, String> replacedPhotoIds) {
        Queue<Path> queue = paths.sorted(comparing(PhotoService::getPhotoCreationTime)).collect(toCollection(LinkedList::new));

        int expectedBatchSize = queue.size();

        int currentParallelRequestsCount = 1;
        int position = 1;

        while (!queue.isEmpty()) {
            List<Future<Double>> futures = new ArrayList<>();
            for (int i = 0; i < currentParallelRequestsCount && !queue.isEmpty(); ++i) {
                Path submittedPath = queue.remove();
                int submittedPosition = position++;

                futures.add(
                    executorService.submit(() -> uploadPhoto(placeId, albumId, batchId, expectedBatchSize, submittedPosition, submittedPath, albumMainPhotoPosition,
                            replacedPhotoIds.get(submittedPath))));
            }

            double sum = 0;
            for (Future<Double> future : futures) {
                try {
                    sum += future.get();
                }
                catch (ExecutionException e) {
                    log.error("An exception occurred in the worker thread.", e.getCause());
                    throw e;
                }
            }
            double averageProcessingSpeed = sum / futures.size();
            currentParallelRequestsCount = Math.min(availableWorkers, (int) Math.ceil(averageProcessingSpeed));

            log.info("Totally {}/{} photos were uploaded.", position - 1, position - 1 + queue.size());
        }

        return position > 1;
    }

    @SneakyThrows
    private double uploadPhoto(String placeId, String albumId, String batchId, int expectedBatchSize, int batchPosition,
            Path path, @Nullable Integer albumMainPhotoPosition, @Nullable String replacedPhotoId) {
        long start = System.currentTimeMillis();
        byte[] data = photoFetcher.fetch(path);
        retryTemplate.execute(context -> {
            doUploadPhoto(placeId, albumId, getPhotoName(), batchId, expectedBatchSize, batchPosition, data, albumMainPhotoPosition, replacedPhotoId);
            return null;
        });
        long uploadDuration = (System.currentTimeMillis() - start) / 1000;
        double fileSize = data.length / (1024.0 * 1024.0);
        uploadedPhotoRepository.save(new UploadedPhoto(path.toString().toLowerCase(), Instant.now()));
        return uploadDuration == 0 ? 0 : 8 * fileSize / uploadDuration;
    }

    private void doUploadPhoto(String placeId, String albumId, String fileName, String batchId, int expectedBatchSize, int batchPosition,
            byte[] data, @Nullable Integer albumMainPhotoPosition, @Nullable String replacedPhotoId) {
        if (asyncUploadingEnabled) {
            Map<String, Object> args = new HashMap<>();
            args.put("agentId", agentIdentifier);
            args.put("fileName", fileName);
            args.put("albumId", albumId);
            args.put("batchId", batchId);
            args.put("expectedBatchSize", expectedBatchSize);
            args.put("batchPosition", batchPosition);
            args.put("albumMainPhotoPosition", albumMainPhotoPosition);
            args.put("replacedPhotoId", replacedPhotoId);
            args.put("data", Base64.getEncoder().encodeToString(data));

            coreClient.createEvent(PHOTO_UPLOADING_TRIGGERED_EVENT_NAME, args);
        }
        else {
            coreClient.uploadPhoto(placeId, albumId, fileName, batchId, expectedBatchSize, batchPosition, replacedPhotoId, data);
        }
    }

    @SneakyThrows
    private List<SynchronizedFolder> getSynchronizedFolders() {
        Optional<Configuration> configuration = configurationRepository.findById(SYNCHRONIZED_FOLDERS_CONFIGURATION_KEY);
        if (configuration.isEmpty()) {
            return List.of();
        }

        return objectMapper.readValue(configuration.get().getValue(), new TypeReference<>() {});
    }

    @Synchronized
    private List<SynchronizedFolder> getAndUpdateNonExpiredSynchronizedFolders() {
        List<SynchronizedFolder> nonExpiredSynchronizedFolders = getSynchronizedFolders().stream()
                .filter(folder -> folder.expiration().isAfter(Instant.now())).toList();
        saveSynchronizedFolders(nonExpiredSynchronizedFolders);
        return nonExpiredSynchronizedFolders;
    }

    @SneakyThrows
    private void saveSynchronizedFolders(List<SynchronizedFolder> synchronizedFolders) {
        configurationRepository.save(new Configuration(SYNCHRONIZED_FOLDERS_CONFIGURATION_KEY, objectMapper.writeValueAsString(synchronizedFolders)));
    }

    @SneakyThrows
    @Nullable
    private Path getAlbumFolder(SynchronizedFolder synchronizedFolder, String expectedAlbumName) {
        Path expectedPath = synchronizedFolder.path().resolve(expectedAlbumName);
        return Files.isDirectory(expectedPath) ? expectedPath : null;
    }

    private boolean isPathCreated(Path path) {
        try {
            return Duration.between(Files.getLastModifiedTime(path).toInstant(), Instant.now()).compareTo(MIN_PHOTO_AGE) > 0;
        }
        catch (Exception e) {
            return false;
        }
    }

    private static String getPhotoName() {
        return UUID.randomUUID() + JPG_SUFFIX;
    }

    private static String getExpectedAlbumName(String placeName, Instant start) {
        return String.join(" ", placeName, start.atZone(ZoneId.systemDefault()).format(DateTimeFormatter.ofPattern("d.M.yyyy")));
    }

    @Override
    public Map<String, Object> getContextData() {
        Map<String, Object> contextData = new HashMap<>();
        contextData.put(SYNCHRONIZED_FOLDERS_CONFIGURATION_KEY, getAndUpdateNonExpiredSynchronizedFolders());
        if (dataFolder != null) {
            contextData.put(DEFAULT_PHOTO_FOLDER_CONFIGURATION_KEY, dataFolder.normalize().toAbsolutePath().toString().replace('\\', '/'));
        }
        return contextData;
    }

    private record PhotoMetadata(Path path, long creationSeconds, @Nullable Integer iso, @Nullable Double exposureTime, @Nullable Double aperture) {}

    private record ReplacementCandidate(Path path, FlaggedPhoto flaggedPhoto, List<FlaggedPhoto> matches) {}

    private record PhotoLocation(String placeId, String albumId) {}

    private record ReplacementPlan(Map<Path, String> replacedPhotoIds, List<String> photoIdsToTrash) {

        private static final ReplacementPlan EMPTY = new ReplacementPlan(Map.of(), List.of());
    }
}
