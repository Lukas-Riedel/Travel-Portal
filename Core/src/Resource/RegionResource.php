<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Category\CategoryCategory;
    use Core\Service\Category\CategoryService;
    use Core\Service\Category\CompositeRegion;
    use Core\Service\Category\GeographicalRegion;
    use Core\Service\Category\RegionType;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Regions")]
    class RegionResource extends AbstractResource {

        private readonly CategoryService $categoryService;

        public function __construct(CategoryService $categoryService) {
            $this->categoryService = $categoryService;
        }

        public static function register(App $app, CategoryService $categoryService) : void {
            $resource = new self($categoryService);

            $app->group("/regions", function($group) use($resource) {
                $group->post("", [$resource, "createRegion"]);
                $group->get("", [$resource, "listRegions"]);
            });
        }
        
        #[OAS\Operation\Post(
            path: "/regions",
            summary: "Create a region",
            operationId: "createRegion",
            tags: ["Regions"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "type",
                    in: "query",
                    required: true,
                    description: "The type of the region",
                    schema: new OAS\Schema(ref: "#/components/schemas/RegionType"),
                    example: "geographical"
                ),
                new OAS\Parameter(
                    name: "overwrite",
                    in: "query",
                    description: "Whether the region should be overwritten (if exists) or not",
                    schema: new OAS\Schema(type: "boolean")
                )
            ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["category"],
                    properties: [
                        new OAS\Property(
                            property: "category",
                            schema: new OAS\Schema(description: "The category of the region", type: "object", required: ["name", "category"], properties: [
                                new OAS\Property(
                                    property: "name",
                                    schema: new OAS\Schema(description: "The name of the category", type: "string", example: "Europe")
                                ),
                                new OAS\Property(
                                    property: "category",
                                    schema: new OAS\Schema(description: "The category of the category", ref: "#/components/schemas/CategoryCategory")
                                )
                            ])
                        ),
                        new OAS\Property(
                            property: "countryCategory",
                            schema: new OAS\Schema(description: "The country category of the region", type: "object", properties: [
                                new OAS\Property(
                                    property: "name",
                                    schema: new OAS\Schema(description: "The name of the country category", type: "string", example: "Europe")
                                )
                            ])
                        ),
                        new OAS\Property(
                            property: "radius",
                            schema: new OAS\Schema(type: "integer", description: "The radius of the geographical region in kilometers (required for geographical regions and geographical extension regions)", example: 5)
                        ),
                        new OAS\Property(
                            property: "geoJson",
                            schema: new OAS\Schema(type: "object", description: "The GeoJSON object defining the shape of the geographical region (required for geographical regions and geographical extension regions)", example: '{"type":"Polygon","coordinates":[[[14.4,50.0],[14.5,50.0],[14.5,50.1],[14.4,50.1],[14.4,50.0]]]}')
                        ),
                        new OAS\Property(
                            property: "includedCategories",
                            schema: new OAS\Schema(type: "array", items: new OAS\Schema\Items(
                                type: "object",
                                properties: [
                                    new OAS\Property(property: "name", schema: new OAS\Schema(type: "string", example: "Eastern Europe"))
                                ]
                            ), description: "The list of included categories (required for composite regions)"),
                        ),
                        new OAS\Property(
                            property: "excludedCategories",
                            schema: new OAS\Schema(type: "array", items: new OAS\Schema\Items(
                                type: "object",
                                properties: [
                                    new OAS\Property(property: "name", schema: new OAS\Schema(type: "string", example: "Czech Republic"))
                                ]
                            ), description: "The list of excluded categories (required for composite regions)"),
                        )
                    ]
                )
            ),
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. The region was created.",
                    content: new OAS\MediaType\Json(
                        schema: new OAS\Schema(oneOf: [
                            new OAS\Schema(ref: "#/components/schemas/GeographicalRegion"),
                            new OAS\Schema(ref: "#/components/schemas/CompositeRegion"),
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
                )
            ]
        )]
        public function createRegion(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::RegionEdit);
            $this->requireDefaultLanguageForFields($request, array("category", "countryCategory", "includedCategories", "excludedCategories"));

            $category = $this->requireJsonBodyField($request, "category");
            
            if (!isset($category["name"])) {
                throw new \InvalidArgumentException("The required request body field 'category.name' is missing.");
            }
            $name = $category["name"];

            if (!isset($category["category"])) {
                throw new \InvalidArgumentException("The required request body field 'category.category' is missing.");
            }
            $categoryCategory = CategoryCategory::from($category["category"]);        
            
            $overwrite = $this->getQueryParameter($request, "overwrite") ?? false;
            $regionType = RegionType::from($this->requireQueryParameter($request, "type"));

            return match ($regionType) {
                RegionType::Geographical => $this->handleCreateGeographicalRegion($request, $name, $categoryCategory, $overwrite),
                RegionType::GeographicalExtension => $this->handleCreateGeographicalExtensionRegion($request, $name, $categoryCategory),
                RegionType::Composite => $this->handleCreateCompositeRegion($request, $name, $categoryCategory, $overwrite)
            };
        }

        #[OAS\Operation\Get(
            path: "/regions",
            summary: "Retrieve a collection of regions",
            operationId: "listRegions",
            tags: ["Regions"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "name",
                    in: "query",
                    description: "The name of the region",
                    schema: new OAS\Schema(type: "string"),
                    example: "Czechia"
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of regions.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(oneOf: [
                            new OAS\Schema(ref: "#/components/schemas/GeographicalRegion"),
                            new OAS\Schema(ref: "#/components/schemas/CompositeRegion"),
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
                )
            ]
        )]
        public function listRegions(Request $request, Response $response, array $routeArguments) : mixed {  
            $this->requireRole($request, UserRole::RegionRead);

            $name = $this->getQueryParameter($request, "name");
            
            return $this->categoryService->getRegions($name);
        }

        private function handleCreateGeographicalRegion(Request $request, string $name, CategoryCategory $category, bool $overwrite) : GeographicalRegion {
            $countryCategory = $this->getJsonBodyField($request, "countryCategory");
            $country = is_array($countryCategory) ? ($countryCategory["name"] ?? null) : null;

            $radius = $this->getJsonBodyField($request, "radius") ?? 0;
            $geoJson = $this->requireJsonBodyField($request, "geoJson");
            
            return $this->categoryService->createGeographicalRegion($name, $country, $category, $radius, $geoJson, $overwrite);
        }

        private function handleCreateGeographicalExtensionRegion(Request $request, string $name, CategoryCategory $category) : GeographicalRegion {
            $countryCategory = $this->getJsonBodyField($request, "countryCategory");
            $country = is_array($countryCategory) ? ($countryCategory["name"] ?? null) : null;

            $radius = $this->getJsonBodyField($request, "radius") ?? 0;
            $geoJson = $this->requireJsonBodyField($request, "geoJson");
            
            return $this->categoryService->createGeographicalRegionExtensionRegion($name, $country, $category, $radius, $geoJson);
        }

        private function handleCreateCompositeRegion(Request $request, string $name, CategoryCategory $category, bool $overwrite) : CompositeRegion {
            $includedCategories = array_map(function($category) {
                if (!isset($category["name"])) {
                    throw new \InvalidArgumentException("The required request body field 'includedCategories.name' is missing.");
                }
                return $category["name"];
            }, $this->requireJsonBodyField($request, "includedCategories"));
            
            $excludedCategories = array_map(function($category) {
                if (!isset($category["name"])) {
                    throw new \InvalidArgumentException("The required request body field 'excludedCategories.name' is missing.");
                }
                return $category["name"];
            }, $this->getJsonBodyField($request, "excludedCategories") ?? array());
            
            return $this->categoryService->createCompositeRegion($name, $category, $includedCategories, $excludedCategories, $overwrite);
        }
    }
?>
