<?php
    namespace Core\Service\Place;

    use Core\Service\Photo\Album;
    use Core\Service\Trip\TripIdentifier;    
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Date",
        type: "object",
        description: "A class representing a date",
        required: ["start", "end", "layover"],
        properties: [
            new OAS\Property(
                property: "start",
                schema: new OAS\Schema(description: "The start time of the date in epoch seconds", type: "integer", format: "int64", example: 1688563200)
            ),
            new OAS\Property(
                property: "end",
                schema: new OAS\Schema(description: "The end time of the date in epoch seconds", type: "integer", format: "int64", example: 1689786000)
            ),
            new OAS\Property(
                property: "layover",
                schema: new OAS\Schema(description: "Whether the date is a layover", type: "boolean", example: true)
            ),
            new OAS\Property(
                property: "weather",
                schema: new OAS\Schema(description: "The weather forecast for the date", type: "array", items: new OAS\Schema\Items(ref: "#/components/schemas/Weather"))
            ),
            new OAS\Property(
                property: "album",
                schema: new OAS\Schema(description: "The album for the date", ref: "#/components/schemas/Album")
            ),
            new OAS\Property(
                property: "trip",
                schema: new OAS\Schema(description: "The trip of the date", ref: "#/components/schemas/TripIdentifier")
            )
        ]
    )]
    class Date implements \JsonSerializable {  

        private const YEAR_FORMAT = "Y";
              
        private readonly int $start;
        private readonly int $end;
        private readonly bool $layover;
        private readonly array $weather;
        private ?Album $album;
        private ?TripIdentifier $trip;

        public function __construct(int $start, int $end, bool $layover, array $weather,
            ?Album $album, ?TripIdentifier $trip) {
            $this->start = $start;
            $this->end = $end;
            $this->layover = $layover;
            $this->weather = $weather;
            $this->album = $album;
            $this->trip = $trip;
        }

        public function getStart() : int {
            return $this->start;
        }

        public function getEnd() : int {
            return $this->end;
        }

        public function getYear() : int {
            return date(self::YEAR_FORMAT, $this->start);
        }

        public function isLayover() : bool {
            return $this->layover;
        }

        public function getWeather() : array {
            return $this->weather;
        }

        public function getAlbum() : ?Album {
            return $this->album;
        }

        public function resetAlbum() : void {
            $this->album = null;
        }

        public function getTrip() : ?TripIdentifier {
            return $this->trip;
        }

        public function resetTrip() : void {
            $this->trip = null;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
