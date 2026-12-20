<?php
    namespace Core\Service\Task;
    
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Task",
        type: "object",
        description: "A class representing a task",
        required: ["title", "priority", "deadline", "actionable"],
        properties: [
            new OAS\Property(
                property: "id",
                schema: new OAS\Schema(description: "The identifier of the task", type: "string", example: "26135e57-fe89-4a38-82d4-5e0ad0485e28")
            ),
            new OAS\Property(
                property: "title",
                schema: new OAS\Schema(description: "The title of the task", type: "string", example: "Upcoming flight")
            ),
            new OAS\Property(
                property: "description",
                schema: new OAS\Schema(description: "The optional description of the task", type: "string", example: "Complete the project documentation")
            ),
            new OAS\Property(
                property: "priority",
                schema: new OAS\Schema(description: "The priority of the task", ref: "#/components/schemas/TaskPriority")
            ),
            new OAS\Property(
                property: "deadline",
                schema: new OAS\Schema(description: "The deadline for the task in epoch seconds", type: "integer", format: "int64", example: 1689786000)
            ),
            new OAS\Property(
                property: "notificationInterval",
                schema: new OAS\Schema(description: "The interval to repeat deadline notifications in seconds", type: "integer", format: "int64", example: 86400)
            ),
            new OAS\Property(
                property: "url",
                schema: new OAS\Schema(description: "An external URL associated with the task", type: "string", example: "https://www.flightradar24.com/data/flights/EK139")
            ),
            new OAS\Property(
                property: "actionable",
                schema: new OAS\Schema(description: "Whether the task can be acted upon", type: "boolean", example: true)
            ),
        ]
    )]
    class Task implements \JsonSerializable {
           
        private ?string $id;
        private readonly string $title;
        private readonly ?string $description;
        private readonly TaskPriority $priority;
        private readonly int $deadline;
        private readonly ?int $notificationInterval;
        private readonly ?string $url;
        private readonly bool $actionable;

        public function __construct(?string $id, string $title, ?string $description, TaskPriority $priority, int $deadline, ?int $notificationInterval, ?string $url, bool $actionable) {
            $this->id = $id;
            $this->title = $title;
            $this->description = $description;
            $this->priority = $priority;
            $this->deadline = $deadline;
            $this->notificationInterval = $notificationInterval;
            $this->url = $url;
            $this->actionable = $actionable;
        }

        public function getId() : ?string {
            return $this->id;
        }

        public function setId(string $id) : void {
            $this->id = $id;
        }

        public function getTitle() : string {
            return $this->title;
        }

        public function getDescription() : ?string {
            return $this->description;
        }

        public function getPriority() : TaskPriority {
            return $this->priority;
        }

        public function getDeadline() : int {
            return $this->deadline;
        }

        public function getNotificationInterval() : ?int {
            return $this->notificationInterval;
        }

        public function getUrl() : ?string {
            return $this->url;
        }

        public function isActionable() : bool {
            return $this->actionable;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
