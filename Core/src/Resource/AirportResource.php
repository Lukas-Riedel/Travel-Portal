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

    #[OAS\Tag(name: "Airports")]
    class AirportResource extends AbstractResource {
        
        private readonly FlightService $flightService;
        private readonly Logger $logger;

        public function __construct(FlightService $flightService, Logger $logger) {
            $this->flightService = $flightService;
            $this->logger = $logger;
        }

        public static function register(App $app, FlightService $flightService, Logger $logger) : void {
            $resource = new self($flightService, $logger);

            $app->group("/airports", function($group) use($resource) {
                $group->get("", [$resource, "listAirports"]);
                $group->get("/{airportId}", [$resource, "getAirport"]);
                $group->patch("/{airportId}", [$resource, "updateAirport"]);
            });
        }

        #[OAS\Operation\Get(
            path: "/airports",
            summary: "Retrieve a collection of airports",
            operationId: "listAirports",
            tags: ["Airports"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of airports.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/Airport")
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
        public function listAirports(Request $request, Response $response, array $routeArguments) : mixed {   
            $this->requireRole($request, UserRole::AirportRead);

            return $this->flightService->getAllAirports();
        }        

        #[OAS\Operation\Get(
            path: "/airports/{airportId}",
            summary: "Retrieve an airport with the specified identifier",
            operationId: "getAirport",
            tags: ["Airports"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "airportId",
                    in: "path",
                    required: true,
                    description: "The identifier of the airport",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a airport with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Airport")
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
        public function getAirport(Request $request, Response $response, array $routeArguments) : mixed {    
            $this->requireRole($request, UserRole::AirportRead);

            $airportId = $this->requirePathArgument($routeArguments, "airportId");
            
            $airport = $this->flightService->getAirport($airportId);
            if ($airport === null) {
                throw new NotFoundException($airportId);
            }

            return $airport;
        }

        #[OAS\Operation\Patch(
            path: "/airports/{airportId}",
            summary: "Update an airport with the specified identifier",
            operationId: "updateAirport",
            tags: ["Airports"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    properties: [
                        new OAS\Property(
                            property: "longName",
                            schema: new OAS\Schema(description: "The long name of the airport", type: "string", example: "Dubai International Airport")
                        ),
                        new OAS\Property(
                            property: "country",
                            schema: new OAS\Schema(description: "The country of the airport", type: "string", example: "United Arab Emirates")
                        ),
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "airportId",
                    in: "path",
                    required: true,
                    description: "The identifier of the airport",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Updated a airport with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Airport")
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
        public function updateAirport(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::AirportEdit);
            $this->requireDefaultLanguageForFields($request, array("longName", "country"));
            
            $wasUpdated = false;

            $airportId = $this->requirePathArgument($routeArguments, "airportId");
            
            $newLongName = $this->getJsonBodyField($request, "longName");
            if ($newLongName !== null) {
                $wasUpdated |= $this->flightService->updateAirportName($airportId, $newLongName);
            }

            $newCountry = $this->getJsonBodyField($request, "country");
            if ($newCountry !== null) {
                $wasUpdated |= $this->flightService->updateAirportCountry($airportId, $newCountry);
            }

            if (!$wasUpdated) {
                $this->logger->warning("The airport with the identifier '{$airportId}' was not updated.");
            }

            $airport = $this->flightService->getAirport($airportId);
            if ($airport === null) {
                throw new NotFoundException($airportId);
            }

            return $airport;
        }
    }
?>
