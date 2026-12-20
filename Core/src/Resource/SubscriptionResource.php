<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Routing\NotFoundException;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Expense\ExpenseCurrency;
    use Core\Service\Expense\ExpenseService;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Subscriptions")]
    class SubscriptionResource extends AbstractResource {
        
        private readonly ExpenseService $expenseService;

        public function __construct(ExpenseService $expenseService) {
            $this->expenseService = $expenseService;
        }

        public static function register(App $app, ExpenseService $expenseService) : void {
            $resource = new self($expenseService);

            $app->group("/subscriptions", function($group) use($resource) {
                $group->post("", [$resource, "createSubscription"]);
                $group->get("", [$resource, "listSubscriptions"]);
                $group->get("/{subscriptionId}", [$resource, "getSubscription"]);
                $group->delete("/{subscriptionId}", [$resource, "removeSubscription"]);
            });
        }
        
        #[OAS\Operation\Post(
            path: "/subscriptions",
            summary: "Create a subscription",
            operationId: "createSubscription",
            tags: ["Subscriptions"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: [ "description", "value", "currency", "expiration" ],
                    properties: [
                        new OAS\Property(
                            property: "description",
                            schema: new OAS\Schema(type: "string", description: "The description of the subscription", example: "Deutschland Ticket")
                        ),
                        new OAS\Property(
                            property: "value",
                            schema: new OAS\Schema(description: "The value of the subscription in the specified currency", type: "number", format: "float", example: 58)
                        ),
                        new OAS\Property(
                            property: "currency",
                            schema: new OAS\Schema(type: "string", description: "The currency of the subscription", example: "EUR")
                        ),
                        new OAS\Property(
                            property: "expiration",
                            schema: new OAS\Schema(type: "integer", description: "The expiration of the subscription in epoch seconds", example: 1753912800)
                        )
                    ]
                )
            ),
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. The subscription was created.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Subscription")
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
        public function createSubscription(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::SubscriptionEdit);

            $description = $this->requireJsonBodyField($request, "description");
            $value = $this->requireJsonBodyField($request, "value");
            $currency = $this->requireJsonBodyField($request, "currency");
            $expiration = $this->requireJsonBodyField($request, "expiration");

            $mappedCurrency = ExpenseCurrency::from($currency);

            return $this->expenseService->createSubscription($value, $mappedCurrency, $description, $expiration);
        }

        #[OAS\Operation\Get(
            path: "/subscriptions",
            summary: "Retrieve a collection of subscriptions",
            operationId: "listSubscriptions",
            tags: ["Subscriptions"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of subscriptions.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/Subscription")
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
        public function listSubscriptions(Request $request, Response $response, array $routeArguments) : mixed { 
            $this->requireRole($request, UserRole::SubscriptionRead);

            return $this->expenseService->getActiveSubscriptions();
        }  

        #[OAS\Operation\Get(
            path: "/subscriptions/{subscriptionId}",
            summary: "Retrieve a subscription with the specified identifier",
            operationId: "getSubscription",
            tags: ["Subscriptions"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "subscriptionId",
                    in: "path",
                    required: true,
                    description: "The identifier of the subscription",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a subscription with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Subscription")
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
        public function getSubscription(Request $request, Response $response, array $routeArguments) : mixed {    
            $this->requireRole($request, UserRole::SubscriptionRead);

            $subscriptionId = $this->requirePathArgument($routeArguments, "subscriptionId");
            
            $subscription = $this->expenseService->getActiveSubscription($subscriptionId);
            if ($subscription === null) {
                throw new NotFoundException($subscriptionId);
            }

            return $subscription;
        }

        #[OAS\Operation\Delete(
            path: "/subscriptions/{subscriptionId}",
            summary: "Remove a subscription with the specified identifier",
            operationId: "removeSubscription",
            tags: ["Subscriptions"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "subscriptionId",
                    in: "path",
                    required: true,
                    description: "The identifier of the subscription",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a subscription with the specified identifier."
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
        public function removeSubscription(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::SubscriptionEdit);

            $subscriptionId = $this->requirePathArgument($routeArguments, "subscriptionId");
            
            $wasRemoved = $this->expenseService->removeActiveSubscription($subscriptionId);
            if (!$wasRemoved) {
                throw new NotFoundException($subscriptionId);
            }

            return null;
        }
    }
?>
