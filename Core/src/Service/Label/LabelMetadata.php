<?php
    namespace Core\Service\Label;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "LabelMetadata",
        type: "object",
        description: "A class representing metadata of a label",
        properties: [
            new OAS\Property(
                property: "unicode",
                schema: new OAS\Schema(type: "string", description: "The unicode of the label", example: "1f3d9")
            )
        ]
    )]
    class LabelMetadata implements \JsonSerializable {       
         
        private readonly ?string $unicode;

        public function __construct(?string $unicode) {
            $this->unicode = $unicode;
        }

        public function getUnicode() : ?string {
            return $this->unicode;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
