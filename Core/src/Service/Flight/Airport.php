<?php
    namespace Core\Service\Flight;

    use Common\Routing\Translatable;
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Airport",
        type: "object",
        description: "A class representing an airport",
        required: ["shortName"],
        properties: [
            new OAS\Property(
                property: "id",
                schema: new OAS\Schema(description: "The system-generated identifier of the airport", type: "string", example: "8f3b0c9a-5cfa-4d47-bf5e-8e8f9f3a1a2b")
            ),
            new OAS\Property(
                property: "shortName",
                schema: new OAS\Schema(description: "The short name of the airport", type: "string", example: "Prague")
            ),
            new OAS\Property(
                property: "longName",
                schema: new OAS\Schema(description: "The long name of the airport", type: "string", example: "Václav Havel Prague Airport")
            ),
            new OAS\Property(
                property: "code",
                schema: new OAS\Schema(description: "The IATA code of the airport", type: "string", example: "PRG")
            ),
            new OAS\Property(
                property: "country",
                schema: new OAS\Schema(description: "The country of the airport", type: "string", example: "Czechia")
            ),
            new OAS\Property(
                property: "latitude",
                schema: new OAS\Schema(description: "The latitude coordinate of the airport", type: "number", format: "float", example: 50.100833)
            ),
            new OAS\Property(
                property: "longitude",
                schema: new OAS\Schema(description: "The longitude coordinate of the airport", type: "number", format: "float", example: 14.26)
            ),
            new OAS\Property(
                property: "timezone",
                schema: new OAS\Schema(description: "The timezone of the airport", type: "string", example: "Europe/Prague")
            )
        ]
    )]
    class Airport implements \JsonSerializable, Translatable {   
             
        private readonly ?string $id;
        private readonly string $shortName;
        private readonly ?string $longName;
        private readonly ?string $code;
        private readonly ?string $country;
        private readonly ?float $latitude;
        private readonly ?float $longitude;
        private readonly ?string $timezone;

        public function __construct(?string $id, string $shortName, ?string $longName, ?string $code,
            ?string $country, ?float $latitude, ?float $longitude, ?string $timezone) {
            $this->id = $id;
            $this->shortName = $shortName;
            $this->longName = $longName;
            $this->code = $code;
            $this->country = $country;
            $this->latitude = $latitude;
            $this->longitude = $longitude;
            $this->timezone = $timezone;
        }

        public function getId() : ?string {
            return $this->id;
        }

        public function getShortName() : string {
            return $this->shortName;
        }

        public function getLongName() : ?string {
            return $this->longName;
        }

        public function getCode() : ?string {
            return $this->code;
        }

        public function getCountry() : ?string {
            return $this->country;
        }

        public function getLatitude() : ?float {
            return $this->latitude;
        }

        public function getLongitude() : ?float {
            return $this->longitude;
        }

        public function getTimezone() : ?string {
            return $this->timezone;
        }

        public function getAirportIdentifier() : AirportIdentifier {
            return new AirportIdentifier($this->id, $this->longName, $this->code, $this->country, $this->latitude, $this->longitude, $this->timezone);
        }

        public function getTranslatableFields() : array {
            return array("shortName", "longName", "country");
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
