<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Routing\NotFoundException;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Highlight\HighlightService;
    use Core\Service\Highlight\HighlightTier;
    use Monolog\Logger;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Highlights")]
    class HighlightResource extends AbstractResource {

        private readonly HighlightService $highlightService;
        private readonly Logger $logger;

        public function __construct(HighlightService $highlightService, Logger $logger) {
            $this->highlightService = $highlightService;
            $this->logger = $logger;
        }

        public static function register(App $app, HighlightService $highlightService, Logger $logger) : void {
            $resource = new self($highlightService, $logger);

            $app->group("/highlights", function($group) use($resource) {
                $group->get("/{highlightId}", [$resource, "getHighlight"]);
                $group->patch("/{highlightId}", [$resource, "updateHighlight"]);
            });
        }

        #[OAS\Operation\Get(
            path: "/highlights/{highlightId}",
            summary: "Retrieve a highlight with the specified identifier",
            operationId: "getHighlight",
            tags: ["Highlights"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "highlightId",
                    in: "path",
                    required: true,
                    description: "The identifier of the highlight",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a highlight with the specified identifier.",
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
        public function getHighlight(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::HighlightRead);

            $highlightId = $this->requirePathArgument($routeArguments, "highlightId");
            
            $highlight = $this->highlightService->getHighlight($highlightId);
            if ($highlight === null) {
                throw new NotFoundException($highlightId);
            }

            return $highlight;
        }

        #[OAS\Operation\Patch(
            path: "/highlights/{highlightId}",
            summary: "Update a highlight with the specified identifier",
            operationId: "updateHighlight",
            tags: ["Highlights"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    properties: [
                        new OAS\Property(
                            property: "tier",
                            schema: new OAS\Schema(description: "The highlight quality tier", ref: "#/components/schemas/HighlightTier")
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "highlightId",
                    in: "path",
                    required: true,
                    description: "The identifier of the highlight",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Updated a highlight with the specified identifier.",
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
        public function updateHighlight(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::HighlightEdit);

            $wasUpdated = false;

            $highlightId = $this->requirePathArgument($routeArguments, "highlightId");
            
            $newTier = $this->getJsonBodyField($request, "tier");
            if ($newTier !== null) {
                $mappedTier = HighlightTier::from($newTier);
                $wasUpdated |= $this->highlightService->updateHighlightTier($highlightId, $mappedTier);
            }

            if (!$wasUpdated) {
                $this->logger->warning("The highlight with the identifier '{$highlightId}' was not updated.");
            }

            $highlight = $this->highlightService->getHighlight($highlightId);
            if ($highlight === null) {
                throw new NotFoundException($highlightId);
            }

            return $highlight;
        }
    }
?>
