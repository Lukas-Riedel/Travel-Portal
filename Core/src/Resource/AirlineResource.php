<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Routing\NotFoundException;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Flight\FlightService;
    use Monolog\Logger;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Airlines")]
    class AirlineResource extends AbstractResource {

        private readonly FlightService $flightService;
        private readonly Logger $logger;

        public function __construct(FlightService $flightService, Logger $logger) {
            $this->flightService = $flightService;
            $this->logger = $logger;
        }

        public static function register(App $app, FlightService $flightService, Logger $logger) : void {
            $resource = new self($flightService, $logger);

            $app->group("/airlines", function($group) use($resource) {
                $group->post("", [$resource, "createAirline"]);
                $group->get("", [$resource, "listAirlines"]);
                $group->get("/{airlineId}", [$resource, "getAirline"]);
                $group->patch("/{airlineId}", [$resource, "updateAirline"]);
                $group->delete("/{airlineId}", [$resource, "removeAirline"]);
                $group->post("/{airlineId}/codes", [$resource, "createAirlineCode"]);
                $group->delete("/{airlineId}/codes/{airlineCode}", [$resource, "removeAirlineCode"]);
            });
        }
        
        #[OAS\Operation\Post(
            path: "/airlines",
            summary: "Create an airline",
            operationId: "createAirline",
            tags: ["Airlines"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["name"],
                    properties: [
                        new OAS\Property(
                            property: "name",
                            schema: new OAS\Schema(description: "The name of the airline", type: "string", example: "WizzAir")
                        ),
                        new OAS\Property(
                            property: "logo",
                            schema: new OAS\Schema(description: "The logo of the airline in SVG format", type: "string", example: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"10\" height=\"10\"><circle cx=\"5\" cy=\"5\" r=\"5\" fill=\"black\"/></svg>")
                        )
                    ]
                )
            ),
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. The airline was created.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Airline")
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
        public function createAirline(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::AirlineEdit);

            $name = $this->requireJsonBodyField($request, "name");
            $logo = $this->getJsonBodyField($request, "logo");
            
            return $this->flightService->createAirline($name, $logo);
        }
        
        #[OAS\Operation\Get(
            path: "/airlines",
            summary: "Retrieve a collection of airlines",
            operationId: "listAirlines",
            tags: ["Airlines"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of airlines.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/Airline")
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
        public function listAirlines(Request $request, Response $response, array $routeArguments) : mixed {     
            $this->requireRole($request, UserRole::AirlineRead);

            return $this->flightService->getAllAirlines();
        }
        
        #[OAS\Operation\Get(
            path: "/airlines/{airlineId}",
            summary: "Retrieve an airline with the specified identifier",
            operationId: "getAirline",
            tags: ["Airlines"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "airlineId",
                    in: "path",
                    required: true,
                    description: "The identifier of the airline",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved an airline with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Airline")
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
        public function getAirline(Request $request, Response $response, array $routeArguments) : mixed {   
            $this->requireRole($request, UserRole::AirlineRead);

            $airlineId = $this->requirePathArgument($routeArguments, "airlineId");
            
            $airline = $this->flightService->getAirline($airlineId);
            if ($airline === null) {
                throw new NotFoundException($airlineId);
            }

            return $airline;
        }
        
        #[OAS\Operation\Patch(
            path: "/airlines/{airlineId}",
            summary: "Update an airline with the specified identifier",
            operationId: "updateAirline",
            tags: ["Airlines"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    properties: [
                        new OAS\Property(
                            property: "name",
                            schema: new OAS\Schema(description: "The name of the airline", type: "string", example: "WizzAir")
                        ),
                        new OAS\Property(
                            property: "logo",
                            schema: new OAS\Schema(description: "The logo of the airline in SVG format", type: "string", example: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"10\" height=\"10\"><circle cx=\"5\" cy=\"5\" r=\"5\" fill=\"black\"/></svg>")
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "airlineId",
                    in: "path",
                    required: true,
                    description: "The identifier of the airline",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Updated an airline with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Airline")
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
        public function updateAirline(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::AirlineEdit);
            
            $wasUpdated = false;

            $airlineId = $this->requirePathArgument($routeArguments, "airlineId");

            $newName = $this->getJsonBodyField($request, "name");
            if ($newName !== null) {
                $wasUpdated |= $this->flightService->updateAirlineName($airlineId, $newName);
            }

            $newLogo = $this->getJsonBodyField($request, "logo");
            if ($newLogo !== null) {
                $wasUpdated |= $this->flightService->updateAirlineLogo($airlineId, $newLogo);
            }

            if (!$wasUpdated) {
                $this->logger->warning("The airline with the identifier '{$airlineId}' was not updated.");
            }
            
            $airline = $this->flightService->getAirline($airlineId);
            if ($airline === null) {
                throw new NotFoundException($airlineId);
            }

            return $airline;
        }
        
        #[OAS\Operation\Delete(
            path: "/airlines/{airlineId}",
            summary: "Remove an airline with the specified identifier",
            operationId: "removeAirline",
            tags: ["Airlines"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "airlineId",
                    in: "path",
                    required: true,
                    description: "The identifier of the airline",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed an airline with the specified identifier."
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
        public function removeAirline(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::AirlineEdit);

            $airlineId = $this->requirePathArgument($routeArguments, "airlineId");
            
            $wasRemoved = $this->flightService->removeAirline($airlineId);
            if (!$wasRemoved) {
                throw new NotFoundException($airlineId);
            }

            return null;
        }
        
        #[OAS\Operation\Post(
            path: "/airlines/{airlineId}/codes",
            summary: "Create a code for an airline with the specified identifier",
            operationId: "createAirlineCode",
            tags: ["Airlines"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "airlineId",
                    in: "path",
                    required: true,
                    description: "The identifier of the airline",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["code"],
                    properties: [
                        new OAS\Property(
                            property: "code",
                            schema: new OAS\Schema(description: "The IATA code of the airline", type: "string", example: "W5")
                        )
                    ]
                )
            ),
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. The airline code was created.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Airline")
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
        public function createAirlineCode(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::AirlineEdit);

            $airlineId = $this->requirePathArgument($routeArguments, "airlineId");
            $airlineCode = $this->requireJsonBodyField($request, "code");
            
            $airline = $this->flightService->getAirline($airlineId);
            if ($airline === null) {
                throw new NotFoundException($airlineId);
            }

            $wasUpdated = $this->flightService->updateAirlineCodeAirline($airlineCode, $airlineId);
            if (!$wasUpdated) {
                $this->logger->warning("The airline code '{$airlineCode}' was not updated.");           
            }

            return $this->flightService->getAirline($airlineId);
        }
        
        #[OAS\Operation\Delete(
            path: "/airlines/{airlineId}/codes/{airlineCode}",
            summary: "Delete a code for an airline with the specified identifier",
            operationId: "removeAirlineCode",
            tags: ["Airlines"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "airlineId",
                    in: "path",
                    required: true,
                    description: "The identifier of the airline",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "airlineCode",
                    in: "path",
                    required: true,
                    description: "The code of the airline",
                    schema: new OAS\Schema(type: "string"),
                    example: "W5",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. The airline code was removed."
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
        public function removeAirlineCode(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::AirlineEdit);

            $airlineId = $this->requirePathArgument($routeArguments, "airlineId");
            $airlineCode = $this->requirePathArgument($routeArguments, "airlineCode");
            
            $airline = $this->flightService->getAirline($airlineId);
            if ($airline === null) {
                throw new NotFoundException($airlineId);
            }

            $wasRemoved = $this->flightService->updateAirlineCodeAirline($airlineCode, null);
            if (!$wasRemoved) {
                throw new NotFoundException($airlineCode);                
            }

            return null;
        }
    }
