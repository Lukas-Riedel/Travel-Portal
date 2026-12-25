<?php
    namespace Core\Service\Label\Condition;

    use Core\Service\Label\DynamicLabelConditionFactory;
    use Core\Service\Place\Place;

    class AnyCategoryTypeDynamicLabelConditionFactory implements DynamicLabelConditionFactory {

        public function getName() : string {
            return "category.type.any";
        }

        public function create(mixed $value) : callable {
            $allowedTypes = (array) $value;
            return function(Place $place) use($allowedTypes) : bool {
                foreach ($place->getCategories() as &$category) {
                    if ($category->getCategory() !== null && in_array($category->getCategory()->value, $allowedTypes)) {
                        return true;
                    }
                }
                return false;
            };
        }
    }
?>
