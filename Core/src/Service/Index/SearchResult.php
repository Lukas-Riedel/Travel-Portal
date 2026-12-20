<?php
    namespace Core\Service\Index;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "SearchResult",
        type: "object",
        description: "A class representing a search result",
        required: ["type", "entity"],
        properties: [
            new OAS\Property(
                property: "type",
                schema: new OAS\Schema(description: "The type of the searched entity", ref: "#/components/schemas/IndexableEntityType")
            ),
            new OAS\Property(
                property: "parent",
                schema: new OAS\Schema(description: "The parent of the searched entity", ref: "#/components/schemas/SearchResult")
            ),
            new OAS\Property(
                property: "entity",
                schema: new OAS\Schema(description: "The searched entity", oneOf: [
                    new OAS\Schema(ref: "#/components/schemas/CategoryIdentifier"),
                    new OAS\Schema(ref: "#/components/schemas/PlaceIdentifier"),
                    new OAS\Schema(ref: "#/components/schemas/AirportIdentifier"),
                    new OAS\Schema(ref: "#/components/schemas/AirlineIdentifier"),
                    new OAS\Schema(ref: "#/components/schemas/Label"),
                    new OAS\Schema(ref: "#/components/schemas/TripIdentifier"),
                    new OAS\Schema(ref: "#/components/schemas/YearIdentifier"),
                    new OAS\Schema(ref: "#/components/schemas/Photo"),
                    new OAS\Schema(ref: "#/components/schemas/Highlight")
                ])
            )
        ]
    )]
    class SearchResult implements \JsonSerializable {
        
        private readonly IndexableEntityType $type;
        private readonly ?SearchResult $parent;
        private readonly mixed $entity;

        public function __construct(IndexableEntityType $type, ?SearchResult $parent, mixed $entity) {
            $this->type = $type;
            $this->parent = $parent;
            $this->entity = $entity;
        }

        public function getType() : IndexableEntityType {
            return $this->type;
        }

        public function getParent() : ?SearchResult {
            return $this->parent;
        }

        public function getEntity() : mixed {
            return $this->entity;
        }

        public function withReplacedParentAndEntity(?SearchResult $parent, mixed $entity) : SearchResult {
            return new SearchResult($this->type, $parent, $entity);
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
