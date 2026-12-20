<?php
    namespace Core\Service\TimeTracking;

    use OpenApi\Spec as OAS;
    
    #[OAS\Schema(
        schema: "TimeTrackingEventType",
        type: "string",
        description: "The type of the time tracking event"
    )]
    enum TimeTrackingEventType : string {
        case Vacation = "vacation";
        case Selfcare = "selfcare";
        case Bonus = "bonus";
        case Overtime = "overtime";
        case PlannedWork = 'plannedWork';
    }
?>
