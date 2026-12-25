<?php
    namespace Core\Service\Label\Condition;

    use Core\Service\Label\DynamicLabelConditionFactory;
    use Core\Service\Place\Place;

    class MaxElevationDynamicLabelConditionFactory implements DynamicLabelConditionFactory {

        public function getName() : string {
            return "elevation.max";
        }

        public function create(mixed $value) : callable {
            return fn(Place $place) : bool => $place->getElevation() <= $value;
        }
    }
?>
