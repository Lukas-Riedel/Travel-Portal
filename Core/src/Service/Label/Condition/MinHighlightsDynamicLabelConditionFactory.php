<?php
    namespace Core\Service\Label\Condition;

    use Core\Service\Label\DynamicLabelConditionFactory;
    use Core\Service\Place\Place;

    class MinHighlightsDynamicLabelConditionFactory implements DynamicLabelConditionFactory {

        public function getName() : string {
            return "highlights.min";
        }

        public function create(mixed $value) : callable {
            $minCount = intval($value);
            return fn(Place $place) : bool => count($place->getHighlights()) >= $minCount;
        }
    }
?>
