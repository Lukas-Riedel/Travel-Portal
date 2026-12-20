<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Routing\NotFoundException;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Document\DocumentService;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Documents")]
    class DocumentResource extends AbstractResource {
        
        private readonly DocumentService $documentService;

        public function __construct(DocumentService $documentService) {
            $this->documentService = $documentService;
        }

        public static function register(App $app, DocumentService $documentService) : void {
            $resource = new self($documentService);

            $app->group("/documents", function($group) use($resource) {
                $group->post("", [$resource, "createDocument"]);
                $group->get("", [$resource, "listDocuments"]);
                $group->get("/{documentId}", [$resource, "getDocument"]);
                $group->delete("/{documentId}", [$resource, "removeDocument"]);
            });
        }
        
        #[OAS\Operation\Post(
            path: "/documents",
            summary: "Create a document",
            operationId: "createDocument",
            tags: ["Documents"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: [ "name", "code", "issuer" ],
                    properties: [
                        new OAS\Property(
                            property: "name",
                            schema: new OAS\Schema(type: "string", description: "The name of the document", example: "EEA ID Card")
                        ),
                        new OAS\Property(
                            property: "code",
                            schema: new OAS\Schema(type: "string", description: "The code of the document", example: "203432977")
                        ),
                        new OAS\Property(
                            property: "issuer",
                            schema: new OAS\Schema(type: "string", description: "The issuer of the document", example: "Prague 4")
                        ),
                        new OAS\Property(
                            property: "expiration",
                            schema: new OAS\Schema(type: "integer", description: "The expiration of the document in epoch seconds", example: 1753912800)
                        )
                    ]
                )
            ),
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. The document was created.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Document")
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
        public function createDocument(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::DocumentEdit);

            $name = $this->requireJsonBodyField($request, "name");
            $code = $this->requireJsonBodyField($request, "code");
            $issuer = $this->requireJsonBodyField($request, "issuer");
            $expiration = $this->getJsonBodyField($request, "expiration");

            return $this->documentService->createDocument($name, $code, $issuer, $expiration);
        }

        #[OAS\Operation\Get(
            path: "/documents",
            summary: "Retrieve a collection of documents",
            operationId: "listDocuments",
            tags: ["Documents"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of documents.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/Document")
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
        public function listDocuments(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::DocumentRead);

            return $this->documentService->getAllDocuments();
        }  

        #[OAS\Operation\Get(
            path: "/documents/{documentId}",
            summary: "Retrieve a document with the specified identifier",
            operationId: "getDocument",
            tags: ["Documents"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "documentId",
                    in: "path",
                    required: true,
                    description: "The identifier of the document",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a document with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Document")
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
        public function getDocument(Request $request, Response $response, array $routeArguments) : mixed {  
            $this->requireRole($request, UserRole::DocumentRead);

            $documentId = $this->requirePathArgument($routeArguments, "documentId");
            
            $document = $this->documentService->getDocument($documentId);
            if ($document === null) {
                throw new NotFoundException($documentId);
            }

            return $document;
        }

        #[OAS\Operation\Delete(
            path: "/documents/{documentId}",
            summary: "Remove a document with the specified identifier",
            operationId: "removeDocument",
            tags: ["Documents"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "documentId",
                    in: "path",
                    required: true,
                    description: "The identifier of the document",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a document with the specified identifier."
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
        public function removeDocument(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::DocumentEdit);

            $documentId = $this->requirePathArgument($routeArguments, "documentId");
            
            $wasRemoved = $this->documentService->removeDocument($documentId);
            if (!$wasRemoved) {
                throw new NotFoundException($documentId);
            }

            return null;
        }
    }
?>
