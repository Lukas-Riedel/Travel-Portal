<?php
    namespace Core\Service\Statistics;
    
    use Common\Routing\Translatable;
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Statistics",
        type: "object",
        description: "A class representing a statistics record",
        required: ["name", "value", "unit"],
        properties: [
            new OAS\Property(
                property: "name",
                schema: new OAS\Schema(description: "The name of the statistics record", ref: "#/components/schemas/StatisticsName")
            ),
            new OAS\Property(
                property: "value",
                schema: new OAS\Schema(description: "The value of statistics record", oneOf: [
                    new OAS\Schema(type: "string"),
                    new OAS\Schema(type: "number"),
                    new OAS\Schema(type: "boolean"),
                    new OAS\Schema(type: "array", items: new OAS\Schema\Items(ref: "#/components/schemas/KeyValuePair"))
                ], example: 13573)
            ),
            new OAS\Property(
                property: "unit",
                schema: new OAS\Schema(description: "The unit of the statistics record", ref: "#/components/schemas/StatisticsUnit")
            )
        ]
    )]
    class Statistics implements \JsonSerializable, Translatable {   
             
        private readonly StatisticsName $name;
        private readonly mixed $value;
        private readonly StatisticsUnit $unit;

        public function __construct(StatisticsName $name, mixed $value, StatisticsUnit $unit) {
            $this->name = $name;
            $this->value = $this->convert($value);
            $this->unit = $unit;
        }

        public function getName() : StatisticsName {
            return $this->name;
        }

        public function getValue() : mixed {
            return $this->value;
        }

        public function getUnit() : StatisticsUnit {
            return $this->unit;
        }

        public function hasValue() : bool {
            return $this->value !== null && (!is_array($this->value) || count($this->value) > 0);
        }

        public function withLimitedValuesCount(int $maxValuesCount) : Statistics {
            $newValue = is_array($this->value) ? array_slice($this->value, 0, $maxValuesCount) : $this->value;
            return new Statistics($this->name, $newValue, $this->unit);
        }

        public function getTranslatableFields() : array {
            return $this->name->hasTranslatableKeys() ? array("value.*.key") : array();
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
