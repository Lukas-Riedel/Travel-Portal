<?php
    namespace Core\Service\Photo;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "PhotoEmbedding",
        type: "object",
        description: "A class representing a photo embedding",
        required: ["id", "embedding"],
        properties: [
            new OAS\Property(
                property: "id",
                schema: new OAS\Schema(type: "string", description: "The identifier of the photo", example: "d13e8c2e-4f9a-4c2e-b318-6fae77acda7b")
            ),
            new OAS\Property(
                property: "iso",
                schema: new OAS\Schema(type: "integer", description: "The ISO settings of the photo", example: 100)
            ),
            new OAS\Property(
                property: "embedding",
                schema: new OAS\Schema(type: "array", description: "The embedding of the photo", items: new OAS\Schema\Items(type: "number", format: "float"), example: [0.0123, -0.0456, 0.789, 0.001])
            )
        ]
    )]
    class PhotoEmbedding implements \JsonSerializable { 
        
        private readonly string $id;
        private readonly ?int $iso;
        private readonly array $embedding;

        public function __construct(string $id, ?int $iso, array $embedding) {
            $this->id = $id;
            $this->iso = $iso;
            $this->embedding = $embedding;
        }

        public function getId() : string {
            return $this->id;
        }

        public function getIso() : ?int {
            return $this->iso;
        }

        public function getEmbedding() : array {
            return $this->embedding;
        }
        
        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
