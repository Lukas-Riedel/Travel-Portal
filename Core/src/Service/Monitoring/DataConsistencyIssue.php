<?php
    namespace Core\Service\Monitoring;
    
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "DataConsistencyIssue",
        type: "object",
        description: "A class representing a data consistency issue",
        required: ["name", "key", "context", "timestamp"],
        properties: [
            new OAS\Property(
                property: "name",
                schema: new OAS\Schema(type: "string", description: "The name of the data consistency issue", example: "EMPTY_ALBUM")
            ),
            new OAS\Property(
                property: "key",
                schema: new OAS\Schema(type: "string", description: "The key of the data consistency issue", example: "86e22d7d-5e5c-4cfe-acd0-750d63569bfc")
            ),
            new OAS\Property(
                property: "context",
                schema: new OAS\Schema(description: "The context of the data consistency issue", oneOf: [
                    new OAS\Schema(type: "object"),
                    new OAS\Schema(type: "array", items: new OAS\Schema\Items(type: "string")),
                    new OAS\Schema(type: "string")
                ])
            ),
            new OAS\Property(
                property: "timestamp",
                schema: new OAS\Schema(type: "integer", description: "The timestamp of the data consistency issue", example: 1722819900)
            )
        ]
    )]
    class DataConsistencyIssue implements \JsonSerializable {
        
        private readonly string $name;
        private readonly string $key;
        private readonly mixed $context;
        private readonly int $timestamp;

        public function __construct(string $name, string $key, mixed $context, int $timestamp) {
            $this->name = $name;
            $this->key = $key;
            $this->context = $context;
            $this->timestamp = $timestamp;
        }

        public function getName() : string {
            return $this->name;
        }

        public function getKey() : string {
            return $this->key;
        }

        public function getContext() : mixed {
            return $this->context;
        }

        public function getTimestamp() : int {
            return $this->timestamp;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
