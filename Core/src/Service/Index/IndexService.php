<?php
    namespace Core\Service\Index;

    use Core\Client\Clustering\ClusteringClient;
    use Core\Client\Embedding\EmbeddingClient;
    use Core\Client\Search\SearchClient;
    use Core\Client\Translation\TranslationClient;
    use Core\Service\Highlight\HighlightTier;
    use Monolog\Logger;
    use Ramsey\Uuid\Uuid;

    class IndexService {

        private const BATCH_SIZE = 1000;

        private const KEYWORD_LANGUAGE = "en";

        private readonly IndexQueryDefinitionFactory $indexQueryDefinitionFactory;
        private readonly ClusteringClient $clusteringClient;
        private readonly EmbeddingClient $embeddingClient;
        private readonly SearchClient $searchClient;
        private readonly TranslationClient $translationClient;
        private readonly Logger $logger;

        private readonly string $compositeIndexName;
        private readonly string $photoIndexName;
        private readonly string $selectedPhotoCandidatesLimitCoefficient;
        private readonly string $clustersCountCoefficient;
        private readonly string $defaultLanguage;

        private array $entityIndexers = array();

        public function __construct(ClusteringClient $clusteringClient, EmbeddingClient $embeddingClient,
            SearchClient $searchClient, Logger $logger, string $compositeIndexName,
            string $photoIndexName, string $selectedPhotoCandidatesLimitCoefficient, string $clustersCountCoefficient,
            TranslationClient $translationClient, string $defaultLanguage) {
            $this->indexQueryDefinitionFactory = new IndexQueryDefinitionFactory();
            $this->clusteringClient = $clusteringClient;
            $this->embeddingClient = $embeddingClient;
            $this->searchClient = $searchClient;
            $this->logger = $logger;
            $this->compositeIndexName = $compositeIndexName;
            $this->photoIndexName = $photoIndexName;
            $this->selectedPhotoCandidatesLimitCoefficient = $selectedPhotoCandidatesLimitCoefficient;
            $this->clustersCountCoefficient = $clustersCountCoefficient;
            $this->translationClient = $translationClient;
            $this->defaultLanguage = $defaultLanguage;
        }

        public function setEntityIndexers(array $entityIndexers) : void {
            $this->entityIndexers = $entityIndexers;
        }

        // TODO: This doesn't really respect the limit (but UI currently doesn't call it in a way that it matters).
        public function search(string $query, string $language, int $limit, array $allowedEntityTypes, bool $emptyEntitiesAllowed) : array {
            $searchResults = array();

            if (in_array(IndexableEntityType::Photo, $allowedEntityTypes)) {
                $searchResults = array_merge($searchResults, array_map(fn($nn) => new SearchResult(IndexableEntityType::Photo, new SearchResult(IndexableEntityType::Place, null, $nn->getParentEntityId()), $nn->getEntityId()),
                    $this->getNearestNeighbourPhotoIds($this->embeddingClient->getTextEmbedding($query, $language), $limit, $limit * $this->selectedPhotoCandidatesLimitCoefficient, true, false, true)));
            }

            if (in_array(IndexableEntityType::Highlight, $allowedEntityTypes)) {
                $searchResults = array_merge($searchResults, array_map(fn($nn) => new SearchResult(IndexableEntityType::Highlight, new SearchResult(IndexableEntityType::Place, null, $nn->getParentEntityId()), $nn->getEntityId()),
                    $this->getNearestNeighbourHighlightIds($this->embeddingClient->getTextEmbedding($query, $language), $limit, $limit * $this->selectedPhotoCandidatesLimitCoefficient, true, false, true)));
            }

            // This only works because the composite index is currently not supposed to contain neither photos nor highlights.
            if (empty($searchResults)) {
                $compositeIndexQuery = $this->getCompositeIndexQuery($query, $language);
                $searchResults = array_merge($searchResults, array_map(fn($searchEntry) => new SearchResult(IndexableEntityType::from($searchEntry->getData()["entity_type"]), null, $searchEntry->getData()["entity_id"]),
                $this->searchClient->search($this->compositeIndexName, $this->indexQueryDefinitionFactory->createCompositeIndexSearchQuery($compositeIndexQuery, $limit, $allowedEntityTypes, $emptyEntitiesAllowed))));
            }

            return $searchResults;
        }

        private function getCompositeIndexQuery(string $query, string $language) : string {
            return $language === $this->defaultLanguage ? $query : $this->translationClient->translate($query, $language, $this->defaultLanguage) ?? $query;
        }

        public function getNearestNeighbourHighlightIds(array $embedding, int $limit, int $neighboursCount, bool $highlightsOnly, bool $placeMainHighlightsOnly, bool $distinctPlacesOnly) : array {
            return $this->getNearestNeighbours("highlight_id", $embedding, $limit, $neighboursCount, $highlightsOnly, $placeMainHighlightsOnly, $distinctPlacesOnly);
        }

        public function getNearestNeighbourPhotoIds(array $embedding, int $limit, int $neighboursCount, bool $highlightsOnly, bool $placeMainHighlightsOnly, bool $distinctPlacesOnly) : array {
            return $this->getNearestNeighbours("photo_id", $embedding, $limit, $neighboursCount, $highlightsOnly, $placeMainHighlightsOnly, $distinctPlacesOnly);
        }

        public function getSelectedPhotoIdsForPlace(string $placeId, array $keywords, int $count, ?string $mainHighlightPhotoId) : array {
            return $this->doGetSelectedPhotoIds($keywords, $count, $mainHighlightPhotoId, array(),
                fn($embedding) => $this->indexQueryDefinitionFactory->createPhotoSelectionQuery(
                    $embedding, round($count / count($keywords)) * $this->selectedPhotoCandidatesLimitCoefficient, null, array($placeId), array(), array(), null, null, null),
                fn($embedding, $prioritizedPhotoIds) => $this->indexQueryDefinitionFactory->createPhotoSelectionQuery(
                    $embedding, count($prioritizedPhotoIds), null, array($placeId), array(), $prioritizedPhotoIds, null, null, null),
                false);
        }

        public function getSelectedPhotoIdsForTrip(string $tripId, array $keywords, int $count, ?string $mainHighlightPhotoId, array $tripPlaceHighlightPhotoIds) : array {
            return $this->doGetSelectedPhotoIds($keywords, $count, $mainHighlightPhotoId, $tripPlaceHighlightPhotoIds,
                fn($embedding) => $this->indexQueryDefinitionFactory->createPhotoSelectionQuery(
                    $embedding, round($count / count($keywords)) * $this->selectedPhotoCandidatesLimitCoefficient, null, array(), array($tripId), array(), null, null, null),
                fn($embedding, $prioritizedPhotoIds) => $this->indexQueryDefinitionFactory->createPhotoSelectionQuery(
                    $embedding, count($prioritizedPhotoIds), null, array(), array($tripId), $prioritizedPhotoIds, null, null, null),
                false);            
        }

        public function getSelectedPhotoIdsForCategory(array $categoryPlaceIds, array $keywords, int $count, ?string $mainHighlightPhotoId, array $placeMainHighlightPhotoIds) : array {
            return $this->doGetSelectedPhotoIds($keywords, $count, $mainHighlightPhotoId, $placeMainHighlightPhotoIds,
                fn($embedding, $tier) => $this->indexQueryDefinitionFactory->createPhotoSelectionQuery(
                    $embedding, round($count / count($keywords)) * $this->selectedPhotoCandidatesLimitCoefficient, null, $categoryPlaceIds, array(), array(), true, null, $tier),
                fn($embedding, $prioritizedPhotoIds) => $this->indexQueryDefinitionFactory->createPhotoSelectionQuery(
                    $embedding, count($prioritizedPhotoIds), null, $categoryPlaceIds, array(), $prioritizedPhotoIds, null, null, null),
                true);
        }

        public function getSelectedPhotoIdsForLabel(array $labelPlaceIds, string $keyword, int $count, ?string $mainHighlightPhotoId, array $placeMainHighlightPhotoIds) : array {
            return $this->doGetSelectedPhotoIds(array($keyword), $count, $mainHighlightPhotoId, $placeMainHighlightPhotoIds,
                fn($embedding, $tier) => $this->indexQueryDefinitionFactory->createPhotoSelectionQuery(
                    $embedding, $count * $this->selectedPhotoCandidatesLimitCoefficient, null, $labelPlaceIds, array(), array(), true, null, $tier),
                fn($embedding, $prioritizedPhotoIds) => $this->indexQueryDefinitionFactory->createPhotoSelectionQuery(
                    $embedding, count($prioritizedPhotoIds), null, $labelPlaceIds, array(), $prioritizedPhotoIds, null, null, null),
                true);
        }

        public function getSelectedPhotoIdsForYear(int $year, array $keywords, int $count, ?string $mainHighlightPhotoId, array $tripMainHighlightPhotoIds) : array {
            return $this->doGetSelectedPhotoIds($keywords, $count, $mainHighlightPhotoId, $tripMainHighlightPhotoIds,
                fn($embedding, $tier) => $this->indexQueryDefinitionFactory->createPhotoSelectionQuery(
                    $embedding, round($count / count($keywords)) * $this->selectedPhotoCandidatesLimitCoefficient, $year, array(), array(), array(), null, true, $tier),
                fn($embedding, $prioritizedPhotoIds) => $this->indexQueryDefinitionFactory->createPhotoSelectionQuery(
                    $embedding, count($prioritizedPhotoIds), $year, array(), array(), $prioritizedPhotoIds, null, null, null),
                true);
        }

        public function reindex() : void {           
            $usedIndexes = array(); 
            foreach (IndexType::cases() as &$indexType) {
                $temporaryIndexName = Uuid::uuid4()->toString();
                $this->searchClient->createIndex($temporaryIndexName, $this->getIndexDefinition($indexType));

                foreach (IndexableEntityType::cases() as &$entityType) {
                    $this->doIndex($temporaryIndexName, $indexType, $entityType, null);
                }

                $this->searchClient->reassignAlias($this->getIndexName($indexType), $temporaryIndexName);
                $usedIndexes[] = $temporaryIndexName;
            }

            $this->searchClient->deleteUnusedIndexes($usedIndexes);
        }

        public function index(IndexType $indexType, IndexableEntityType $entityType, ?string $entityId) : void {
            $this->doIndex($this->getIndexName($indexType), $indexType, $entityType, $entityId);
        }

        private function doIndex(string $indexName, IndexType $indexType, IndexableEntityType $entityType, ?string $entityId) : void {
            $start = microtime(true);
            if ($entityId !== null) {
                $this->logger->debug("Reindexing the '" . $entityId . "' " . $entityType->value . "...");
            }
            foreach ($this->entityIndexers as &$entityIndexer) {
                $documentBuffer = new DocumentBuffer($this->searchClient, $indexType, $entityType, $indexName, self::BATCH_SIZE);
                $entityIndexer->index($documentBuffer, $indexType, $entityType, $entityId);
                $documentBuffer->flush();
            }
            if ($entityId !== null) {
                $this->logger->info("The '" . $entityId . "' " . $entityType->value . " was reindexed in " . round((microtime(true) - $start) * 1000) . " milliseconds.");
            }
        }

        private function getIndexDefinition(IndexType $indexType) : array {
            return match ($indexType) {
                IndexType::Composite => $this->indexQueryDefinitionFactory->createCompositeIndexDefinition(),
                IndexType::Photo => $this->indexQueryDefinitionFactory->createPhotoIndexDefinition()
            };
        }

        private function getIndexName(IndexType $indexType) : string {
            return match ($indexType) {
                IndexType::Composite => $this->compositeIndexName,
                IndexType::Photo => $this->photoIndexName
            };
        }

        private function doGetSelectedPhotoIds(array $keywords, int $count, ?string $mainHighlightPhotoId,
            ?array $prioritizedPhotoIds, callable $entriesQuerySupplier, callable $prioritizedEntriesQuerySupplier, bool $tiered) : array {
            $allPrioritizedPhotoIds = array();
            if ($mainHighlightPhotoId !== null) {
                $allPrioritizedPhotoIds[] = $mainHighlightPhotoId;
            }
            if ($prioritizedPhotoIds !== null) {
                $allPrioritizedPhotoIds = array_merge($allPrioritizedPhotoIds, $prioritizedPhotoIds);
            }

            $prioritizedEntries = array();
            if (!empty($allPrioritizedPhotoIds)) {
                $prioritizedEntries = $this->searchPhotoEntries($keywords,
                    fn($embedding) => $prioritizedEntriesQuerySupplier($embedding, $allPrioritizedPhotoIds));
            }

            $prioritizedPhotoIdsMap = array_flip($prioritizedPhotoIds ?? array());

            if (!$tiered) {
                $searchEntries = $this->searchPhotoEntries($keywords, fn($embedding) => $entriesQuerySupplier($embedding, null));
                foreach ($prioritizedEntries as $photoId => &$searchEntry) {
                    if (!isset($searchEntries[$photoId]) || $searchEntry->getScore() > $searchEntries[$photoId]->getScore()) {
                        $searchEntries[$photoId] = $searchEntry;
                    }
                }

                return $this->selectPhotoIdsFromEntries($searchEntries, $count, $mainHighlightPhotoId, $prioritizedPhotoIdsMap);
            }

            $selectedPhotoIds = $this->selectPhotoIdsFromEntries($prioritizedEntries, $count, $mainHighlightPhotoId, $prioritizedPhotoIdsMap);
            foreach (HighlightTier::cases() as &$tier) {
                $remainingCount = $count - count($selectedPhotoIds);
                if ($remainingCount <= 0) {
                    break;
                }

                $tierEntries = array_diff_key($this->searchPhotoEntries($keywords, fn($embedding) => $entriesQuerySupplier($embedding, $tier->toNumber())), array_flip($selectedPhotoIds));
                $selectedPhotoIds = array_merge($selectedPhotoIds, $this->selectPhotoIdsFromEntries($tierEntries, $remainingCount, $mainHighlightPhotoId, $prioritizedPhotoIdsMap));
            }

            return $selectedPhotoIds;
        }

        private function searchPhotoEntries(array $keywords, callable $querySupplier) : array {
            $searchEntries = array();

            foreach ($keywords as &$keyword) {
                $keywordEmbedding = $this->embeddingClient->getTextEmbedding($keyword, self::KEYWORD_LANGUAGE);
                foreach ($this->searchClient->search($this->photoIndexName, $querySupplier($keywordEmbedding)) as &$searchEntry) {
                    $photoId = $searchEntry->getData()["photo_id"];
                    if (!isset($searchEntries[$photoId]) || $searchEntry->getScore() > $searchEntries[$photoId]->getScore()) {
                        $searchEntries[$photoId] = $searchEntry;
                    }
                }
            }

            return $searchEntries;
        }

        private function selectPhotoIdsFromEntries(array $searchEntries, int $count, ?string $mainHighlightPhotoId, array $prioritizedPhotoIdsMap) : array {
            if (count($searchEntries) <= $count) {
                return array_keys($searchEntries);
            }
            
            $searchEntries = array_values($searchEntries);
            $embeddings = array_map(fn($searchEntry) => $searchEntry->getData()["embedding"], $searchEntries);
            $clusters = $this->clusteringClient->getEmbeddingsClusters($embeddings, round($count * $this->clustersCountCoefficient));

            $clustersMetadata = array();
            foreach ($clusters as $label => $indices) {
                foreach ($indices as &$idx) {
                    $clustersMetadata[$idx] = array(
                        "label" => $label,
                        "size" => count($indices)
                    );
                }
            }

            $candidates = array_map(function($index, $entry) use(&$clustersMetadata, &$mainHighlightPhotoId, &$prioritizedPhotoIdsMap) {
                $photoId = $entry->getData()["photo_id"];
                $clusterMetadata = $clustersMetadata[$index];
                
                return array(
                    "index" => $index,
                    "photoId" => $photoId,
                    "clusterLabel" => $clusterMetadata["label"],
                    "priority" => $entry->getScore() * ($clusterMetadata["size"] ** 2),
                    "typeRank" => match (true) {
                        $photoId === $mainHighlightPhotoId => 0,
                        isset($prioritizedPhotoIdsMap[$photoId]) => 1,
                        default => 2
                    }
                );
            }, array_keys($searchEntries), $searchEntries);

            usort($candidates, fn($a, $b) => ($a["typeRank"] <=> $b["typeRank"]) ?: ($b["priority"] <=> $a["priority"]));

            $selectedPhotoIds = array();
            $usedClusterLabels = array();

            foreach ($candidates as &$candidate) {
                if (count($selectedPhotoIds) >= $count) {
                    break;
                }

                if (!isset($usedClusterLabels[$candidate["clusterLabel"]])) {
                    $selectedPhotoIds[$candidate["index"]] = $candidate["photoId"];
                    $usedClusterLabels[$candidate["clusterLabel"]] = true;
                }
            }

            foreach ($candidates as &$candidate) {
                if (count($selectedPhotoIds) >= $count) {
                    break;
                }

                if (!isset($selectedPhotoIds[$candidate["index"]])) {
                    $selectedPhotoIds[$candidate["index"]] = $candidate["photoId"];
                }
            }

            return array_values($selectedPhotoIds);
        }
        
        private function getNearestNeighbours(string $propertyName, array $embedding, int $limit, int $neighboursCount, bool $highlightsOnly, bool $placeMainHighlightsOnly, bool $distinctPlacesOnly) : array {
            $searchEntries = $this->searchClient->search($this->photoIndexName,
                $this->indexQueryDefinitionFactory->createPhotoNearestNeighbourQuery($embedding, $limit, $neighboursCount, $highlightsOnly, $placeMainHighlightsOnly, $distinctPlacesOnly));

            return array_map(fn($searchEntry) => new NearestNeighbour($searchEntry->getData()[$propertyName], $searchEntry->getData()["place_id"], $searchEntry->getScore()), $searchEntries);
        }
    }
?>
