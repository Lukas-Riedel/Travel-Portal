<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Routing\NotFoundException;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Geocoding\GeocodingService;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Geocoding")]
    class GeocodingResource extends AbstractResource {

        private readonly GeocodingService $geocodingService;

        public function __construct(GeocodingService $geocodingService) {
            $this->geocodingService = $geocodingService;
        }

        public static function register(App $app, GeocodingService $geocodingService) : void {
            $resource = new self($geocodingService);

            $app->group("/coordinates", function($group) use($resource) {
                $group->get("", [$resource, "getCoordinates"]);
            });

            $app->group("/address", function($group) use($resource) {
                $group->get("", [$resource, "getAddress"]);
            });
        }

        #[OAS\Operation\Get(
            path: "/coordinates",
            summary: "Retrieve coordinates for the specified address",
            operationId: "getCoordinates",
            tags: ["Geocoding"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "address",
                    in: "query",
                    required: true,
                    description: "The address to retrieve coordinates for",
                    schema: new OAS\Schema(type: "string"),
                    example: "Vodičkova 25, 110 00 Prague 1, Czech Republic",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved coordinates for the specified address.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Location")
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
        public function getCoordinates(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::GeocodingRead);

            $address = $this->requireQueryParameter($request, "address");
            
            $location = $this->geocodingService->getLocation($address, $this->hasRole($request, UserRole::GeocodingEdit));
            if ($location === null) {
                throw new NotFoundException($address);
            }
            return $location;
        }

        #[OAS\Operation\Get(
            path: "/address",
            summary: "Retrieve address for the specified coordinates",
            operationId: "getAddress",
            tags: ["Geocoding"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "latitude",
                    in: "query",
                    required: true,
                    description: "The latitude to retrieve address for",
                    schema: new OAS\Schema(type: "number", format: "float"),
                    example: 45.767019213737065
                ),
                new OAS\Parameter(
                    name: "longitude",
                    in: "query",
                    required: true,
                    description: "The longitude to retrieve address for",
                    schema: new OAS\Schema(type: "number", format: "float"),
                    example: 4.844979856479775
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved address for the specified coordinates.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Address")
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
        public function getAddress(Request $request, Response $response, array $routeArguments) : mixed {       
            $this->requireRole($request, UserRole::GeocodingRead);

            $latitude = $this->requireQueryParameter($request, "latitude");
            $longitude = $this->requireQueryParameter($request, "longitude");

            $address = $this->geocodingService->getAddress($latitude, $longitude, $this->hasRole($request, UserRole::GeocodingEdit));
            if ($address === null) {
                throw new NotFoundException("$latitude $longitude");
            }
            return $address;
        }
    }
?>
