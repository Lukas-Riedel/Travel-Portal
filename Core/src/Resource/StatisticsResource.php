<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Statistics\StatisticsService;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Statistics")]
    class StatisticsResource extends AbstractResource {
        
        private readonly StatisticsService $statisticsService;

        public function __construct(StatisticsService $statisticsService) {
            $this->statisticsService = $statisticsService;
        }

        public static function register(App $app, StatisticsService $statisticsService) : void {
            $resource = new self($statisticsService);

            $app->group("/statistics", function($group) use($resource) {
                $group->get("", [$resource, "listStatistics"]);
            });
        }

        #[OAS\Operation\Get(
            path: "/statistics",
            summary: "Retrieve a collection of statistics records",
            operationId: "listStatistics",
            tags: ["Statistics"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of statistics records.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/Statistics")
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
        public function listStatistics(Request $request, Response $response, array $routeArguments) : mixed {   
            $this->requireRole($request, UserRole::StatisticsRead);

            return array_values(array_filter($this->statisticsService->getOverallStatistics(), fn($statistics) => $this->hasRole($request, $statistics->getName()->getRequiredRole())));
        }  
    }
?>
