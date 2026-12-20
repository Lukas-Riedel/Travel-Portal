<?php
    namespace Core\Service\Statistics;

    use OpenApi\Spec as OAS;
    
    #[OAS\Schema(
        component: "StatisticsKind",
        type: "string",
        description: "The kind of the statistics record"
    )]
    enum StatisticsKind : string {
        case Fact = "fact";
        case Standings = "standings";
    }
?>
