<?php
    namespace Core\Service\Category;
    
    use Common\Routing\Translatable;
    use Core\Service\Highlight\Highlight;
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "CategoryIdentifier",
        type: "object",
        description: "A class representing a category identifier",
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
            )
        ]
    )]

    class CategoryIdentifier implements \JsonSerializable, Translatable {   
             
        private ?string $id;
        private readonly string $name;
        private readonly CategoryCategory $category;
        private readonly ?CategoryMetadata $metadata;
        private readonly ?Highlight $mainHighlight;

        public function __construct(?string $id, string $name, CategoryCategory $category,
            ?CategoryMetadata $metadata, ?Highlight $mainHighlight) {
            $this->id = $id;
            $this->name = $name;
            $this->category = $category;
            $this->metadata = $metadata;
            $this->mainHighlight = $mainHighlight;
        }

        public function getId() : string {
            return $this->id;
        }

        public function setId(string $id) : void {
            $this->id = $id;
        }

        public function getName() : string {
            return $this->name;
        }

        public function getCategory() : ?CategoryCategory {
            return $this->category;
        }

        public function getMetadata() : ?CategoryMetadata {
            return $this->metadata;
        }

        public function getMainHighlight() : ?Highlight {
            return $this->mainHighlight;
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
