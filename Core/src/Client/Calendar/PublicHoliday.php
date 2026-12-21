<?php
    namespace Core\Client\Calendar;

    use Common\Routing\Translatable;
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "PublicHoliday",
        type: "object",
        description: "A class representing a public holiday",
        required: ["name", "category", "date"],
        properties: [
            new OAS\Property(
                property: "name",
                schema: new OAS\Schema(description: "The name of the public holiday", type: "string", example: "Independence Day")
            ),
            new OAS\Property(
                property: "category",
                schema: new OAS\Schema(description: "The category of the public holiday", type: "string", example: "United States")
            ),
            new OAS\Property(
                property: "date",
                schema: new OAS\Schema(description: "The date of the public holiday", type: "string", example: "4.7.2025")
            )
        ]
    )]
    class PublicHoliday implements \JsonSerializable, Translatable {
        
        private readonly string $name;
        private readonly string $category;
        private readonly string $date;

        public function __construct(string $name, string $category, string $date) {
            $this->name = $name;
            $this->category = $category;
            $this->date = $date;
        }

        public function getName() : string {
            return $this->name;
        }

        public function getCategory() : string {
            return $this->category;
        }

        public function getDate() : string {
            return $this->date;
        }

        public function getTranslatableFields() : array {
            return array("name", "category");
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
