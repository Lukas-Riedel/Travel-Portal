<?php
    namespace Core\Service\Label\Condition;

    use Core\Service\Label\DynamicLabelConditionFactory;
    use Core\Service\Place\Place;

    class NoneCategoryTypeDynamicLabelConditionFactory implements DynamicLabelConditionFactory {

        public function getName() : string {
            return "category.type.none";
        }

        public function create(mixed $value) : callable {
            $forbiddenTypes = (array) $value;
            return function(Place $place) use($forbiddenTypes) : bool {
                foreach ($place->getCategories() as &$category) {
                    if ($category->getCategory() !== null && in_array($category->getCategory()->value, $forbiddenTypes)) {
                        return false;
                    }
                }
                return true;
            };
        }
    }
?>
