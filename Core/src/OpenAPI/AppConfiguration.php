<?php
    namespace Core\OpenAPI;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "DynamicLabelsConfiguration",
        type: "array",
        description: "The dynamic labels configuration",
        items: new OAS\Schema\Items(
            type: "object",
            required: ["name", "conditions"],
            properties: [
                new OAS\Property(property: "name", schema: new OAS\Schema(type: "string", example: "Last year")),
                new OAS\Property(
                    property: "conditions",
                    schema: new OAS\Schema(
                        type: "array",
                        description: "The conditions that must all be satisfied for a place to receive the label",
                        items: new OAS\Schema\Items(
                            type: "object",
                            required: ["type", "value"],
                            properties: [
                                new OAS\Property(property: "type", schema: new OAS\Schema(type: "string", example: "age.max")),
                                new OAS\Property(
                                    property: "value",
                                    schema: new OAS\Schema(
                                        oneOf: [
                                            new OAS\Schema(type: "number", format: "float", example: 31536000),
                                            new OAS\Schema(type: "string", example: "ocean"),
                                            new OAS\Schema(type: "array", items: new OAS\Schema\Items(type: "string"), example: ["ocean", "sea", "bay"])
                                        ]
                                    )
                                )
                            ]
                        )
                    )
                )
            ]
        )
    )]
    #[OAS\Schema(
        component: "HomeLocationConfiguration",
        type: "object",
        description: "The home location configuration",
        required: ["country", "latitude", "longitude", "timezone", "countryCode"],
        properties: [
            new OAS\Property(property: "country", schema: new OAS\Schema(type: "string", example: "Czechia")),
            new OAS\Property(property: "latitude", schema: new OAS\Schema(type: "number", format: "float", example: 50.0755)),
            new OAS\Property(property: "longitude", schema: new OAS\Schema(type: "number", format: "float", example: 14.4378)),
            new OAS\Property(property: "timezone", schema: new OAS\Schema(type: "string", example: "Europe/Prague")),
            new OAS\Property(property: "countryCode", schema: new OAS\Schema(type: "string", example: "CZ"))
        ]
    )]
    #[OAS\Schema(
        component: "ExpensifyConfiguration",
        type: "object",
        description: "The expensify configuration",
        required: ["mainCurrency"],
        properties: [
            new OAS\Property(property: "mainCurrency", schema: new OAS\Schema(ref: "#/components/schemas/ExpenseCurrency")),
            new OAS\Property(property: "account", schema: new OAS\Schema(type: "string", description: "The IBAN of the account to which debts are paid", example: "CZ6508000000192000145399"))
        ]
    )]
    #[OAS\Schema(
        component: "CalendarConfiguration",
        type: "object",
        description: "The calendar configuration",
        properties: [
            new OAS\Property(property: "stays", schema: new OAS\Schema(type: "string", example: "https://calendar.google.com/calendar/ical/example%40group.calendar.google.com/private-token/basic.ics")),
            new OAS\Property(property: "carRentals", schema: new OAS\Schema(type: "string", example: "https://calendar.google.com/calendar/ical/example%40group.calendar.google.com/private-token/basic.ics")),
            new OAS\Property(property: "trips", schema: new OAS\Schema(type: "string", example: "https://calendar.google.com/calendar/ical/example%40group.calendar.google.com/private-token/basic.ics")),
            new OAS\Property(property: "places", schema: new OAS\Schema(type: "string", example: "https://calendar.google.com/calendar/ical/example%40group.calendar.google.com/private-token/basic.ics")),
            new OAS\Property(property: "flights", schema: new OAS\Schema(type: "string", example: "https://calendar.google.com/calendar/ical/example%40group.calendar.google.com/private-token/basic.ics")),
            new OAS\Property(property: "watchedFlights", schema: new OAS\Schema(type: "string", example: "https://calendar.google.com/calendar/ical/example%40group.calendar.google.com/private-token/basic.ics"))
        ]
    )]
    #[OAS\Schema(
        component: "TimeTrackingConfiguration",
        type: "object",
        description: "The time tracking configuration",
        required: ["currentFte", "expectedOvertimePerDay", "openingBalance"],
        properties: [
            new OAS\Property(property: "currentFte", schema: new OAS\Schema(type: "number", format: "float", example: 1.0)),
            new OAS\Property(property: "expectedOvertimePerDay", schema: new OAS\Schema(type: "number", format: "float", example: 1.6)),
            new OAS\Property(
                property: "openingBalance",
                schema: new OAS\Schema(type: "object", required: ["bonus", "selfcare", "vacation"], properties: [
                    new OAS\Property(property: "bonus", schema: new OAS\Schema(type: "number", format: "float", example: 0)),
                    new OAS\Property(property: "selfcare", schema: new OAS\Schema(type: "number", format: "float", example: 12.8)),
                    new OAS\Property(property: "vacation", schema: new OAS\Schema(type: "number", format: "float", example: 160))
                ])
            )
        ]
    )]
    #[OAS\Schema(
        component: "EphemeralTasksConfiguration",
        type: "array",
        description: "The ephemeral tasks configuration",
        items: new OAS\Schema\Items(
            type: "object",
            required: ["source", "title", "text", "priority", "trigger"],
            properties: [
                new OAS\Property(property: "source", schema: new OAS\Schema(type: "string", example: "flight.scheduled")),
                new OAS\Property(property: "title", schema: new OAS\Schema(type: "string", example: "Upcoming flight")),
                new OAS\Property(property: "text", schema: new OAS\Schema(type: "string", example: "Flight {flight} departs at {formattedTime} local time.")),
                new OAS\Property(property: "priority", schema: new OAS\Schema(ref: "#/components/schemas/TaskPriority")),
                new OAS\Property(
                    property: "trigger",
                    schema: new OAS\Schema(type: "object", required: ["seconds"], properties: [
                        new OAS\Property(property: "seconds", schema: new OAS\Schema(type: "integer", example: 3600))
                    ])
                ),
                new OAS\Property(property: "notificationInterval", schema: new OAS\Schema(type: "integer", example: 259200)),
                new OAS\Property(property: "actionable", schema: new OAS\Schema(type: "boolean", example: true))
            ]
        )
    )]
    #[OAS\Schema(
        component: "AgentConfiguration",
        type: "object",
        description: "The Agent configuration",
        additionalProperties: true
    )]
    #[OAS\Schema(
        component: "AgenticAiPersonalContextConfiguration",
        type: "object",
        description: "Per-user personal context strings for the agentic AI.",
        additionalProperties: new OAS\Schema\AdditionalProperties(type: "string")
    )]
    #[OAS\Schema(
        component: "AgenticAiConfiguration",
        type: "object",
        description: "The agentic AI configuration",
        required: ["defaultSkills", "personalContext"],
        properties: [
            new OAS\Property(property: "defaultSkills", schema: new OAS\Schema(type: "array", items: new OAS\Schema\Items(type: "string", example: "trip.read"))),
            new OAS\Property(property: "personalContext", schema: new OAS\Schema(ref: "#/components/schemas/AgenticAiPersonalContextConfiguration"))
        ]
    )]
    #[OAS\Schema(
        component: "KnownAddressesConfiguration",
        type: "array",
        description: "The known addresses configuration",
        items: new OAS\Schema\Items(
            type: "object",
            required: ["name", "radius", "latitude", "longitude"],
            properties: [
                new OAS\Property(property: "name", schema: new OAS\Schema(type: "string", example: "Domov")),
                new OAS\Property(property: "radius", schema: new OAS\Schema(type: "number", format: "float", example: 0.5)),
                new OAS\Property(property: "latitude", schema: new OAS\Schema(type: "number", format: "float", example: 50.5511909)),
                new OAS\Property(property: "longitude", schema: new OAS\Schema(type: "number", format: "float", example: 13.7842376))
            ]
        )
    )]
    #[OAS\Schema(
        component: "LifestyleConfiguration",
        type: "object",
        description: "The lifestyle tracking configuration",
        properties: [
            new OAS\Property(property: "trackingEnabled", schema: new OAS\Schema(type: "boolean")),
            new OAS\Property(property: "height", schema: new OAS\Schema(type: "number", format: "float")),
            new OAS\Property(property: "birthYear", schema: new OAS\Schema(type: "integer")),
            new OAS\Property(property: "male", schema: new OAS\Schema(type: "boolean"))
        ]
    )]
    #[OAS\Schema(
        component: "AppConfiguration",
        type: "object",
        description: "A class representing the application configuration",
        additionalProperties: true,
        properties: [
            new OAS\Property(property: "lifestyle", schema: new OAS\Schema(ref: "#/components/schemas/LifestyleConfiguration")),
            new OAS\Property(property: "dynamicLabels", schema: new OAS\Schema(ref: "#/components/schemas/DynamicLabelsConfiguration")),
            new OAS\Property(property: "homeLocation", schema: new OAS\Schema(ref: "#/components/schemas/HomeLocationConfiguration")),
            new OAS\Property(property: "expensify", schema: new OAS\Schema(ref: "#/components/schemas/ExpensifyConfiguration")),
            new OAS\Property(property: "calendar", schema: new OAS\Schema(ref: "#/components/schemas/CalendarConfiguration")),
            new OAS\Property(property: "timeTracking", schema: new OAS\Schema(ref: "#/components/schemas/TimeTrackingConfiguration")),
            new OAS\Property(property: "ephemeralTasks", schema: new OAS\Schema(ref: "#/components/schemas/EphemeralTasksConfiguration")),
            new OAS\Property(property: "agent", schema: new OAS\Schema(ref: "#/components/schemas/AgentConfiguration")),
            new OAS\Property(property: "agenticAi", schema: new OAS\Schema(ref: "#/components/schemas/AgenticAiConfiguration")),
            new OAS\Property(property: "knownAddresses", schema: new OAS\Schema(ref: "#/components/schemas/KnownAddressesConfiguration"))
        ]
    )]
    class AppConfiguration {
        // Intentionally empty.
    }
?>
