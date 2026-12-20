<?php
    namespace Core\Client\Forecast;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Clouds",
        type: "object",
        description: "A class representing a cloud forecast",
        required: ["total"],
        properties: [
            new OAS\Property(
                property: "total",
                schema: new OAS\Schema(description: "The total cloud coverage percentage", type: "number", format: "float", example: 25.6)
            ),
            new OAS\Property(
                property: "low",
                schema: new OAS\Schema(description: "The total low cloud coverage percentage", type: "number", format: "float", example: 13.2)
            ),
            new OAS\Property(
                property: "medium",
                schema: new OAS\Schema(description: "The total medium cloud coverage percentage", type: "number", format: "float", example: 11.8)
             ),
             new OAS\Property(
                property: "high",
                schema: new OAS\Schema(description: "The total high cloud coverage percentage", type: "number", format: "float", example: 0.0)
             ),
             new OAS\Property(
                property: "confidence",
                schema: new OAS\Schema(description: "The confidence of the cloud coverage forecast in percentage", type: "number", format: "float", example: 85)
             )
        ]
    )]
    class Clouds implements \JsonSerializable {

        private readonly float $total;
        private readonly ?float $low;
        private readonly ?float $medium;
        private readonly ?float $high;
        private readonly ?float $confidence;

        public function __construct(float $total, ?float $low, ?float $medium, ?float $high, ?float $confidence) {
            $this->total = $total;
            $this->low = $low;
            $this->medium = $medium;
            $this->high = $high;
            $this->confidence = $confidence;
        }

        public function getTotal() : float {
            return $this->total;
        }

        public function getLow() : ?float {
            return $this->low;
        }

        public function getMedium() : ?float {
            return $this->medium;
        }

        public function getHigh() : ?float {
            return $this->high;
        }

        public function getConfidence() : ?float {
            return $this->confidence;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
