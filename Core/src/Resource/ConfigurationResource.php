<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Routing\NotFoundException;
    use Common\Routing\NotUpdatedException;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Configuration\ConfigurationService;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Configuration")]
    class ConfigurationResource extends AbstractResource {

        private readonly ConfigurationService $configurationService;

        public function __construct(ConfigurationService $configurationService) {
            $this->configurationService = $configurationService;
        }

        public static function register(App $app, ConfigurationService $configurationService) : void {
            $resource = new self($configurationService);

            $app->group("/configuration", function($group) use($resource) {
                $group->get("", [$resource, "listConfiguration"]);
                $group->put("/{configurationKey}", [$resource, "replaceConfiguration"]);
            });
        }

        #[OAS\Operation\Get(
            path: "/configuration",
            summary: "Retrieve a collection of configuration entries",
            operationId: "listConfiguration",
            tags: ["Configuration"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of configuration entries.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/AppConfiguration")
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
                )
            ]
        )]
        public function listConfiguration(Request $request, Response $response) : mixed {
            if ($this->isAgentServiceAccount($request)) {
                return $this->configurationService->getAgentConfigurationEntries();
            }

            $this->requireRole($request, UserRole::ConfigurationRead);
            return $this->configurationService->getAllConfigurationEntries($this->hasRole($request, UserRole::ConfigurationEdit));
        }

        #[OAS\Operation\Put(
            path: "/configuration/{configurationKey}",
            summary: "Replace a configuration entry with the specified key",
            operationId: "replaceConfiguration",
            tags: ["Configuration"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "configurationKey",
                    in: "path",
                    required: true,
                    description: "The key of the configuration entry",
                    schema: new OAS\Schema(type: "string"),
                    example: "expensify",
                )
            ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    schema: new OAS\Schema(oneOf: [
                        new OAS\Schema(ref: "#/components/schemas/ExpensifyConfiguration"),
                        new OAS\Schema(ref: "#/components/schemas/DynamicLabelsConfiguration"),
                        new OAS\Schema(ref: "#/components/schemas/HomeLocationConfiguration"),
                        new OAS\Schema(ref: "#/components/schemas/CalendarConfiguration"),
                        new OAS\Schema(ref: "#/components/schemas/TimeTrackingConfiguration"),
                        new OAS\Schema(ref: "#/components/schemas/GenerativeContentPromptConfiguration"),
                        new OAS\Schema(ref: "#/components/schemas/EphemeralTasksConfiguration"),
                        new OAS\Schema(ref: "#/components/schemas/AgentConfiguration"),
                        new OAS\Schema(ref: "#/components/schemas/AgenticAiConfiguration"),
                        new OAS\Schema(ref: "#/components/schemas/KnownAddressesConfiguration"),
                        new OAS\Schema(ref: "#/components/schemas/LifestyleConfiguration")
                    ])
                )
            ),
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Returned a replaced configuration entry with the specified key.",
                    content: new OAS\MediaType\Json(
                        schema: new OAS\Schema(oneOf: [
                            new OAS\Schema(ref: "#/components/schemas/ExpensifyConfiguration"),
                            new OAS\Schema(ref: "#/components/schemas/DynamicLabelsConfiguration"),
                            new OAS\Schema(ref: "#/components/schemas/HomeLocationConfiguration"),
                            new OAS\Schema(ref: "#/components/schemas/CalendarConfiguration"),
                            new OAS\Schema(ref: "#/components/schemas/TimeTrackingConfiguration"),
                            new OAS\Schema(ref: "#/components/schemas/GenerativeContentPromptConfiguration"),
                            new OAS\Schema(ref: "#/components/schemas/EphemeralTasksConfiguration"),
                            new OAS\Schema(ref: "#/components/schemas/AgentConfiguration"),
                            new OAS\Schema(ref: "#/components/schemas/AgenticAiConfiguration"),
                            new OAS\Schema(ref: "#/components/schemas/KnownAddressesConfiguration"),
                            new OAS\Schema(ref: "#/components/schemas/LifestyleConfiguration")
                        ])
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
        public function replaceConfiguration(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::ConfigurationEdit);

            $configurationKey = $this->requirePathArgument($routeArguments, "configurationKey");
            $newValue = $this->requireJsonBody($request);
            
            $wasUpdated = $this->configurationService->updateConfigurationEntry($configurationKey, $newValue);
            if (!$wasUpdated) {
                throw new NotUpdatedException($configurationKey);
            }

            $configurationEntry = $this->configurationService->getConfigurationEntry($configurationKey);
            if ($configurationEntry === null) {
                throw new NotFoundException($configurationKey);
            }

            return $configurationEntry;
        }
    }
?>
