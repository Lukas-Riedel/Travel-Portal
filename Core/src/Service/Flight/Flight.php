<?php
    namespace Core\Service\Flight;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Flight",
        type: "object",
        description: "A class representing a flight",
        required: ["flight", "from", "to", "start", "end"],
        properties: [
            new OAS\Property(
                property: "flight",
                schema: new OAS\Schema(description: "The number of the flight", type: "string", example: "EK139")
            ),
            new OAS\Property(
                property: "registration",
                schema: new OAS\Schema(description: "The registration of the aircraft", type: "string", example: "A6-EOQ")
            ),
            new OAS\Property(
                property: "aircraft",
                schema: new OAS\Schema(description: "The type of the aircraft", type: "string", example: "A388")
            ),
            new OAS\Property(
                property: "airline",
                schema: new OAS\Schema(description: "The identifier of the airline", ref: "#/components/schemas/AirlineIdentifier")
            ),
            new OAS\Property(
                property: "distance",
                schema: new OAS\Schema(description: "The distance of the flight in kilometers", type: "number", format: "float", example: 1732.5)
            ),
            new OAS\Property(
                property: "from",
                schema: new OAS\Schema(description: "The departure airport of the flight", ref: "#/components/schemas/Airport")
            ),
            new OAS\Property(
                property: "to",
                schema: new OAS\Schema(description: "The arrival airport of the flight", ref: "#/components/schemas/Airport")
            ),
            new OAS\Property(
                property: "start",
                schema: new OAS\Schema(description: "The departure time of the flight in epoch seconds", type: "integer", format: "int64", example: 1688563200)
            ),
            new OAS\Property(
                property: "end",
                schema: new OAS\Schema(description: "The arrival time of the flight in epoch seconds", type: "integer", format: "int64", example: 1688570400)
            ),
            new OAS\Property(
                property: "delay",
                schema: new OAS\Schema(description: "The delay of the flight in seconds", type: "integer", example: 7200)
            )
        ]
    )]
    class Flight implements \JsonSerializable {       
         
        private readonly string $flight;
        private readonly ?string $registration;
        private readonly ?string $aircraft;
        private readonly ?AirlineIdentifier $airline;
        private readonly ?float $distance;
        private readonly Airport $from;
        private readonly Airport $to;
        private readonly int $start;
        private readonly int $end;
        private readonly ?int $delay;

        public function __construct(string $flight, ?string $registration, ?string $aircraft, ?AirlineIdentifier $airline,
            ?float $distance, Airport $from, Airport $to, int $start, int $end, ?int $delay) {
            $this->flight = $flight;
            $this->registration = $registration;
            $this->aircraft = $aircraft;
            $this->airline = $airline;
            $this->distance = $distance;
            $this->from = $from;
            $this->to = $to;
            $this->start = $start;
            $this->end = $end;
            $this->delay = $delay;
        }

        public function getFlight() : string {
            return $this->flight;
        }

        public function getRegistration() : ?string {
            return $this->registration;
        }

        public function getAircraft() : ?string {
            return $this->aircraft;
        }

        public function getAirline() : ?AirlineIdentifier {
            return $this->airline;
        }

        public function getDistance() : ?float {
            return $this->distance;
        }

        public function getFrom() : Airport {
            return $this->from;
        }

        public function getTo() : Airport {
            return $this->to;
        }

        public function getStart() : int {
            return $this->start;
        }

        public function getEnd() : int {
            return $this->end;
        }

        public function getDelay() : ?int {
            return $this->delay;
        }

        public function getDuration() : int {
            return $this->end - $this->start;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
