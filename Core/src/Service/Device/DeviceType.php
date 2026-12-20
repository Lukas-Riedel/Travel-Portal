<?php
    namespace Core\Service\Device;
    
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "DeviceType",
        type: "string",
        description: "An enum representing a device type"
    )]
    enum DeviceType : string {
        case Portal = "portal";
        case Agent = "agent";
        case BridgeX = "bridgex";
        
        public static function values() : array {
            return array_map(fn($case) => $case->value, self::cases());
        }
    }
?>
