<?php
    namespace Core\Service\Category;
    
    use OpenApi\Spec as OAS;
    
    #[OAS\Schema(
        component: "RegionType",
        type: "string",
        description: "The type of the region"
    )]
    enum RegionType : string {
        case Geographical = "geographical";
        case GeographicalExtension = "geographicalExtension";
        case Composite = "composite";
    }
?>
