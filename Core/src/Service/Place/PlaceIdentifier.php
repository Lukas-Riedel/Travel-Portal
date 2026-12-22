<?php
    namespace Core\Service\Place;

    use Common\Routing\Translatable;
    use Core\Service\Geocoding\Location;
    use Core\Service\Highlight\Highlight;
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "PlaceIdentifier",
        type: "object",
        description: "A class representing a place identifier",
        required: ["id", "name", "latitude", "longitude", "elevation", "timezone", "score"],
        properties: [
            new OAS\Property(
                property: "id",
                schema: new OAS\Schema(description: "The identifier of the place", type: "string", example: "26135e57-fe89-4a38-82d4-5e0ad0485e28")
            ),
            new OAS\Property(
                property: "name",
                schema: new OAS\Schema(description: "The name of the place", type: "string", example: "Prague")
            ),
            new OAS\Property(
                property: "country",
                schema: new OAS\Schema(type: "string", description: "The country of the place", example: "Czechia")
            ),
            new OAS\Property(
                property: "latitude",
                schema: new OAS\Schema(type: "number", format: "float", description: "The latitude of the place", example: 50.0755)
            ),
            new OAS\Property(
                property: "longitude",
                schema: new OAS\Schema(type: "number", format: "float", description: "The longitude of the place", example: 14.4378)
            ),            
            new OAS\Property(
                property: "elevation",
                schema: new OAS\Schema(type: "integer", description: "The elevation of the place in meters", example: 140)
            ),
            new OAS\Property(
                property: "timezone",
                schema: new OAS\Schema(type: "string", description: "The timezone of the place", example: "Europe/Prague")
            ),
            new OAS\Property(
                property: "mainHighlight",
                schema: new OAS\Schema(description: "The main highlight of the place", ref: "#/components/schemas/Highlight")
            ),
            new OAS\Property(
                property: "score",
                schema: new OAS\Schema(type: "number", format: "float", description: "The score of the place", example: 74)
            ),
            new OAS\Property(
                property: "quality",
                schema: new OAS\Schema(type: "number", format: "float", description: "The quality of the place", example: 88.5)
            ),
            new OAS\Property(
                property: "excerpt",
                schema: new OAS\Schema(type: "string", description: "The excerpt of the place", example: "Prague, the capital of the Czech Republic, is a city where medieval charm meets vibrant modern life. Known as the \"City of a Hundred Spires,\" it dazzles with its Gothic cathedrals, baroque palaces, and the fairytale-like Prague Castle towering above the Vltava River. Strolling across the historic Charles Bridge or wandering the cobblestone lanes of the Old Town, visitors find a mix of history, art, and lively cafés. With its rich culture and timeless beauty, Prague feels both grand and intimate, a city that leaves a lasting impression.")
            )
        ]
    )]
    class PlaceIdentifier implements \JsonSerializable, Translatable { 
               
        private ?string $id;
        private readonly string $name;
        private readonly ?string $country;
        private readonly float $latitude;
        private readonly float $longitude;
        private readonly int $elevation;
        private readonly string $timezone;
        private readonly ?Highlight $mainHighlight;
        private readonly float $score;
        private readonly ?float $quality;
        private readonly ?string $excerpt;

        public function __construct(?string $id, string $name, ?string $country, float $latitude, float $longitude, int $elevation,
            string $timezone, ?Highlight $mainHighlight, float $score, ?float $quality, ?string $excerpt) {
            $this->id = $id;
            $this->name = $name;
            $this->country = $country;
            $this->latitude = $latitude;
            $this->longitude = $longitude;
            $this->elevation = $elevation;
            $this->timezone = $timezone;
            $this->mainHighlight = $mainHighlight;
            $this->score = $score;
            $this->quality = $quality;
            $this->excerpt = $excerpt;
        }

        public function getId() : string {
            return $this->id;
        }

        public function setId(string $id) : void {
            $this->id = $id;
        }

        public function getName() : string {
            return $this->name;
        }

        public function getCountry() : ?string {
            return $this->country;
        }

        public function getLatitude() : float {
            return $this->latitude;
        }

        public function getLongitude() : float {
            return $this->longitude;
        }

        public function getElevation() : int {
            return $this->elevation;
        }

        public function getTimezone() : string {
            return $this->timezone;
        }

        public function getMainHighlight() : ?Highlight {
            return $this->mainHighlight;
        }

        public function getScore() : float {
            return $this->score;
        }
        
        public function getQuality() : ?float {
            return $this->quality;
        }

        public function getExcerpt() : ?string {
            return $this->excerpt;
        }

        public function getLocation() : Location {
            return new Location($this->country, $this->latitude, $this->longitude, $this->elevation, $this->timezone);
        }

        public function getTranslatableFields() : array {
            return array("name" => array("country"), "country", "excerpt");
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
