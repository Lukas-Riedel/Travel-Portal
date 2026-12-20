<?php
    namespace Core\Service\Year;

    use Core\Service\Highlight\Highlight;
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Year",
        type: "object",
        description: "A class representing a year",
        required: ["id"],
        properties: [
            new OAS\Property(
                property: "id",
                schema: new OAS\Schema(description: "The identifier of the year", type: "integer", example: "2025")
            ),
            new OAS\Property(
                property: "mainHighlight",
                schema: new OAS\Schema(description: "The main highlight of the year", ref: "#/components/schemas/Highlight")
            ),
            new OAS\Property(
                property: "fitness",
                schema: new OAS\Schema(description: "The day fitness records of the year", type: "array", items: new OAS\Schema\Items(ref: "#/components/schemas/Fitness"))
            ),
            new OAS\Property(
                property: "highlights",
                schema: new OAS\Schema(description: "The highlights of the year", type: "array", items: new OAS\Schema\Items(ref: "#/components/schemas/Highlight"))
            ),
            new OAS\Property(
                property: "statistics",
                schema: new OAS\Schema(description: "The statistics of the year", type: "array", items: new OAS\Schema\Items(ref: "#/components/schemas/Statistics"))
            )
        ]
    )]
    class Year implements \JsonSerializable {  
              
        private readonly int $id;
        private readonly ?Highlight $mainHighlight;
        private readonly array $fitness;
        private array $highlights;
        private array $statistics;

        public function __construct(int $id, ?Highlight $mainHighlight, array $fitness, array $highlights, array $statistics) {
            $this->id = $id;
            $this->fitness = $fitness;
            $this->highlights = $highlights;
            $this->mainHighlight = $mainHighlight;
            $this->statistics = $statistics;
        }

        public function getId() : int {
            return $this->id;
        }

        public function getMainHighlight() : ?Highlight {
            return $this->mainHighlight;
        }

        public function getFitness() : array {
            return $this->fitness;
        }

        public function resetFitness() : void {
            $this->fitness = array();
        }

        public function getHighlights() : array {
            return $this->highlights;
        }

        public function resetHighlights() : void {
            $this->highlights = array();
        }

        public function getStatistics() : array {
            return $this->statistics;
        }

        public function resetStatistics() : void {
            $this->statistics = array();
        }

        public function setStatistics(array $statistics) : void {
            $this->statistics = $statistics;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
