<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Device\DeviceService;
    use Core\Service\Device\DeviceType;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Devices")]
    class DeviceResource extends AbstractResource {

        private readonly DeviceService $deviceService;

        public function __construct(DeviceService $deviceService,) {
            $this->deviceService = $deviceService;
        }

        public static function register(App $app, DeviceService $deviceService) : void {
            $resource = new self($deviceService);

            $app->group("/devices", function($group) use($resource) {
                $group->post("", [$resource, "createDevice"]);
                $group->get("", [$resource, "listDevices"]);
            });
        }
        
        #[OAS\Operation\Post(
            path: "/devices",
            summary: "Create a device",
            operationId: "createDevice",
            tags: ["Devices"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["id", "type", "name", "token"],
                    properties: [
                        new OAS\Property(
                            property: "id",
                            schema: new OAS\Schema(description: "The device-generated identifier of the device", type: "string", example: "8f3b0c9a-5cfa-4d47-bf5e-8e8f9f3a1a2b")
                        ),
                        new OAS\Property(
                            property: "type",
                            schema: new OAS\Schema(ref: "#/components/schemas/DeviceType")
                        ),
                        new OAS\Property(
                            property: "name",
                            schema: new OAS\Schema(description: "The name of the device", type: "string", example: "DESKTOP-PC")
                        ),
                        new OAS\Property(
                            property: "data",
                            schema: new OAS\Schema(description: "The data of the device", type: "object", additionalProperties: true, example: [
                                "fcmToken" => "fcm-1234567890"
                            ])
                        ),
                        new OAS\Property(
                            property: "language",
                            schema: new OAS\Schema(description: "The language of the device", type: "string", example: "cs")
                        )
                    ]
                )
            ),
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. The device was created.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Device")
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
        public function createDevice(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::DeviceEdit);

            $deviceId = $this->requireJsonBodyField($request, "id");
            $deviceType = $this->requireJsonBodyField($request, "type");
            $deviceName = $this->requireJsonBodyField($request, "name");
            $deviceData = $this->getJsonBodyField($request, "data");
            $deviceLanguage = $this->getJsonBodyField($request, "language");
            $userId = $this->getUserInfo($request)->getUserId();

            $mappedType = DeviceType::from($deviceType);
            
            return $this->deviceService->registerOrUpdateDevice($deviceId, $mappedType, $deviceName, $deviceData, $userId, $deviceLanguage);
        }

        #[OAS\Operation\Get(
            path: "/devices",
            summary: "Retrieve a collection of devices",
            operationId: "listDevices",
            tags: ["Devices"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "type",
                    in: "query",
                    description: "The type of the devices",
                    schema: new OAS\Schema(ref: "#/components/schemas/DeviceType"),
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of devices.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/Device")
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
                )
            ]
        )]
        public function listDevices(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::DeviceRead);

            $type = $this->getQueryParameter($request, "type");

            $mappedType = $type === null ? null : DeviceType::from($type);
            
            return $this->deviceService->getDevices($mappedType, null);
        }
    }
?>
