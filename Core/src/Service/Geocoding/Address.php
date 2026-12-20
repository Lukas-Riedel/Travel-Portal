<?php
    namespace Core\Service\Geocoding;
    
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Address",
        type: "object",
        description: "A class representing an address",
        required: ["name", "address"],
        properties: [
            new OAS\Property(
                property: "name",
                schema: new OAS\Schema(type: "string", description: "The human-readable name of the location (e.g., hotel or airport)", example: "Hotel Taggat")
            ),
            new OAS\Property(
                property: "address",
                schema: new OAS\Schema(type: "string", description: "The string representation of the address", example: "108 Rue Vendôme, 69006 Lyon, France")
            )
        ]
    )]
    class Address implements \JsonSerializable {
            
        private readonly string $name;
        private readonly string $address;

        public function __construct(string $name, string $address) {
            $this->name = $name;
            $this->address = $address;
        }

        public function getName() : string {
            return $this->name;
        }

        public function getAddress() : string {
            return $this->address;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
