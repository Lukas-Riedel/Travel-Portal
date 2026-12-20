<?php
    namespace Core\Service\Lifestyle;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "LifestyleEventType",
        type: "string"
    )]
    enum LifestyleEventType : string {
        case Intake = "intake";
        case Expense = "expense";
        case Weight = "weight";
        case Steps = "steps";
        case BasalMetabolism = "basalMetabolism";
    }
?>
