<?php
    namespace Core\Service\Statistics;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "StatisticsCollection",
        type: "object",
        description: "A class representing a collection of statistics records",
        required: ["statistics", "timestamp"],
        properties: [
            new OAS\Property(
                property: "statistics",
                schema: new OAS\Schema(description: "The statistics records", type: "array", items: new OAS\Schema\Items(ref: "#/components/schemas/Statistics"))
            ),
            new OAS\Property(
                property: "start",
                schema: new OAS\Schema(description: "The timestamp when the statistics records were created in epoch seconds", type: "integer", format: "int64", example: 1688563200)
            ),
        ]
    )]
    class StatisticsCollection implements \JsonSerializable {
        
        private readonly array $statistics;
        private readonly int $timestamp;

        public function __construct(array $statistics, int $timestamp) {
            $this->statistics = $statistics;
            $this->timestamp = $timestamp;
        }

        public function getStatistics() : array {
            return $this->statistics;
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
