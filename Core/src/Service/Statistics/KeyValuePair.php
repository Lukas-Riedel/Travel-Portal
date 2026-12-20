<?php
    namespace Core\Service\Statistics;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "KeyValuePair",
        type: "object",
        description: "A class representing a key-value pair",
        required: ["key", "value"],
        properties: [
            new OAS\Property(
                property: "key",
                schema: new OAS\Schema(description: "The key of the key-value pair", type: "string", example: "Prague")
            ),
            new OAS\Property(
                property: "value",
                schema: new OAS\Schema(description: "The value of the key-value pair", oneOf: [
                    new OAS\Schema(type: "string"),
                    new OAS\Schema(type: "number"),
                    new OAS\Schema(type: "boolean"),
                    new OAS\Schema(type: "object"),
                    new OAS\Schema(type: "array", items: new OAS\Schema\Items(type: "string"))
                ], example: 13573)
            )
        ]
    )]
    class KeyValuePair implements \JsonSerializable {
        
        private readonly string $key;
        private readonly mixed $value;

        public function __construct(string $key, mixed $value) {
            $this->key = $key;
            $this->value = $this->convert($value);
        }

        public function getKey() : string {
            return $this->key;
        }

        public function getValue() : mixed {
            return $this->value;
        }

        public function withValue(mixed $value) : KeyValuePair {
            return new KeyValuePair($this->key, $value);
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
        
        private function convert(mixed $value) : mixed {
            return is_numeric($value) ? floatval($value) : $value;
        }
    }
?>
