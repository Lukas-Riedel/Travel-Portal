<?php
    namespace Core\Client\Calendar;
    
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "CalendarEvent",
        type: "object",
        description: "A class representing a calendar event",
        required: ["id", "summary", "start", "end", "rawStart", "rawEnd", "attributes", "allDay"],
        properties: [
            new OAS\Property(
                property: "id",
                schema: new OAS\Schema(description: "The identifier of the calendar event", type: "string", example: "b3ec8d68-3c83-4673-922c-962b420f0cfc")
            ),
            new OAS\Property(
                property: "summary",
                schema: new OAS\Schema(description: "The summary of the calendar event", type: "string", example: "Doctor Appointment")
            ),
            new OAS\Property(
                property: "location",
                schema: new OAS\Schema(description: "The location of the calendar event", type: "string", example: "Umm Suqeim 3, Dubai, United Arab Emirates")
            ),
            new OAS\Property(
                property: "start",
                schema: new OAS\Schema(description: "The start time of the calendar event in epoch seconds", type: "integer", format: "int64", example: 1688563200)
            ),
            new OAS\Property(
                property: "end",
                schema: new OAS\Schema(description: "The end time of the calendar event in epoch seconds", type: "integer", format: "int64", example: 1689786000)
            ),
            new OAS\Property(
                property: "rawStart",
                schema: new OAS\Schema(description: "The raw start time of the calendar event in epoch seconds", type: "string", example: "2025-12-01T07:00:00+01:00")
            ),
            new OAS\Property(
                property: "rawEnd",
                schema: new OAS\Schema(description: "The raw end time of the calendar event in epoch seconds", type: "string", example: "2025-12-09T20:00:00+01:00")
            ),
            new OAS\Property(
                property: "startTimezone",
                schema: new OAS\Schema(description: "The start timezone of the calendar event", type: "string", example: "Asia/Dubai")
            ),
            new OAS\Property(
                property: "endTimezone",
                schema: new OAS\Schema(description: "The end timezone of the calendar event", type: "string", example: "Asia/Bangkok")
            ),
            new OAS\Property(
                property: "attributes",
                schema: new OAS\Schema(description: "The attributes of the calendar event", type: "array", items: new OAS\Schema\Items(type: "string"))
            ),
            new OAS\Property(
                property: "allDay",
                schema: new OAS\Schema(description: "Whether the calendar event is an all-day event or not", type: "boolean", example: true)
            )
        ]
    )]
    class CalendarEvent implements \JsonSerializable {     
           
        private readonly string $id;
        private readonly string $summary;
        private readonly ?string $location;
        private readonly int $start;
        private readonly int $end;
        private readonly string $rawStart;        
        private readonly string $rawEnd;
        private readonly ?string $startTimezone;
        private readonly ?string $endTimezone;        
        private readonly array $attributes;
        private readonly bool $allDay;

        public function __construct(string $id, string $summary, ?string $location, int $start,
            int $end, string $rawStart, string $rawEnd, ?string $startTimezone, ?string $endTimezone, array $attributes, bool $allDay) {
            $this->id = $id;
            $this->summary = $summary;
            $this->location = $location;
            $this->start = $start;
            $this->end = $end;
            $this->rawStart = $rawStart;
            $this->rawEnd = $rawEnd;
            $this->startTimezone = $startTimezone;
            $this->endTimezone = $endTimezone;
            $this->attributes = $attributes;
            $this->allDay = $allDay;
        }

        public function getId() : string {
            return $this->id;
        }

        public function getSummary() : string {
            return $this->summary;
        }

        public function getLocation() : ?string {
            return $this->location;
        }

        public function getStart() : int {
            return $this->start;
        }

        public function getEnd() : int {
            return $this->end;
        }

        public function getRawStart() : string {
            return $this->rawStart;
        }

        public function getRawEnd() : string {
            return $this->rawEnd;
        }

        public function getStartTimezone() : ?string {
            return $this->startTimezone;
        }

        public function getEndTimezone() : ?string {
            return $this->endTimezone;
        }

        public function hasNormalizedStart() : bool {
            return $this->start === strtotime($this->rawStart);
        }

        public function hasNormalizedEnd() : bool {
            return $this->end === strtotime($this->rawEnd);
        }

        public function hasSameEffectiveStartTimezone(string $otherTimezone) : bool {
            $tzExpected = new \DateTimeZone($otherTimezone);
            $tzActual = new \DateTimeZone($this->startTimezone);
            $dtStart = new \DateTimeImmutable("@" . $this->start); 
            return $tzActual->getOffset($dtStart) === $tzExpected->getOffset($dtStart);
        }

        public function hasSameEffectiveEndTimezone(string $otherTimezone) : bool {
            $tzExpected = new \DateTimeZone($otherTimezone);
            $tzActual = new \DateTimeZone($this->endTimezone);
            $dtEnd = new \DateTimeImmutable("@" . $this->end); 
            return $tzActual->getOffset($dtEnd) === $tzExpected->getOffset($dtEnd);
        }

        public function shouldBeNormalized(string $expectedStartTimezone, string $expectedEndTimezone) : bool {
            return !$this->isAllDay() && (!$this->hasNormalizedStart() || !$this->hasNormalizedEnd()
                || !$this->hasSameEffectiveStartTimezone($expectedStartTimezone)
                || !$this->hasSameEffectiveEndTimezone($expectedEndTimezone));
        }

        public function getAttributes() : array {
            return $this->attributes;
        }

        public function isAllDay() : bool {
            return $this->allDay;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
