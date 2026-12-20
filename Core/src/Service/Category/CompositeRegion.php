<?php
    namespace Core\Service\Category;
    
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "CompositeRegion",
        type: "object",
        description: "A class representing a composite region",
        required: ["category", "includedCategories", "excludedCategories"],
        properties: [
            new OAS\Property(
                property: "category",
                schema: new OAS\Schema(description: "The category representing the composite region", ref: "#/components/schemas/CategoryIdentifier")
            ),
            new OAS\Property(
                property: "includedCategories",
                schema: new OAS\Schema(type: "array", description: "The list of category identifiers included in the composite region", items: new OAS\Schema\Items(ref: "#/components/schemas/CategoryIdentifier"))
            ),
            new OAS\Property(
                property: "excludedCategories",
                schema: new OAS\Schema(type: "array", description: "The list of category identifiers excluded from the composite region", items: new OAS\Schema\Items(ref: "#/components/schemas/CategoryIdentifier"))
            )
        ]
    )]
    class CompositeRegion implements \JsonSerializable {
              
        private readonly CategoryIdentifier $category;
        private readonly array $includedCategories;
        private readonly array $excludedCategories;

        public function __construct(CategoryIdentifier $category, array $includedCategories, array $excludedCategories) {
            $this->category = $category;
            $this->includedCategories = $includedCategories;
            $this->excludedCategories = $excludedCategories;
        }

        public function getCategory() : CategoryIdentifier {
            return $this->category;
        }

        public function getIncludedCategories() : array {
            return $this->includedCategories;
        }

        public function getExcludedCategories() : array {
            return $this->excludedCategories;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
