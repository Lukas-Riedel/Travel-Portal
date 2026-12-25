<?php
    namespace Core\Service\Label\Condition;

    use Common\Client\Cache\CacheClient;
    use Core\Service\Label\DynamicLabelConditionFactory;
    use Core\Service\Place\Place;
    use Core\Service\Place\PlaceService;

    class MaxAgeDynamicLabelConditionFactory implements DynamicLabelConditionFactory {

        private const PERMANENT_PLACE_IDS_CACHE_KEY = "MaxAgeDynamicLabelConditionFactory:PermanentPlaceIds";
        private const PERMANENT_PLACE_IDS_CACHE_TTL = 60;

        private readonly PlaceService $placeService;
        private readonly CacheClient $memoryCacheClient;

        public function __construct(PlaceService $placeService, CacheClient $memoryCacheClient) {
            $this->placeService = $placeService;
            $this->memoryCacheClient = $memoryCacheClient;
        }

        public function getName() : string {
            return "age.max";
        }

        public function create(mixed $value) : callable {
            $permanentPlaceIds = $this->memoryCacheClient->get(self::PERMANENT_PLACE_IDS_CACHE_KEY);
            if ($permanentPlaceIds === null) {
                $permanentPlaceIds = $this->placeService->getAllPermanentPlaceIds();
                $this->memoryCacheClient->set(self::PERMANENT_PLACE_IDS_CACHE_KEY, $permanentPlaceIds, self::PERMANENT_PLACE_IDS_CACHE_TTL);
            }

            $seconds = intval($value);
            return function(Place $place) use($seconds, $permanentPlaceIds) : bool {
                if (in_array($place->getId(), $permanentPlaceIds)) {
                    return true;
                }

                $threshold = time() - $seconds;
                if (count($place->getDates()) === 0) {
                    return false;
                }

                foreach ($place->getDates() as &$date) {
                    if ($date->getStart() >= $threshold || $date->getEnd() >= $threshold) {
                        return true;
                    }
                }

                return false;
            };
        }
    }
?>
