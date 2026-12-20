<?php
    namespace Core\Service\Place;

    use OpenApi\Spec as OAS;
    
    #[OAS\Schema(
        component: "PlaceType",
        type: "string",
        description: "The type of the place"
    )]
    enum PlaceType : string {
        case Regular = "regular";
        case Candidate = "candidate";
    }
?>
