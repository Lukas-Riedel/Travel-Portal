<?php
    namespace Core\Service\Label\Condition;

    use Core\Service\Label\DynamicLabelConditionFactory;
    use Core\Service\Place\Place;

    class MinAbsLatitudeDynamicLabelConditionFactory implements DynamicLabelConditionFactory {

        public function getName() : string {
            return "latitude.abs.min";
        }

        public function create(mixed $value) : callable {
            $floatValue = floatval($value);
            return fn(Place $place) : bool => abs($place->getLatitude()) >= $floatValue;
        }
    }
?>
