<?php
    namespace Core\Service\Year;
    
    use Core\Client\Database\DatabaseClient;
    use Core\Client\GenerativeContent\GenerativeContentClient;
    use Core\Service\Fitness\FitnessService;
    use Core\Service\GenerativeContent\GenerativeContentPromptFactory;
    use Core\Service\Highlight\HighlightService;
    use Core\Service\Index\IndexService;
    use Core\Service\Place\PlaceService;
    use Core\Service\Place\PlaceSortingStrategy;
    use Core\Service\Statistics\StatisticsService;
    use Core\Service\Trip\TripIncludedEntity;
    use Core\Service\Trip\TripSortingStrategy;

    class YearService {

        private const HIGHLIGHTS_SELECTING_PLACE_LIMIT = 20;

        private const KEYWORDS_RESPONSE_SCHEMA = array(
            "type" => "array",
            "items" => array(
                "type" => "string",
                "description" => "An English keyword or short visual phrase for the year."
            )
        );
        
        private readonly YearMapper $yearMapper;
        private readonly PlaceService $placeService;
        private readonly IndexService $indexService;
        private readonly HighlightService $highlightService;
        private readonly GenerativeContentPromptFactory $generativeContentPromptFactory;
        private readonly GenerativeContentClient $cachingGenerativeContentClient;

        public function __construct(DatabaseClient $databaseClient, FitnessService $fitnessService, PlaceService $placeService,
            HighlightService $highlightService, StatisticsService $statisticsService, IndexService $indexService, GenerativeContentClient $cachingGenerativeContentClient, GenerativeContentPromptFactory $generativeContentPromptFactory) {
            $this->yearMapper = new YearMapper($databaseClient, $fitnessService, $highlightService, $statisticsService);
            $this->placeService = $placeService;
            $this->generativeContentPromptFactory = $generativeContentPromptFactory;
            $this->indexService = $indexService;
            $this->highlightService = $highlightService;
            $this->cachingGenerativeContentClient = $cachingGenerativeContentClient;
        }

        public function refreshYearHighlights(int $yearId, int $count) : void {
            // TODO: Introduce a property for TripService $tripService.
            global $tripService;

            $year = $this->getYear($yearId);
            if ($year === null) {
                return;
            }

            $places = $this->placeService->getRegularPlaces(null, null, null, $yearId, null, null, null,
                null, time(), null, null, array(), PlaceSortingStrategy::ScoreDescending);
            $trips = $tripService->getRegularTrips($yearId, null, time(), array(TripIncludedEntity::Highlights->value), TripSortingStrategy::OldestAscending);

            $prompt = $this->generativeContentPromptFactory->createYearKeywordsPrompt(implode(", ", array_map(fn($place) => $place->getName(), array_slice($places, 0, self::HIGHLIGHTS_SELECTING_PLACE_LIMIT))));
            $response = $this->cachingGenerativeContentClient->getResponse($prompt, self::KEYWORDS_RESPONSE_SCHEMA);

            $keywords = array((string) $yearId);
            if ($response !== null) {
                $decoded = json_decode($response, true);
                if (is_array($decoded)) {
                    $keywords = $decoded;
                }
            }

            $selectedPhotoIds = $this->indexService->getSelectedPhotoIdsForYear($yearId, $keywords, $count,
                $year->getMainHighlight()?->getPhoto()?->getId(), array_filter(array_map(fn($trip) => $trip->getMainHighlight()?->getPhoto()?->getId(), $trips)));

            foreach ($year->getHighlights() as &$highlight) {
                if (!in_array($highlight->getPhoto()->getId(), $selectedPhotoIds)) {
                    $this->highlightService->removeYearHighlight($yearId, $highlight->getId());
                }
            }

            $existingHighlightPhotoIds = array_map(fn($highlight) => $highlight->getPhoto()->getId(), $year->getHighlights());
            foreach ($selectedPhotoIds as &$photoId) {
                if (!in_array($photoId, $existingHighlightPhotoIds)) {
                    $this->highlightService->createYearHighlight($yearId, $photoId, null);
                }
            }
        }

        public function getYear(int $year) : ?Year {
            $years = $this->yearMapper->selectYears($year, YearIncludedEntity::values());
            return count($years) === 1 ? $years[0] : null;
        }

        public function getYears(array $includedEntities) : array {
            return $this->yearMapper->selectYears(null, $includedEntities);
        }

        public function getYearIdentifier(int $year) : ?YearIdentifier {
            return $this->yearMapper->selectYearIdentifier($year);
        }

        public function getOrCreateYearIdentifier(int $year) : YearIdentifier {
            $yearIdentifier = $this->getYearIdentifier($year);
            if ($yearIdentifier !== null) {
                return $yearIdentifier;
            }

            $yearIdentifier = new YearIdentifier($year, null);
            $this->yearMapper->insertYearIdentifier($yearIdentifier);

            return $yearIdentifier;
        }

        public function updateYearMainHighlight(int $year, ?string $highlightIdentifier) : bool {
            return $this->yearMapper->updateYearMainHighlight($year, $highlightIdentifier);
        }
    }
?>
