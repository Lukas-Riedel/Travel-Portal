<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Service\Authentication\UserRole;
    use Core\Service\GenerativeContent\GenerativeContentService;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Generative Content")]
    class GenerativeContentResource extends AbstractResource {

        private readonly GenerativeContentService $generativeContentService;

        public function __construct(GenerativeContentService $generativeContentService) {
            $this->generativeContentService = $generativeContentService;
        }

        public static function register(App $app, GenerativeContentService $generativeContentService) : void {
            $resource = new self($generativeContentService);

            $app->group("/generativecontent", function($group) use($resource) {
                $group->post("", [$resource, "createGenerativeContent"]);
            });
        }

        #[OAS\Operation\Post(
            path: "/generativecontent",
            summary: "Create a generative content conversation",
            operationId: "createGenerativeContent",
            tags: ["Generative Content"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: [ "prompt" ],
                    properties: [
                        new OAS\Property(
                            property: "prompt",
                            schema: new OAS\Schema(type: "string", description: "The prompt to send to the generative model", example: "What is the capital of France?")
                        ),
                        new OAS\Property(
                            property: "conversationId",
                            schema: new OAS\Schema(type: "string", description: "The optional identifier of the existing conversation", example: "26135e57-fe89-4a38-82d4-5e0ad0485e28")
                        ),
                        new OAS\Property(
                            property: "environment",
                            schema: new OAS\Schema(type: "object", description: "Optional arbitrary JSON subtree with environment data passed to the generative engine (e.g. timezone)", example: ["timezone" => "Europe/Prague"])
                        ),
                        new OAS\Property(
                            property: "requestedHighlightsCount",
                            schema: new OAS\Schema(type: "integer", description: "The count of requested highlights", example: 3)
                        )
                    ]
                )
            ),
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Created a generative content conversation.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/ChatResponse")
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
        public function createGenerativeContent(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::GenerativeContentRead);

            $prompt = $this->requireJsonBodyField($request, "prompt");
            $conversationId = $this->getJsonBodyField($request, "conversationId");
            $environment = $this->getJsonBodyField($request, "environment");
            $requestedHighlightsCount = $this->getJsonBodyField($request, "requestedHighlightsCount");

            return $this->generativeContentService->getChatResponse($prompt, $this->getAccessToken($request),
                $this->getUserInfo($request)->getUsername(), $this->getLanguage($request), $conversationId, $environment, $requestedHighlightsCount ?? 0);
        }
    }
?>
