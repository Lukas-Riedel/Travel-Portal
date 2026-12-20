<?php
    namespace Core\Client\Forecast;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Weather",
        type: "object",
        description: "A class representing a weather forecast",
        required: ["temperature", "wind", "precipitation", "lastUpdate", "validity"],
        properties: [
            new OAS\Property(
                property: "temperature",
                schema: new OAS\Schema(description: "The forecasted temperature in degrees Celsius", type: "number", format: "float", example: 25.6)
            ),
            new OAS\Property(
                property: "clouds",
                schema: new OAS\Schema(description: "The forecasted clouds coverage", ref: "#/components/schemas/Clouds")
            ),
            new OAS\Property(
                property: "wind",
                schema: new OAS\Schema(description: "The forecasted wind speed in meters per second", type: "number", format: "float", example: 13.2)
            ),
            new OAS\Property(
                property: "precipitation",
                schema: new OAS\Schema(description: "The forecasted precipitation", ref: "#/components/schemas/Precipitation")
            ),
            new OAS\Property(
                property: "humidity",
                schema: new OAS\Schema(description: "The forecasted humidity percentage", type: "number", format: "float", example: 65)
            ),
            new OAS\Property(
                property: "lastUpdate",
                schema: new OAS\Schema(description: "The last update time of the weather forecast in epoch seconds", type: "integer", format: "int64", example: 1689786000)
            ),
            new OAS\Property(
                property: "validity",
                schema: new OAS\Schema(description: "The validity time of the weather forecast in epoch seconds", type: "integer", format: "int64", example: 1689786000)
            )
        ]
    )]
    class Weather implements \JsonSerializable {

        private readonly float $temperature;
        private readonly ?Clouds $clouds;
        private readonly float $wind;
        private readonly Precipitation $precipitation;
        private readonly ?float $humidity;
        private readonly int $lastUpdate;
        private readonly int $validity;

        public function __construct(float $temperature, ?Clouds $clouds, float $wind,
            Precipitation $precipitation, ?float $humidity, int $lastUpdate, int $validity) {
            $this->temperature = $temperature;
            $this->clouds = $clouds;
            $this->wind = $wind;
            $this->precipitation = $precipitation;
            $this->humidity = $humidity;
            $this->lastUpdate = $lastUpdate;
            $this->validity = $validity;
        }

        public function getTemperature() : float {
            return $this->temperature;
        }

        public function getClouds() : ?Clouds {
            return $this->clouds;
        }

        public function getWind() : float {
            return $this->wind;
        }

        public function getPrecipitation() : Precipitation {
            return $this->precipitation;
        }

        public function getHumidity() : ?float {
            return $this->humidity;
        }

        public function getLastUpdate() : int {
            return $this->lastUpdate;
        }

        public function getValidity() : int {
            return $this->validity;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
