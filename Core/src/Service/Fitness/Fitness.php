<?php

    namespace Core\Service\Fitness;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Fitness",
        type: "object",
        description: "A class representing a fitness record",
        required: ["steps", "seconds", "distance"],
        properties: [
            new OAS\Property(
                property: "steps",
                schema: new OAS\Schema(type: "integer", description: "The number of steps taken within the record", example: 8742)
            ),
            new OAS\Property(
                property: "seconds",
                schema: new OAS\Schema(type: "integer", description: "The duration of the activity in seconds within the record", example: 3721)
            ),
            new OAS\Property(
                property: "distance",
                schema: new OAS\Schema(type: "number", format: "float", description: "The distance covered in kilometers within the record", example: 6.4)
            )
        ]
    )]
    class Fitness implements \JsonSerializable {      
          
        private readonly int $steps;
        private readonly int $seconds;
        private readonly float $distance;

        public function __construct(int $steps, int $seconds, float $distance) {
            $this->steps = $steps;
            $this->seconds = $seconds;
            $this->distance = $distance;
        }

        public function getSteps() : int {
            return $this->steps;
        }

        public function getSeconds() : int {
            return $this->seconds;
        }

        public function getDistance() : float {
            return $this->distance;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
