<?php
    namespace Core\Service\Authentication;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "User",
        type: "object",
        description: "A class representing a user",
        required: ["id", "name"],
        properties: [
            new OAS\Property(
                property: "id",
                schema: new OAS\Schema(type: "string", description: "The unique identifier of the user", example: "c799fd70-cbc1-4624-992f-a3c740706f8a")
            ),
            new OAS\Property(
                property: "name",
                schema: new OAS\Schema(type: "string", description: "The name of the user", example: "John Doe")
            )
        ]
    )]
    class User implements \JsonSerializable {

        private readonly string $id;
        private readonly string $name;

        public function __construct(string $id, string $name) {
            $this->id = $id;
            $this->name = $name;
        }

        public function getId() : string {
            return $this->id;
        }

        public function getName() : string {
            return $this->name;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
