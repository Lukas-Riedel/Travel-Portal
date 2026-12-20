<?php
    namespace Core\Service\Trip;

    use OpenApi\Spec as OAS;
    
    #[OAS\Schema(
        component: "TripType",
        type: "string",
        description: "The type of the trip"
    )]
    enum TripType : string {
        case Regular = "regular";
        case Candidate = "candidate";
    }
?>
