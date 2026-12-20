<?php
    namespace Core\Service\Year;

    use Core\Service\Highlight\Highlight;
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "YearIdentifier",
        type: "object",
        description: "A class representing a year identifier",
        required: ["id"],
        properties: [
            new OAS\Property(
                property: "id",
                schema: new OAS\Schema(description: "The identifier of the year", type: "integer", example: "2025")
            ),
            new OAS\Property(
                property: "mainHighlight",
                schema: new OAS\Schema(description: "The main highlight of the year", ref: "#/components/schemas/Highlight")
            )
        ]
    )]
    class YearIdentifier implements \JsonSerializable {   
             
        private int $id;
        private readonly ?Highlight $mainHighlight;

        public function __construct(int $id, ?Highlight $mainHighlight) {
            $this->id = $id;
            $this->mainHighlight = $mainHighlight;
        }

        public function getId() : int {
            return $this->id;
        }

        public function getMainHighlight() : ?Highlight {
            return $this->mainHighlight;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
