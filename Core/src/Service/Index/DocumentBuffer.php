<?php
    namespace Core\Service\Index;

    use Core\Client\Search\SearchClient;
    use Core\Client\Translation\TranslationClient;
    use Core\Routing\TranslatableText;
    use Monolog\Logger;

    class DocumentBuffer {

        private readonly SearchClient $searchClient;
        private readonly TranslationClient $translationClient;
        private readonly Logger $logger;
        private readonly IndexType $indexType;
        private readonly IndexableEntityType $entityType;
        
        private readonly string $indexName;
        private readonly int $batchSize;
        private readonly array $languages;
        private readonly string $defaultLanguage;

        private array $entries = array();

        public function __construct(SearchClient $searchClient, TranslationClient $translationClient, Logger $logger, IndexType $indexType,
            IndexableEntityType $entityType, string $indexName, int $batchSize, array $languages, string $defaultLanguage) {
            $this->searchClient = $searchClient;
            $this->translationClient = $translationClient;
            $this->logger = $logger;
            $this->indexType = $indexType;
            $this->entityType = $entityType;
            $this->indexName = $indexName;
            $this->batchSize = $batchSize;
            $this->languages = $languages;
            $this->defaultLanguage = $defaultLanguage;
        }

        public function add(string $id, mixed $content, bool $isEmpty) : void {
            $this->entries[] = array("id" => $id, "content" => $content, "isEmpty" => $isEmpty);

            if (count($this->entries) >= $this->batchSize) {
                $this->flush();
            }
        }

        public function flush() : void {
            $documents = match ($this->indexType) {
                IndexType::Composite => $this->getDocumentsForCompositeIndex($this->entries),
                IndexType::Photo => array_map(fn($entry) => $this->getDocumentForPhotoIndex($entry["id"], $entry["content"]), $this->entries)
            };
            $this->entries = array();

            $this->searchClient->index($this->indexName, $documents);
        }

        private function getDocumentsForCompositeIndex(array $entries) : array {
            $translations = $this->translateTerms($entries);

            return array_map(function($entry) use(&$translations) {
                $id = $entry["id"];
                $terms = $entry["content"];

                $names = array();
                $searchTexts = array();
                foreach ($this->languages as $language) {
                    $resolvedTerms = array_values(array_filter(
                        array_map(fn($term) => $this->resolveTerm($term, $language, $translations[$language] ?? array()), $terms),
                        fn($term) => $term !== null && $term !== ""));

                    $names[$language] = $resolvedTerms[0] ?? "";
                    $searchTexts[$language] = implode(" ", array_unique($resolvedTerms));
                }

                return array(
                    "id" => $this->getEntityId($id),
                    "entity_type" => $this->entityType->value,
                    "entity_id" => $id,
                    "entity_name" => $names,
                    "search_text" => $searchTexts,
                    "is_empty" => $entry["isEmpty"]
                );
            }, $entries);
        }

        private function translateTerms(array $entries) : array {
            $requestTexts = array();
            foreach ($entries as &$entry) {
                foreach ($entry["content"] as &$term) {
                    if ($term instanceof TranslatableTerm) {
                        $requestTexts[(new TranslatableText($term->getText(), $term->getContext()))->getRequestText()] = true;
                    }
                }
            }
            $requestTexts = array_keys($requestTexts);

            $translations = array();
            if (count($requestTexts) === 0) {
                return $translations;
            }

            foreach ($this->languages as $language) {
                if ($language === $this->defaultLanguage) {
                    continue;
                }

                try {
                    $translatedTexts = $this->translationClient->translateAll($requestTexts, $this->defaultLanguage, $language);
                }
                catch (\Exception $e) {
                    $this->logger->error("The index terms could not be translated to the language '$language'. Reason: " . $e->getMessage());
                    continue;
                }

                foreach ($requestTexts as $index => $requestText) {
                    $translations[$language][$requestText] = $translatedTexts[$index] ?? null;
                }
            }

            return $translations;
        }

        private function resolveTerm(mixed $term, string $language, array $translations) : ?string {
            if ($term instanceof TranslatableTerm) {
                $text = new TranslatableText($term->getText(), $term->getContext());
                if ($language !== $this->defaultLanguage) {
                    $text->setTranslation($translations[$text->getRequestText()] ?? null);
                }

                return $text->jsonSerialize() . $term->getSuffix();
            }

            return $term === null ? null : strval($term);
        }

        private function getDocumentForPhotoIndex(string $id, array $data) : array {
            return array(
                "id" => $this->getEntityId($id),
                "entity_type" => $this->entityType->value,
                "photo_id" => $id,
                "embedding" => $data["embedding"],
                "place_id" => $data["placeId"],
                "trip_id" => $data["tripId"],
                "year" => $data["year"],
                "album_id" => $data["albumId"],
                "highlight_id" => $data["highlightId"],
                "highlight_tier" => $data["highlightTier"],
                "iso" => $data["iso"],
                "is_place_highlight" => $data["isPlaceHighlight"],
                "is_trip_highlight" => $data["isTripHighlight"],
                "is_place_main_highlight" => $data["isPlaceMainHighlight"]
            );
        }

        private function getEntityId(string $id) : string {
            return $this->entityType->value . "_" . $id;
        }
    }
?>
