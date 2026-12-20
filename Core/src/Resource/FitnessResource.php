<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Routing\NotUpdatedException;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Fitness\FitnessService;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Fitness")]
    class FitnessResource extends AbstractResource {

        private readonly FitnessService $fitnessService;

        public function __construct(FitnessService $fitnessService) {
            $this->fitnessService = $fitnessService;
        }

        public static function register(App $app, FitnessService $fitnessService) : void {
            $resource = new self($fitnessService);

            $app->group("/fitness", function($group) use($resource) {
                $group->put("/{timestamp}", [$resource, "replaceFitness"]);
            });
        }

        #[OAS\Operation\Put(
            path: "/fitness/{timestamp}",
            summary: "Replace a fitness record with the specified timestamp",
            operationId: "replaceFitness",
            tags: ["Fitness"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(ref: "#/components/schemas/Fitness")
            ),
            parameters: [
                new OAS\Parameter(
                    name: "timestamp",
                    in: "path",
                    required: true,
                    description: "The timestamp of the record",
                    schema: new OAS\Schema(type: "string"),
                    example: "1754252500",
                ),
                new OAS\Parameter(
                    name: "overwrite",
                    in: "query",
                    description: "Whether the fitness record should be overwritten (if exists) or not",
                    schema: new OAS\Schema(type: "boolean")
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Updated a fitness record with the specified timestamp.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Fitness")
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
        public function replaceFitness(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::FitnessEdit);

            $timestamp = $this->requirePathArgument($routeArguments, "timestamp");
            $steps = $this->requireJsonBodyField($request, "steps");
            $distance = $this->requireJsonBodyField($request, "distance");
            $seconds = $this->requireJsonBodyField($request, "seconds");
            $overwrite = filter_var($this->getQueryParameter($request, "overwrite") ?? "false", FILTER_VALIDATE_BOOLEAN);

            $wasReplaced = $this->fitnessService->updateFitnessRecord($timestamp, $steps, $seconds, $distance, $overwrite);
            if (!$wasReplaced) {
                throw new NotUpdatedException($timestamp);
            }

            return $this->requireJsonBody($request);
        }
    }
?>
