<?php
    namespace Core\Service\Category;

    use Common\Routing\Translatable;
    use Core\Service\Highlight\Highlight;
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Category",
        type: "object",
        description: "A class representing a category",
        required: ["id", "name", "category"],
        properties: [
            new OAS\Property(
                property: "id",
                schema: new OAS\Schema(description: "The identifier of the category", type: "string", example: "26135e57-fe89-4a38-82d4-5e0ad0485e28")
            ),
            new OAS\Property(
                property: "name",
                schema: new OAS\Schema(description: "The name of the category", type: "string", example: "Europe")
            ),
            new OAS\Property(
                property: "category",
                schema: new OAS\Schema(description: "The category of the category", ref: "#/components/schemas/CategoryCategory")
            ),
            new OAS\Property(
                property: "metadata",
                schema: new OAS\Schema(description: "The metadata of the category", ref: "#/components/schemas/CategoryMetadata")
            ),
            new OAS\Property(
                property: "mainHighlight",
                schema: new OAS\Schema(description: "The main highlight of the category", ref: "#/components/schemas/Highlight")
            ),
            new OAS\Property(
                property: "highlights",
                schema: new OAS\Schema(description: "The highlights of the category", type: "array", items: new OAS\Schema\Items(ref: "#/components/schemas/Highlight"))
            ),
            new OAS\Property(
                property: "statistics",
                schema: new OAS\Schema(description: "The statistics of the category", type: "array", items: new OAS\Schema\Items(ref: "#/components/schemas/Statistics"))
            )
        ]
    )]
    class Category implements \JsonSerializable, Translatable {        
        
        private readonly string $id;
        private readonly string $name;
        private readonly CategoryCategory $category;
        private readonly ?CategoryMetadata $metadata;
        private readonly ?Highlight $mainHighlight;
        private array $highlights;
        private array $statistics;

        public function __construct(string $id, string $name, CategoryCategory $category, ?CategoryMetadata $metadata,
            ?Highlight $mainHighlight, array $highlights, array $statistics) {
            $this->id = $id;
            $this->name = $name;
            $this->category = $category;
            $this->metadata = $metadata;
            $this->mainHighlight = $mainHighlight;
            $this->highlights = $highlights;
            $this->statistics = $statistics;
        }

        public function getId() : string {
            return $this->id;
        }

        public function getName() : string {
            return $this->name;
        }

        public function getCategory() : CategoryCategory {
            return $this->category;
        }

        public function getMetadata() : ?CategoryMetadata {
            return $this->metadata;
        }

        public function getMainHighlight() : ?Highlight {
            return $this->mainHighlight;
        }

        public function getHighlights() : array {
            return $this->highlights;
        }

        public function resetHighlights() : void {
            $this->highlights = array();
        }

        public function getStatistics() : array {
            return $this->statistics;
        }

        public function resetStatistics() : void {
            $this->statistics = array();
        }

        public function setStatistics(array $statistics) : void {
            $this->statistics = $statistics;
        }

        public function getTranslatableFields() : array {
            return array("name");
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
