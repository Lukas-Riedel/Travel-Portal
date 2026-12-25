<?php
    namespace Core\Service\Label;

    interface DynamicLabelConditionFactory {
        public function getName() : string;
        public function create(mixed $value) : callable;
    }
?>
