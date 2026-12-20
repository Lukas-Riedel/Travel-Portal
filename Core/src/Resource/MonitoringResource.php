<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Monitoring\MonitoringService;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Monitoring")]
    class MonitoringResource extends AbstractResource {

        private readonly MonitoringService $monitoringService;

        public function __construct(MonitoringService $monitoringService) {
            $this->monitoringService = $monitoringService;
        }

        public static function register(App $app, MonitoringService $monitoringService) : void {
            $resource = new self($monitoringService);

            $app->group("/inconsistencies", function($group) use($resource) {
                $group->get("", [$resource, "listInconsistencies"]);
            });
        }

        #[OAS\Operation\Get(
            path: "/inconsistencies",
            summary: "Retrieve a collection of data consistency issues",
            operationId: "listInconsistencies",
            tags: ["Monitoring"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of data consistency issues.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/DataConsistencyIssue")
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
        public function listInconsistencies(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::MonitoringRead);
            
            return $this->monitoringService->getDataConsistencyIssues();
        }
    }
?>
