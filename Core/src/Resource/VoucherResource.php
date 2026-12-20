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

    #[OAS\Tag(name: "Vouchers")]
    class VoucherResource extends AbstractResource {
        
        private readonly ExpenseService $expenseService;

        public function __construct(ExpenseService $expenseService) {
            $this->expenseService = $expenseService;
        }

        public static function register(App $app, ExpenseService $expenseService) : void {
            $resource = new self($expenseService);

            $app->group("/vouchers", function($group) use($resource) {
                $group->post("", [$resource, "createVoucher"]);
                $group->get("", [$resource, "listVouchers"]);
                $group->get("/{voucherId}", [$resource, "getVoucher"]);
                $group->patch("/{voucherId}", [$resource, "updateVoucher"]);
                $group->delete("/{voucherId}", [$resource, "removeVoucher"]);
            });
        }
        
        #[OAS\Operation\Post(
            path: "/vouchers",
            summary: "Create a voucher",
            operationId: "createVoucher",
            tags: ["Vouchers"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: [ "code", "issuer", "value", "currency" ],
                    properties: [
                        new OAS\Property(
                            property: "code",
                            schema: new OAS\Schema(type: "string", description: "The code of the voucher", example: "REB39M43HAMA")
                        ),
                        new OAS\Property(
                            property: "issuer",
                            schema: new OAS\Schema(type: "string", description: "The issuer of the voucher", example: "FLIXBUS")
                        ),
                        new OAS\Property(
                            property: "value",
                            schema: new OAS\Schema(description: "The value of the voucher in the specified currency", type: "number", format: "float", example: 58)
                        ),
                        new OAS\Property(
                            property: "currency",
                            schema: new OAS\Schema(type: "string", description: "The currency of the voucher", example: "EUR")
                        ),
                        new OAS\Property(
                            property: "expiration",
                            schema: new OAS\Schema(type: "integer", description: "The expiration of the voucher in epoch seconds", example: 1753912800)
                        )
                    ]
                )
            ),
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. The voucher was created.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Voucher")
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
        public function createVoucher(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::VoucherEdit);

            $code = $this->requireJsonBodyField($request, "code");
            $issuer = $this->requireJsonBodyField($request, "issuer");
            $value = $this->requireJsonBodyField($request, "value");
            $currency = $this->requireJsonBodyField($request, "currency");
            $expiration = $this->getJsonBodyField($request, "expiration");

            $mappedCurrency = ExpenseCurrency::from($currency);

            return $this->expenseService->createVoucher($code, $issuer, $value, $mappedCurrency, $expiration);
        }

        #[OAS\Operation\Get(
            path: "/vouchers",
            summary: "Retrieve a collection of vouchers",
            operationId: "listVouchers",
            tags: ["Vouchers"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of vouchers.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/Voucher")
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
        public function listVouchers(Request $request, Response $response, array $routeArguments) : mixed {  
            $this->requireRole($request, UserRole::VoucherRead);

            return $this->expenseService->getAllVouchers();
        }  

        #[OAS\Operation\Get(
            path: "/vouchers/{voucherId}",
            summary: "Retrieve a voucher with the specified identifier",
            operationId: "getVoucher",
            tags: ["Vouchers"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "voucherId",
                    in: "path",
                    required: true,
                    description: "The identifier of the voucher",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a voucher with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Voucher")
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
        public function getVoucher(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::VoucherRead);

            $voucherId = $this->requirePathArgument($routeArguments, "voucherId");
            
            $voucher = $this->expenseService->getVoucher($voucherId);
            if ($voucher === null) {
                throw new NotFoundException($voucherId);
            }

            return $voucher;
        }

        #[OAS\Operation\Patch(
            path: "/vouchers/{voucherId}",
            summary: "Update a voucher the specified identifier",
            operationId: "updateVoucher",
            tags: ["Vouchers"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    properties: [
                        new OAS\Property(
                            property: "value",
                            schema: new OAS\Schema(description: "The value of the voucher in the specified currency", type: "number", format: "float", example: 30)
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "voucherId",
                    in: "path",
                    required: true,
                    description: "The identifier of the voucher",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Updated a voucher with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Voucher")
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
        public function updateVoucher(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::VoucherEdit);

            $wasUpdated = false;

            $voucherId = $this->requirePathArgument($routeArguments, "voucherId");
            
            $newValue = $this->getJsonBodyField($request, "value");
            if ($newValue !== null) {
                $wasUpdated |= $this->expenseService->updateVoucherValue($voucherId, $newValue);
            }

            $voucher = $this->expenseService->getVoucher($voucherId);
            if ($voucher === null) {
                throw new NotFoundException($voucherId);
            }

            return $voucher;
        }

        #[OAS\Operation\Delete(
            path: "/vouchers/{voucherId}",
            summary: "Remove a voucher with the specified identifier",
            operationId: "removeVoucher",
            tags: ["Vouchers"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "voucherId",
                    in: "path",
                    required: true,
                    description: "The identifier of the voucher",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a voucher with the specified identifier."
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
        public function removeVoucher(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::VoucherEdit);

            $voucherId = $this->requirePathArgument($routeArguments, "voucherId");
            
            $wasRemoved = $this->expenseService->removeVoucher($voucherId);
            if (!$wasRemoved) {
                throw new NotFoundException($voucherId);
            }

            return null;
        }
    }
?>
