<?php
    namespace Core\Service\Label\Condition;

    use Core\Service\Label\DynamicLabelConditionFactory;
    use Core\Service\Place\Place;

    class MinElevationDynamicLabelConditionFactory implements DynamicLabelConditionFactory {

        public function getName() : string {
            return "elevation.min";
        }

        public function create(mixed $value) : callable {
            return fn(Place $place) : bool => $place->getElevation() >= $value;
        }
    }
?>
