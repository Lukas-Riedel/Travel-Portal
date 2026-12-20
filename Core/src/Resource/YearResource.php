<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Routing\NotFoundException;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Highlight\HighlightService;
    use Core\Service\Highlight\HighlightTier;
    use Core\Service\Year\Year;
    use Core\Service\Year\YearIncludedEntity;
    use Core\Service\Year\YearService;
    use Monolog\Logger;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Years")]
    class YearResource extends AbstractResource {

        private readonly YearService $yearService;
        private readonly HighlightService $highlightService;
        private readonly Logger $logger;

        public function __construct(YearService $yearService, HighlightService $highlightService, Logger $logger) {
            $this->yearService = $yearService;
            $this->highlightService = $highlightService;
            $this->logger = $logger;
        }

        public static function register(App $app, YearService $yearService, HighlightService $highlightService, Logger $logger) : void {
            $resource = new self($yearService, $highlightService, $logger);

            $app->group("/years", function($group) use($resource) {
                $group->get("", [$resource, "listYears"]);
                $group->get("/{year}", [$resource, "getYear"]);
                $group->patch("/{year}", [$resource, "updateYear"]);
                $group->post("/{year}/highlights", [$resource, "createYearHighlight"]);
                $group->post("/{year}/highlights/refresh", [$resource, "refreshYearHighlights"]);
                $group->delete("/{year}/highlights/{highlightId}", [$resource, "removeYearHighlight"]);
            });
        }
        
        #[OAS\Operation\Get(
            path: "/years",
            summary: "Retrieve a collection of years",
            operationId: "listYears",
            tags: ["Years"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "include",
                    in: "query",
                    description: "The comma-separated list of included entities",
                    schema: new OAS\Schema(type: "string"),
                    example: "highlights,statistics"
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of years.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/Year")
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
        public function listYears(Request $request, Response $response, array $routeArguments) : mixed { 
            $this->requireRole($request, UserRole::YearRead);

            $include = $this->getQueryParameter($request, "include") ?? "";
            
            $requestedIncludes = array_map(fn($entity) => YearIncludedEntity::from($entity), array_filter(explode(",", $include)));
            $allowedIncludes = array_filter($requestedIncludes, function($entity) use(&$request) {
                $requiredRole = match ($entity) {
                    YearIncludedEntity::Fitness => UserRole::YearFitnessRead,
                    YearIncludedEntity::Statistics => UserRole::YearStatisticsRead,
                    YearIncludedEntity::Highlights => UserRole::YearHighlightRead,
                    default => null
                };

                return $requiredRole === null || $this->hasRole($request, $requiredRole);
            });
            
            // TODO: Do not use the backing value, refactor the service code first.
            $mappedInclude = array_map(fn($include) => $include->value, $allowedIncludes);
            
            return array_map(fn($year) => $this->filterYearPermissions($year, $request), $this->yearService->getYears($mappedInclude));
        }

        #[OAS\Operation\Get(
            path: "/years/{year}",
            summary: "Retrieve a year with the specified identifier",
            operationId: "getYear",
            tags: ["Years"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "year",
                    in: "path",
                    required: true,
                    description: "The identifier of the year",
                    schema: new OAS\Schema(type: "integer"),
                    example: "2025",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a year with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Year")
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
        public function getYear(Request $request, Response $response, array $routeArguments) : mixed { 
            $this->requireRole($request, UserRole::YearRead);

            $yearId = $this->requirePathArgument($routeArguments, "year");
            
            $year = $this->yearService->getYear($yearId);
            if ($year === null) {
                throw new NotFoundException($yearId);
            }

            return $this->filterYearPermissions($year, $request);
        }

        #[OAS\Operation\Patch(
            path: "/years/{year}",
            summary: "Update a year with the specified identifier",
            operationId: "updateYear",
            tags: ["Years"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    properties: [
                        new OAS\Property(
                            property: "mainHighlight",
                            schema: new OAS\Schema(description: "The main highlight of the year", type: "object", required: ["id"], properties: [
                                new OAS\Property(
                                    property: "id",
                                    schema: new OAS\Schema(description: "The identifier of the main highlight of the year", type: "string", example: "f93c6a37-9151-4747-af7f-30eac920216e")
                                )
                            ])
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "year",
                    in: "path",
                    required: true,
                    description: "The identifier of the year",
                    schema: new OAS\Schema(type: "integer"),
                    example: "2025",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Updated a year with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Year")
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
        public function updateYear(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::YearEdit);

            $wasUpdated = false;

            $yearId = $this->requirePathArgument($routeArguments, "year");
            
            $newMainHighlight = $this->getJsonBodyField($request, "mainHighlight");
            if ($newMainHighlight !== null && isset($newMainHighlight["id"])) {
                $wasUpdated |= $this->yearService->updateYearMainHighlight($yearId, $newMainHighlight["id"]);
            }
            
            if (!$wasUpdated) {
                $this->logger->warning("The year '{$yearId}' was not updated.");
            }
                        
            $year = $this->yearService->getYear($yearId);
            if ($year === null) {
                throw new NotFoundException($yearId);
            }

            return $this->filterYearPermissions($year, $request);
        }

        #[OAS\Operation\Post(
            path: "/years/{year}/highlights",
            summary: "Create a highlight for a year with the specified identifier",
            operationId: "createYearHighlight",
            tags: ["Years"],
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
                    name: "year",
                    in: "path",
                    required: true,
                    description: "The identifier of the year",
                    schema: new OAS\Schema(type: "integer"),
                    example: "2025",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Created a highlight for a year with the specified identifier.",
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
        public function createYearHighlight(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::YearHighlightEdit);

            $yearId = $this->requirePathArgument($routeArguments, "year");
            $photo = $this->requireJsonBodyField($request, "photo");
            if (!is_array($photo) || !isset($photo["id"])) {
                throw new \InvalidArgumentException("The required request body field 'photo.id' is missing.");
            }

            $tier = $this->getJsonBodyField($request, "tier");
            $mappedTier = $tier !== null ? HighlightTier::from($tier) : null;

            if ($mappedTier === null && empty($this->highlightService->getHighlightsByPhotoIds(array($photo["id"])))) {
                throw new \InvalidArgumentException("The tier is required when no highlight exists for the photo yet.");
            }

            return $this->highlightService->createYearHighlight($yearId, $photo["id"], $mappedTier);
        }

        #[OAS\Operation\Post(
            path: "/years/{year}/highlights/refresh",
            summary: "Refresh highlights for a year with the specified identifier",
            operationId: "refreshYearHighlights",
            tags: ["Years"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "year",
                    in: "path",
                    required: true,
                    description: "The identifier of the year",
                    schema: new OAS\Schema(type: "integer"),
                    example: "2025",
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
                    description: "Success. Refreshed highlights for a year with the specified identifier.",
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
        public function refreshYearHighlights(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::YearHighlightEdit);

            $year = $this->requirePathArgument($routeArguments, "year");
            $count = $this->requireQueryParameter($request, "count");

            $this->yearService->refreshYearHighlights($year, $count);
            
            return $this->yearService->getYear($year)?->getHighlights();
        }

        #[OAS\Operation\Delete(
            path: "/years/{year}/highlights/{highlightId}",
            summary: "Remove a highlight for a year with the specified identifier",
            operationId: "removeYearHighlight",
            tags: ["Years"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "year",
                    in: "path",
                    required: true,
                    description: "The identifier of the year",
                    schema: new OAS\Schema(type: "integer"),
                    example: "2025",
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
                    description: "Success. Removed a highlight for a year with the specified identifier."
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
        public function removeYearHighlight(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::YearHighlightEdit);

            $yearId = $this->requirePathArgument($routeArguments, "year");
            $highlightId = $this->requirePathArgument($routeArguments, "highlightId");

            $wasRemoved = $this->highlightService->removeYearHighlight($yearId, $highlightId);
            if (!$wasRemoved) {
                throw new NotFoundException($highlightId);                
            }

            return null;
        }
        
        private function filterYearPermissions(Year $year, Request $request) : Year {
            if (!$this->hasRole($request, UserRole::YearStatisticsRead)) {
                $year->resetStatistics();
            }
            else {
                $year->setStatistics(array_values(array_filter($year->getStatistics(), fn($statistics) => $this->hasRole($request, $statistics->getName()->getRequiredRole()))));
            }
            if (!$this->hasRole($request, UserRole::YearHighlightRead)) {
                $year->resetHighlights();
            }
            if (!$this->hasRole($request, UserRole::YearFitnessRead)) {
                $year->resetFitness();
            }
            return $year;
        }
    }
?>
