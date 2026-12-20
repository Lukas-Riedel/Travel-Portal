<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Routing\NotFoundException;
    use Common\Service\Authentication\UserRole;
    use Core\Service\TimeTracking\TimeTrackingEventType;
    use Core\Service\TimeTracking\TimeTrackingService;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Tracker")]
    class TrackerResource extends AbstractResource {
        
        private readonly TimeTrackingService $timeTrackingService;

        public function __construct(TimeTrackingService $timeTrackingService) {
            $this->timeTrackingService = $timeTrackingService;
        }

        public static function register(App $app, TimeTrackingService $timeTrackingService) : void {
            $resource = new self($timeTrackingService);

            $app->group("/tracker", function($group) use($resource) {
                $group->post("", [$resource, "createTimeTrackingEvent"]);
                $group->get("", [$resource, "listTimeTrackingEvents"]);
                $group->delete("/{timeTrackingEventId}", [$resource, "removeTimeTrackingEvent"]);
            });
        }

        #[OAS\Operation\Post(
            path: "/tracker",
            summary: "Create a time tracking event",
            operationId: "createTimeTrackingEvent",
            tags: ["Tracker"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: [ "type", "hours", "description", "timestamp" ],
                    properties: [
                        new OAS\Property(
                            property: "type",
                            schema: new OAS\Schema(description: "The type of the time tracking event", ref: "#/components/schemas/TimeTrackingEventType")
                        ),
                        new OAS\Property(
                            property: "hours",
                            schema: new OAS\Schema(description: "The hours of the time tracking event", type: "number", format: "float", example: 1.6)
                        ),
                        new OAS\Property(
                            property: "description",
                            schema: new OAS\Schema(type: "string", description: "The description of the time tracking event", example: "Integrating Redis to Scanner Worker")
                        ),
                        new OAS\Property(
                            property: "timestamp",
                            schema: new OAS\Schema(type: "integer", description: "The time of the time tracking event in epoch seconds", example: 1753912800)
                        )
                    ]
                )
            ),
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. The time tracking event was created.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/TimeTrackingEvent")
                ),
                new OAS\Response(
                    response: 400,
                    description: "Bad Request. The request had invalid syntax or could not be fulfilled.",
                    content: new OAS\MediaType\Json(
                        ref: "#/components/schemas/RequestError",
                        examples: [
                            new OAS\Example(
                                example: "Bad Request",
                                ref: "#/components/examples/BadRequest"
                            )
                        ]
                    )
                ),
                new OAS\Response(
                    response: 401,
                    description: "Unauthorized. The request required user authentication.",
                    content: new OAS\MediaType\Json(
                        ref: "#/components/schemas/RequestError",
                        examples: [
                            new OAS\Example(
                                example: "Unauthorized",
                                ref: "#/components/examples/Unauthorized"
                            )
                        ]
                    )
                ),
                new OAS\Response(
                    response: 403,
                    description: "Forbidden. The user did not have access to the requested resource.",
                    content: new OAS\MediaType\Json(
                        ref: "#/components/schemas/RequestError",
                        examples: [
                            new OAS\Example(
                                example: "Forbidden",
                                ref: "#/components/examples/Forbidden"
                            )
                        ]
                    )
                )
            ]
        )]
        public function createTimeTrackingEvent(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TrackerEdit);

            $type = $this->requireJsonBodyField($request, "type");
            $hours = $this->requireJsonBodyField($request, "hours");
            $description = $this->requireJsonBodyField($request, "description");
            $timestamp = $this->requireJsonBodyField($request, "timestamp");
            
            $mappedType = TimeTrackingEventType::from($type);

            return $this->timeTrackingService->createTimeTrackingEvent($mappedType, $hours, $description, $timestamp);
        }

        #[OAS\Operation\Get(
            path: "/tracker",
            summary: "Retrieve a collection of time tracking events",
            operationId: "listTimeTrackingEvents",
            tags: ["Tracker"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "type",
                    in: "query",
                    description: "The type of the time tracking event",
                    schema: new OAS\Schema(ref: "#/components/schemas/TimeTrackingEventType")
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of time tracking events.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/TimeTrackingEvent")
                    )
                ),
                new OAS\Response(
                    response: 400,
                    description: "Bad Request. The request had invalid syntax or could not be fulfilled.",
                    content: new OAS\MediaType\Json(
                        ref: "#/components/schemas/RequestError",
                        examples: [
                            new OAS\Example(
                                example: "Bad Request",
                                ref: "#/components/examples/BadRequest"
                            )
                        ]
                    )
                ),
                new OAS\Response(
                    response: 401,
                    description: "Unauthorized. The request required user authentication.",
                    content: new OAS\MediaType\Json(
                        ref: "#/components/schemas/RequestError",
                        examples: [
                            new OAS\Example(
                                example: "Unauthorized",
                                ref: "#/components/examples/Unauthorized"
                            )
                        ]
                    )
                ),
                new OAS\Response(
                    response: 403,
                    description: "Forbidden. The user did not have access to the requested resource.",
                    content: new OAS\MediaType\Json(
                        ref: "#/components/schemas/RequestError",
                        examples: [
                            new OAS\Example(
                                example: "Forbidden",
                                ref: "#/components/examples/Forbidden"
                            )
                        ]
                    )
                )
            ]
        )]
        public function listTimeTrackingEvents(Request $request, Response $response, array $routeArguments) : mixed {    
            $this->requireRole($request, UserRole::TrackerRead);

            $type = $this->getQueryParameter($request, "type");
            $mappedType = $type !== null ? TimeTrackingEventType::from($type) : null;

            return $this->timeTrackingService->getTimeTrackingEvents($mappedType);
        }

        #[OAS\Operation\Delete(
            path: "/tracker/{timeTrackingEventId}",
            summary: "Remove a time tracking event with the specified identifier",
            operationId: "removeTimeTrackingEvent",
            tags: ["Tracker"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "timeTrackingEventId",
                    in: "path",
                    required: true,
                    description: "The identifier of the time tracking event",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a time tracking event with the specified identifier."
                ),
                new OAS\Response(
                    response: 400,
                    description: "Bad Request. The request had invalid syntax or could not be fulfilled.",
                    content: new OAS\MediaType\Json(
                        ref: "#/components/schemas/RequestError",
                        examples: [
                            new OAS\Example(
                                example: "Bad Request",
                                ref: "#/components/examples/BadRequest"
                            )
                        ]
                    )
                ),
                new OAS\Response(
                    response: 401,
                    description: "Unauthorized. The request required user authentication.",
                    content: new OAS\MediaType\Json(
                        ref: "#/components/schemas/RequestError",
                        examples: [
                            new OAS\Example(
                                example: "Unauthorized",
                                ref: "#/components/examples/Unauthorized"
                            )
                        ]
                    )
                ),
                new OAS\Response(
                    response: 403,
                    description: "Forbidden. The user did not have access to the requested resource.",
                    content: new OAS\MediaType\Json(
                        ref: "#/components/schemas/RequestError",
                        examples: [
                            new OAS\Example(
                                example: "Forbidden",
                                ref: "#/components/examples/Forbidden"
                            )
                        ]
                    )
                ),
                new OAS\Response(
                    response: 404,
                    description: "Not Found. The requested resource did not exist.",
                    content: new OAS\MediaType\Json(
                        ref: "#/components/schemas/RequestError",
                        examples: [
                            new OAS\Example(
                                example: "Not Found",
                                ref: "#/components/examples/NotFound"
                            )
                        ]
                    )
                )
            ]
        )]
        public function removeTimeTrackingEvent(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TrackerEdit);

            $timeTrackingEventId = $this->requirePathArgument($routeArguments, "timeTrackingEventId");
            
            $wasRemoved = $this->timeTrackingService->removeTimeTrackingEvent($timeTrackingEventId);
            if (!$wasRemoved) {
                throw new NotFoundException($timeTrackingEventId);
            }

            return null;
        }
    }
?>
