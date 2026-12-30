<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Routing\NotFoundException;
    use Common\Routing\NotUpdatedException;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Expense\Expense;
    use Core\Service\Expense\ExpenseCurrency;
    use Core\Service\Expense\ExpenseService;
    use Core\Service\Expense\ExpenseType;
    use Core\Service\Highlight\HighlightService;
    use Core\Service\Highlight\HighlightTier;
    use Core\Service\Note\NoteService;
    use Core\Service\Task\TaskPriority;
    use Core\Service\Task\TaskService;
    use Core\Service\Trip\Trip;
    use Core\Service\Trip\TripIncludedEntity;
    use Core\Service\Trip\TripService;
    use Core\Service\Trip\TripSortingStrategy;
    use Core\Service\Trip\TripType;
    use Monolog\Logger;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Trips")]
    class TripResource extends AbstractResource {

        private readonly TripService $tripService;
        private readonly ExpenseService $expenseService;
        private readonly NoteService $noteService;
        private readonly HighlightService $highlightService;
        private readonly TaskService $taskService;
        private readonly Logger $logger;

        public function __construct(TripService $tripService, ExpenseService $expenseService, NoteService $noteService, HighlightService $highlightService, TaskService $taskService, Logger $logger) {
            $this->tripService = $tripService;
            $this->expenseService = $expenseService;
            $this->noteService = $noteService;
            $this->highlightService = $highlightService;
            $this->taskService = $taskService;
            $this->logger = $logger;
        }

        public static function register(App $app, TripService $tripService, ExpenseService $expenseService, NoteService $noteService, HighlightService $highlightService, TaskService $taskService, Logger $logger) : void {
            $resource = new self($tripService, $expenseService, $noteService, $highlightService, $taskService, $logger);

            $app->group("/trips", function($group) use($resource) {
                $group->get("", [$resource, "listTrips"]);
                $group->get("/{tripId}", [$resource, "getTrip"]);
                $group->put("/{tripId}", [$resource, "replaceTrip"]);
                $group->patch("/{tripId}", [$resource, "updateTrip"]);
                $group->delete("/{tripId}", [$resource, "removeTrip"]);
                $group->post("/{tripId}/expenses", [$resource, "createTripExpense"]);
                $group->patch("/{tripId}/expenses/{expenseId}", [$resource, "updateTripExpense"]);
                $group->delete("/{tripId}/expenses/{expenseId}", [$resource, "removeTripExpense"]);
                $group->post("/{tripId}/expenses/{expenseId}/debtors", [$resource, "createTripExpenseDebtor"]);
                $group->delete("/{tripId}/expenses/{expenseId}/debtors/{userId}", [$resource, "removeTripExpenseDebtor"]);
                $group->post("/{tripId}/notes", [$resource, "createTripNote"]);
                $group->patch("/{tripId}/notes/{noteId}", [$resource, "updateTripNote"]);
                $group->delete("/{tripId}/notes/{noteId}", [$resource, "removeTripNote"]);
                $group->post("/{tripId}/tasks", [$resource, "createTripTask"]);
                $group->patch("/{tripId}/tasks/{taskId}", [$resource, "updateTripTask"]);
                $group->delete("/{tripId}/tasks/{taskId}", [$resource, "removeTripTask"]);
                $group->post("/{tripId}/highlights", [$resource, "createTripHighlight"]);
                $group->post("/{tripId}/highlights/refresh", [$resource, "refreshTripHighlights"]);
                $group->delete("/{tripId}/highlights/{highlightId}", [$resource, "removeTripHighlight"]);
            });
        }
        
        #[OAS\Operation\Get(
            path: "/trips",
            summary: "Retrieve a collection of trips",
            operationId: "listTrips",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "year",
                    in: "query",
                    description: "The year of the trips",
                    schema: new OAS\Schema(type: "integer"),
                    example: 2025
                ),
                new OAS\Parameter(
                    name: "type",
                    in: "query",
                    description: "The type of the trip",
                    schema: new OAS\Schema(ref: "#/components/schemas/TripType")
                ),
                new OAS\Parameter(
                    name: "include",
                    in: "query",
                    description: "The comma-separated list of included entities",
                    schema: new OAS\Schema(type: "string"),
                    example: "highlights,statistics"
                ),
                new OAS\Parameter(
                    name: "sort",
                    in: "query",
                    description: "The sorting strategy of the trips",
                    schema: new OAS\Schema(ref: "#/components/schemas/TripSortingStrategy"),
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of trips.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/Trip")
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
        public function listTrips(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripRead);

            $year = $this->getQueryParameter($request, "year");
            $type = $this->getQueryParameter($request, "type") ?? TripType::Regular->value;
            $include = $this->getQueryParameter($request, "include") ?? "";
            $sort = $this->getQueryParameter($request, "sort") ?? TripSortingStrategy::OldestAscending->value;
            
            $requestedIncludes = array_map(fn($entity) => TripIncludedEntity::from($entity), array_filter(explode(",", $include)));
            $allowedIncludes = array_filter($requestedIncludes, function($entity) use(&$request) {
                $requiredRole = match ($entity) {
                    TripIncludedEntity::Expenses => UserRole::TripExpenseRead,
                    TripIncludedEntity::Fitness => UserRole::TripFitnessRead,
                    TripIncludedEntity::Flights => UserRole::TripFlightRead,
                    TripIncludedEntity::WatchedFlights => UserRole::TripFlightRead,
                    TripIncludedEntity::Highlights => UserRole::TripHighlightRead,
                    TripIncludedEntity::Notes => UserRole::TripNoteRead,
                    TripIncludedEntity::Tasks => UserRole::TripTaskRead,
                    TripIncludedEntity::Statistics => UserRole::TripStatisticsRead,
                    TripIncludedEntity::Stays => UserRole::TripStayRead,
                    TripIncludedEntity::CarRentals => UserRole::TripCarRentalRead,
                    TripIncludedEntity::PublicHolidays => UserRole::TripPublicHolidayRead,
                    default => null
                };

                return $requiredRole === null || $this->hasRole($request, $requiredRole);
            });

            // TODO: Do not use the backing value, refactor the service code first.
            $mappedInclude = array_map(fn($include) => $include->value, $allowedIncludes);
            $mappedSort = TripSortingStrategy::from($sort);
            $mappedType = TripType::from($type);
            
            $trips = match ($mappedType) {
                TripType::Regular => $this->tripService->getRegularTrips($year, null, null, $mappedInclude, $mappedSort),
                TripType::Candidate => $this->tripService->getCandidateTrips($mappedInclude)
            };
            return array_map(fn($trip) => $this->filterTripPermissions($trip, $request), $trips);
        }

        #[OAS\Operation\Get(
            path: "/trips/{tripId}",
            summary: "Retrieve a trip with the specified identifier",
            operationId: "getTrip",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a trip with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Trip")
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
        public function getTrip(Request $request, Response $response, array $routeArguments) : mixed {    
            $this->requireRole($request, UserRole::TripRead);

            $tripId = $this->requirePathArgument($routeArguments, "tripId");

            return $this->filterTripPermissions($this->doGetTrip($tripId), $request);
        }

        #[OAS\Operation\Put(
            path: "/trips/{tripId}",
            summary: "Replace a trip with the specified identifier",
            operationId: "replaceTrip",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["id"],
                    properties: [
                        new OAS\Property(
                            property: "id",
                            schema: new OAS\Schema(description: "The identifier of the trip to load", type: "string", example: "47f43337-e0b8-4f3e-a52f-11e6fdf13b02")
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Replaced a trip with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Trip")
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
        public function replaceTrip(Request $request, Response $response, array $routeArguments) : mixed {    
            $this->requireRole($request, UserRole::TripEdit);

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $candidateTripId = $this->requireJsonBodyField($request, "id");

            $trip = $this->tripService->loadTrip($candidateTripId, $tripId);
            if ($trip === null) {
                throw new NotUpdatedException($tripId);
            }

            return $this->filterTripPermissions($trip, $request);
        }

        #[OAS\Operation\Patch(
            path: "/trips/{tripId}",
            summary: "Update a trip with the specified identifier",
            operationId: "updateTrip",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    properties: [
                        new OAS\Property(
                            property: "name",
                            schema: new OAS\Schema(description: "The name of the trip", type: "string", example: "One Thousand Scents of Sri Lanka")
                        ),
                        new OAS\Property(
                            property: "start",
                            schema: new OAS\Schema(description: "The start time of the trip in epoch seconds", type: "integer", format: "int64", example: 1688563200)
                        ),
                        new OAS\Property(
                            property: "mainHighlight",
                            schema: new OAS\Schema(description: "The main highlight of the trip", type: "object", required: ["id"], properties: [
                                new OAS\Property(
                                    property: "id",
                                    schema: new OAS\Schema(description: "The identifier of the main highlight of the trip", type: "string", example: "f93c6a37-9151-4747-af7f-30eac920216e")
                                )
                            ])
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Updated a trip with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Trip")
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
        public function updateTrip(Request $request, Response $response, array $routeArguments) : mixed {     
            $this->requireRole($request, UserRole::TripEdit);
            $this->requireDefaultLanguageForFields($request, array("name"));

            $wasUpdated = false;

            $tripId = $this->requirePathArgument($routeArguments, "tripId");

            $newName = $this->getJsonBodyField($request, "name");
            if ($newName !== null) {
                $wasUpdated |= $this->tripService->updateTripName($tripId, $newName);
            }

            $newStart = $this->getJsonBodyField($request, "start");
            if ($newStart !== null) {
                $wasUpdated |= $this->tripService->moveTrip($tripId, $newStart) !== null;
            }
            
            $newMainHighlight = $this->getJsonBodyField($request, "mainHighlight");
            if ($newMainHighlight !== null && isset($newMainHighlight["id"])) {
                $wasUpdated |= $this->tripService->updateTripMainHighlight($tripId, $newMainHighlight["id"]);
            }        
            
            if (!$wasUpdated) {
                $this->logger->warning("The trip with the identifier '{$tripId}' was not updated.");
            }

            return $this->filterTripPermissions($this->doGetTrip($tripId), $request);
        }

        #[OAS\Operation\Delete(
            path: "/trips/{tripId}",
            summary: "Remove a trip with the specified identifier",
            operationId: "removeTrip",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a trip with the specified identifier."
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
        public function removeTrip(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripEdit);

            $tripId = $this->requirePathArgument($routeArguments, "tripId");

            $trip = $this->doGetTrip($tripId);
            if ($trip->getYear() == null) {
                $wasRemoved = $this->tripService->removeCandidateTrip($tripId);
                
                if (!$wasRemoved) {
                    throw new NotFoundException($tripId);
                }
            }
            else {
                $archivedTrip = $this->tripService->archiveTrip($tripId);
                
                if ($archivedTrip === null) {
                    throw new NotFoundException($tripId);
                }
            }

            return null;
        }        

        #[OAS\Operation\Post(
            path: "/trips/{tripId}/expenses",
            summary: "Create an expense for a trip with the specified identifier",
            operationId: "createTripExpense",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["description", "value", "currency", "type", "subscription"],
                    properties: [
                        new OAS\Property(
                            property: "description",
                            schema: new OAS\Schema(type: "string", description: "The description of the expense", example: "Hierapolis Archeological Site")
                        ),
                        new OAS\Property(
                            property: "value",
                            schema: new OAS\Schema(description: "The value of the expense in the specified currency", type: "number", format: "float", example: 30)
                        ),
                        new OAS\Property(
                            property: "currency",
                            schema: new OAS\Schema(type: "string", description: "The currency of the expense", example: "EUR")
                        ),
                        new OAS\Property(
                            property: "type",
                            schema: new OAS\Schema(description: "The type of the expense", ref: "#/components/schemas/ExpenseType")
                        ),
                        new OAS\Property(
                            property: "subscription",
                            schema: new OAS\Schema(description: "The subscription of the expense", type: "object", required: ["id"], properties: [
                                new OAS\Property(
                                    property: "id",
                                    schema: new OAS\Schema(description: "The identifier of the subscription of the expense", type: "string", example: "f93c6a37-9151-4747-af7f-30eac920216e")
                                )
                            ])
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Created an expense for a trip with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Expense")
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
        public function createTripExpense(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripExpenseEdit);

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $description = $this->requireJsonBodyField($request, "description");
            $value = $this->requireJsonBodyField($request, "value");
            $currency = $this->requireJsonBodyField($request, "currency");
            $type = $this->requireJsonBodyField($request, "type");
            $subscription = $this->getJsonBodyField($request, "subscription");

            $subscriptionId = null;
            if (is_array($subscription) && isset($subscription["id"])) {
                $subscriptionId = $subscription["id"];
            }

            $mappedType = ExpenseType::from($type);
            $mappedCurrency = ExpenseCurrency::from($currency);

            return $this->expenseService->createExpense($tripId, $value, $mappedCurrency, $mappedType, $description, $subscriptionId);
        }       

        #[OAS\Operation\Patch(
            path: "/trips/{tripId}/expenses/{expenseId}",
            summary: "Update an expense for a trip with the specified identifier",
            operationId: "updateTripExpense",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    properties: [
                        new OAS\Property(
                            property: "description",
                            schema: new OAS\Schema(type: "string", description: "The description of the expense", example: "Hierapolis Archeological Site")
                        ),
                        new OAS\Property(
                            property: "value",
                            schema: new OAS\Schema(description: "The value of the expense in the specified currency", type: "number", format: "float", example: 30)
                        ),
                        new OAS\Property(
                            property: "currency",
                            schema: new OAS\Schema(type: "string", description: "The currency of the expense", example: "EUR")
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "expenseId",
                    in: "path",
                    required: true,
                    description: "The identifier of the expense",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Updated an expense for a trip with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Expense")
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
        public function updateTripExpense(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripExpenseEdit);

            $wasUpdated = false;

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $expenseId = $this->requirePathArgument($routeArguments, "expenseId");
            
            $newDescription = $this->getJsonBodyField($request, "description");
            if ($newDescription !== null) {
                $wasUpdated |= $this->expenseService->updateExpenseDescription($expenseId, $newDescription, $tripId); 
            }
            
            $newValue = $this->getJsonBodyField($request, "value");
            if ($newValue !== null) {
                $wasUpdated |= $this->expenseService->updateExpenseValue($expenseId, $newValue, $tripId);
            }
            
            $newCurrency = $this->getJsonBodyField($request, "currency");
            if ($newCurrency !== null) {
                $mappedNewCurrency = ExpenseCurrency::from($newCurrency);
                $wasUpdated |= $this->expenseService->updateExpenseCurrency($expenseId, $mappedNewCurrency, $tripId);
            }

            if (!$wasUpdated) {
                $this->logger->warning("The expense with the identifier '{$expenseId}' was not updated.");
            }

            $expense = $this->expenseService->getExpense($expenseId);
            if ($expense === null) {
                throw new NotFoundException($expenseId);
            }

            return $this->filterExpenseDebtors($expense, $request);
        }

        #[OAS\Operation\Delete(
            path: "/trips/{tripId}/expenses/{expenseId}",
            summary: "Remove an expense for a trip with the specified identifier",
            operationId: "removeTripExpense",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "expenseId",
                    in: "path",
                    required: true,
                    description: "The identifier of the expense",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed an expense for a trip with the specified identifier."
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
        public function removeTripExpense(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripExpenseEdit);

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $expenseId = $this->requirePathArgument($routeArguments, "expenseId");

            $wasRemoved = $this->expenseService->removeExpense($expenseId, $tripId);
            if (!$wasRemoved) {
                throw new NotFoundException($expenseId);                
            }

            return null;
        }

        #[OAS\Operation\Post(
            path: "/trips/{tripId}/expenses/{expenseId}/debtors",
            summary: "Add a debtor to an expense for a trip with the specified identifier",
            operationId: "createTripExpenseDebtor",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["userId"],
                    properties: [
                        new OAS\Property(
                            property: "userId",
                            schema: new OAS\Schema(type: "string", description: "The identifier of the user who owes the value of the expense", example: "c799fd70-cbc1-4624-992f-a3c740706f8a")
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "expenseId",
                    in: "path",
                    required: true,
                    description: "The identifier of the expense",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Added a debtor to the expense with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Expense")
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
        public function createTripExpenseDebtor(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripExpenseDebtEdit);

            $expenseId = $this->requirePathArgument($routeArguments, "expenseId");
            $userId = $this->requireJsonBodyField($request, "userId");

            $expense = $this->expenseService->addExpenseDebtor($expenseId, $userId);
            if ($expense === null) {
                throw new NotFoundException($expenseId);
            }

            return $this->filterExpenseDebtors($expense, $request);
        }

        #[OAS\Operation\Delete(
            path: "/trips/{tripId}/expenses/{expenseId}/debtors/{userId}",
            summary: "Remove a debtor from an expense for a trip with the specified identifier",
            operationId: "removeTripExpenseDebtor",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "expenseId",
                    in: "path",
                    required: true,
                    description: "The identifier of the expense",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                ),
                new OAS\Parameter(
                    name: "userId",
                    in: "path",
                    required: true,
                    description: "The identifier of the debtor",
                    schema: new OAS\Schema(type: "string"),
                    example: "c799fd70-cbc1-4624-992f-a3c740706f8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed the debtor from the expense with the specified identifier."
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
        public function removeTripExpenseDebtor(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripExpenseDebtEdit);

            $expenseId = $this->requirePathArgument($routeArguments, "expenseId");
            $userId = $this->requirePathArgument($routeArguments, "userId");

            $wasRemoved = $this->expenseService->removeExpenseDebtor($expenseId, $userId);
            if (!$wasRemoved) {
                throw new NotFoundException($userId);
            }

            return null;
        }

        #[OAS\Operation\Post(
            path: "/trips/{tripId}/notes",
            summary: "Create a note for a trip with the specified identifier",
            operationId: "createTripNote",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["content"],
                    properties: [
                        new OAS\Property(
                            property: "content",
                            schema: new OAS\Schema(description: "The MD content of the note", type: "string", example: "**Lorem ipsum** dolor sit amet, consectetur adipiscing elit. Morbi fringilla sem sed nulla luctus iaculis. Cras rutrum turpis massa. Suspendisse.")
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Created a note for a trip with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Note")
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
        public function createTripNote(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripNoteEdit);

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $content = $this->requireJsonBodyField($request, "content");

            return $this->noteService->createTripNote($tripId, $content);
        }

        #[OAS\Operation\Patch(
            path: "/trips/{tripId}/notes/{noteId}",
            summary: "Update a note for a trip with the specified identifier",
            operationId: "updateTripNote",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    properties: [
                        new OAS\Property(
                            property: "content",
                            schema: new OAS\Schema(description: "The MD content of the note", type: "string", example: "**Lorem ipsum** dolor sit amet, consectetur adipiscing elit. Morbi fringilla sem sed nulla luctus iaculis. Cras rutrum turpis massa. Suspendisse.")
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "noteId",
                    in: "path",
                    required: true,
                    description: "The identifier of the note",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Updated a note for a trip with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Note")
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
        public function updateTripNote(Request $request, Response $response, array $routeArguments) : mixed {           
            $this->requireRole($request, UserRole::TripNoteEdit);

            $wasUpdated = false;

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $noteId = $this->requirePathArgument($routeArguments, "noteId");

            $newContent = $this->getJsonBodyField($request, "content");
            if ($newContent !== null) {
                $wasUpdated |= $this->noteService->updateNoteContent($noteId, $newContent);
            }     
            
            if (!$wasUpdated) {
                $this->logger->warning("The note with the identifier '{$noteId}' was not updated.");
            }

            return $this->noteService->getTripNote($tripId, $noteId);
        }

        #[OAS\Operation\Delete(
            path: "/trips/{tripId}/notes/{noteId}",
            summary: "Remove a note for a trip with the specified identifier",
            operationId: "removeTripNote",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "noteId",
                    in: "path",
                    required: true,
                    description: "The identifier of the note",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a note for a trip with the specified identifier."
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
        public function removeTripNote(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripNoteEdit);

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $noteId = $this->requirePathArgument($routeArguments, "noteId");

            $wasRemoved = $this->noteService->removeTripNote($tripId, $noteId);
            if (!$wasRemoved) {
                throw new NotFoundException($noteId);                
            }

            return null;
        }

        #[OAS\Operation\Post(
            path: "/trips/{tripId}/highlights",
            summary: "Create a highlight for a trip with the specified identifier",
            operationId: "createTripHighlight",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["photo"],
                    properties: [
                        new OAS\Property(
                            property: "photo",
                            schema: new OAS\Schema(description: "The photo representing the highlight", type: "object", required: ["id"], properties: [
                                new OAS\Property(
                                    property: "id",
                                    schema: new OAS\Schema(description: "The identifier of the photo representing the highlight", type: "string", example: "f93c6a37-9151-4747-af7f-30eac920216e")
                                )
                            ])
                        ),
                        new OAS\Property(
                            property: "tier",
                            schema: new OAS\Schema(description: "The highlight quality tier. Required when no highlight exists for the photo yet, ignored otherwise.", ref: "#/components/schemas/HighlightTier")
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Created a highlight for a trip with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Highlight")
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
        public function createTripHighlight(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripHighlightEdit);

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $photo = $this->requireJsonBodyField($request, "photo");
            if (!is_array($photo) || !isset($photo["id"])) {
                throw new \InvalidArgumentException("The required request body field 'photo.id' is missing.");
            }

            $tier = $this->getJsonBodyField($request, "tier");
            $mappedTier = $tier !== null ? HighlightTier::from($tier) : null;

            if ($mappedTier === null && empty($this->highlightService->getHighlightsByPhotoIds(array($photo["id"])))) {
                throw new \InvalidArgumentException("The tier is required when no highlight exists for the photo yet.");
            }

            return $this->highlightService->createTripHighlight($tripId, $photo["id"], $mappedTier);
        }
        
        #[OAS\Operation\Post(
            path: "/trips/{tripId}/highlights/refresh",
            summary: "Refresh highlights for a trip with the specified identifier",
            operationId: "refreshTripHighlights",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "count",
                    in: "query",
                    required: true,
                    description: "The count of highlights to select",
                    schema: new OAS\Schema(type: "integer"),
                    example: 15,
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Refreshed highlights for a trip with the specified identifier.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/Highlight")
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
        public function refreshTripHighlights(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripHighlightEdit);

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $count = $this->requireQueryParameter($request, "count");

            $this->tripService->refreshTripHighlights($tripId, $count, false);
            
            return $this->doGetTrip($tripId)?->getHighlights();
        }

        #[OAS\Operation\Delete(
            path: "/trips/{tripId}/highlights/{highlightId}",
            summary: "Remove a highlight for a trip with the specified identifier",
            operationId: "removeTripHighlight",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "highlightId",
                    in: "path",
                    required: true,
                    description: "The identifier of the highlight",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a highlight for a trip with the specified identifier."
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
        public function removeTripHighlight(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripHighlightEdit);

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $highlightId = $this->requirePathArgument($routeArguments, "highlightId");

            $wasRemoved = $this->highlightService->removeTripHighlight($tripId, $highlightId);
            if (!$wasRemoved) {
                throw new NotFoundException($highlightId);                
            }

            return null;
        }

        
        #[OAS\Operation\Post(
            path: "/trips/{tripId}/tasks",
            summary: "Create a task for a trip with the specified identifier",
            operationId: "createTripTask",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["title", "priority", "deadline"],
                    properties: [
                        new OAS\Property(
                            property: "title",
                            schema: new OAS\Schema(description: "The title of the task", type: "string", example: "Daily briefing")
                        ),
                        new OAS\Property(
                            property: "description",
                            schema: new OAS\Schema(description: "The description of the task", type: "string", example: "Complete the project documentation")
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
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Created a task for a trip with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Task")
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
        public function createTripTask(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripTaskEdit);

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $title = $this->requireJsonBodyField($request, "title");
            $description = $this->getJsonBodyField($request, "description");
            $priority = $this->requireJsonBodyField($request, "priority");
            $deadline = $this->requireJsonBodyField($request, "deadline");
            $notificationInterval = $this->getJsonBodyField($request, "notificationInterval");
            $mappedPriority = TaskPriority::from($priority);

            return $this->taskService->createTask($title, $description, $mappedPriority, intval($deadline), $notificationInterval !== null ? intval($notificationInterval) : null, $tripId);
        }

        #[OAS\Operation\Patch(
            path: "/trips/{tripId}/tasks/{taskId}",
            summary: "Update a task for a trip with the specified identifier",
            operationId: "updateTripTask",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    properties: [
                        new OAS\Property(
                            property: "title",
                            schema: new OAS\Schema(description: "The title of the task", type: "string", example: "Upcoming flight")
                        ),
                        new OAS\Property(
                            property: "description",
                            schema: new OAS\Schema(description: "The description of the task", type: "string", example: "Complete the project documentation")
                        ),
                        new OAS\Property(
                            property: "priority",
                            schema: new OAS\Schema(description: "The priority of the task", ref: "#/components/schemas/TaskPriority")
                        ),
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "taskId",
                    in: "path",
                    required: true,
                    description: "The identifier of the task",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Updated a task for a trip with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Task")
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
        public function updateTripTask(Request $request, Response $response, array $routeArguments) : mixed {           
            $this->requireRole($request, UserRole::TripTaskEdit);

            $wasUpdated = false;

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $taskId = $this->requirePathArgument($routeArguments, "taskId");

            $newTitle = $this->getJsonBodyField($request, "title");
            if ($newTitle !== null) {
                $wasUpdated |= $this->taskService->updateTaskTitle($taskId, $newTitle);
            }
            
            $newDescription = $this->getJsonBodyField($request, "description");
            if ($newDescription !== null) {
                $wasUpdated |= $this->taskService->updateTaskDescription($taskId, $newDescription === "" ? null : $newDescription);
            }

            $newPriority = $this->getJsonBodyField($request, "priority");
            if ($newPriority !== null) {
                $wasUpdated |= $this->taskService->updateTaskPriority($taskId, TaskPriority::from($newPriority));
            }
            
            if (!$wasUpdated) {
                $this->logger->warning("The task with the identifier '{$taskId}' was not updated.");
            }

            return $this->taskService->getTask($taskId, $tripId);
        }

        #[OAS\Operation\Delete(
            path: "/trips/{tripId}/tasks/{taskId}",
            summary: "Remove a task for a trip with the specified identifier",
            operationId: "removeTripTask",
            tags: ["Trips"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "tripId",
                    in: "path",
                    required: true,
                    description: "The identifier of the trip",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "taskId",
                    in: "path",
                    required: true,
                    description: "The identifier of the task",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a task for a trip with the specified identifier."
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
        public function removeTripTask(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::TripTaskEdit);

            $tripId = $this->requirePathArgument($routeArguments, "tripId");
            $taskId = $this->requirePathArgument($routeArguments, "taskId");

            $wasRemoved = $this->taskService->removeTask($taskId, $tripId);
            if (!$wasRemoved) {
                throw new NotFoundException($taskId);                
            }

            return null;
        }

        private function doGetTrip(string $tripId) : Trip {
            $trip = $this->tripService->getRegularTrip($tripId);
            if ($trip !== null) {
                return $trip;
            }
            
            $trip = $this->tripService->getCandidateTrip($tripId);
            if ($trip !== null) {
                return $trip;
            }

            throw new NotFoundException($tripId);
        }
        

        private function filterExpenseDebtors(Expense $expense, Request $request) : Expense {
            if ($this->hasRole($request, UserRole::TripExpenseDebtEdit)) {
                return $expense;
            }

            if ($this->hasRole($request, UserRole::TripExpenseDebtRead)) {
                $userId = $this->getUserInfo($request)->getUserId();
                $expense->setDebtors(array_values(array_filter($expense->getDebtors(), fn($debtor) => $debtor->getId() === $userId)));
            }
            else {
                $expense->setDebtors(array());
            }

            return $expense;
        }

        private function filterTripPermissions(Trip $trip, Request $request) : Trip {
            if (!$this->hasRole($request, UserRole::TripExpenseRead)) {
                $trip->resetExpenses();
            }
            else {
                foreach ($trip->getExpenses() as $expense) {
                    $this->filterExpenseDebtors($expense, $request);
                }
            }
            if (!$this->hasRole($request, UserRole::TripFlightRead)) {
                $trip->resetFlights();
                $trip->resetWatchedFlights();
            }
            if (!$this->hasRole($request, UserRole::TripStayRead)) {
                $trip->resetStays();
            }
            if (!$this->hasRole($request, UserRole::TripCarRentalRead)) {
                $trip->resetCarRentals();
            }
            if (!$this->hasRole($request, UserRole::TripHighlightRead)) {
                $trip->resetHighlights();
            }
            if (!$this->hasRole($request, UserRole::TripNoteRead)) {
                $trip->resetNotes();
            }
            if (!$this->hasRole($request, UserRole::TripFitnessRead)) {
                $trip->resetFitness();
            }
            if (!$this->hasRole($request, UserRole::TripStatisticsRead)) {
                $trip->resetStatistics();
            }
            else {
                $trip->setStatistics(array_values(array_filter($trip->getStatistics(), fn($statistics) => $this->hasRole($request, $statistics->getName()->getRequiredRole()))));
            }
            if (!$this->hasRole($request, UserRole::TripPublicHolidayRead)) {
                $trip->resetPublicHolidays();
            }
            return $trip;
        }
    }
?>
