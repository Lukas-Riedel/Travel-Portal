<?php
    namespace Core\Service\Label;

    use Common\Routing\Translatable;
    use Core\Service\Highlight\Highlight;
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Label",
        type: "object",
        description: "A class representing a label",
        required: ["id", "name"],
        properties: [
            new OAS\Property(
                property: "id",
                schema: new OAS\Schema(type: "string", description: "The unique identifier of the label", example: "c799fd70-cbc1-4624-992f-a3c740706f8a")
            ),
            new OAS\Property(
                property: "name",
                schema: new OAS\Schema(type: "string", description: "The name of the label", example: "City")
            ),
            new OAS\Property(
                property: "dynamic",
                schema: new OAS\Schema(type: "boolean", description: "Whether the label is assigned automatically and cannot be assigned or unassigned manually", example: false)
            ),
            new OAS\Property(
                property: "metadata",
                schema: new OAS\Schema(description: "The metadata of the label", ref: "#/components/schemas/LabelMetadata")
            ),
            new OAS\Property(
                property: "mainHighlight",
                schema: new OAS\Schema(description: "The main highlight of the label", ref: "#/components/schemas/Highlight")
            ),
            new OAS\Property(
                property: "highlights",
                schema: new OAS\Schema(description: "The highlights of the label", type: "array", items: new OAS\Schema\Items(ref: "#/components/schemas/Highlight"))
            )
        ]
    )]
    class Label implements \JsonSerializable, Translatable {

        private readonly string $id;
        private readonly string $name;
        private readonly bool $dynamic;
        private readonly ?LabelMetadata $metadata;
        private readonly ?Highlight $mainHighlight;
        private array $highlights;

        public function __construct(string $id, string $name, bool $dynamic, ?LabelMetadata $metadata, ?Highlight $mainHighlight, array $highlights) {
            $this->id = $id;
            $this->name = $name;
            $this->dynamic = $dynamic;
            $this->metadata = $metadata;
            $this->mainHighlight = $mainHighlight;
            $this->highlights = $highlights;
        }

        public function getId() : string {
            return $this->id;
        }

        public function getName() : string {
            return $this->name;
        }

        public function isDynamic() : bool {
            return $this->dynamic;
        }

        public function getMetadata() : ?LabelMetadata {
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

        public function getTranslatableFields() : array {
            return array("name");
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
