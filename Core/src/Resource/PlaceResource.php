<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use Common\Routing\NotFoundException;
    use Common\Service\Authentication\UserRole;
    use Core\Service\Highlight\HighlightService;
    use Core\Service\Highlight\HighlightTier;
    use Core\Service\Label\LabelService;
    use Core\Service\Note\NoteService;
    use Core\Service\Photo\PhotoService;
    use Core\Service\Place\Date;
    use Core\Service\Place\Place;
    use Core\Service\Place\PlaceIncludedEntity;
    use Core\Service\Place\PlaceService;
    use Core\Service\Place\PlaceSortingStrategy;
    use Core\Service\Place\PlaceType;
    use Core\Service\Place\SpecialPlaceType;
    use Monolog\Logger;
    use OpenApi\Spec as OAS;
    use Slim\App;
    use Slim\Psr7\Request;
    use Slim\Psr7\Response;

    #[OAS\Tag(name: "Places")]
    class PlaceResource extends AbstractResource {

        private readonly PlaceService $placeService;
        private readonly PhotoService $photoService;
        private readonly LabelService $labelService;
        private readonly NoteService $noteService;
        private readonly HighlightService $highlightService;
        private readonly Logger $logger;

        public function __construct(PlaceService $placeService, PhotoService $photoService, LabelService $labelService, NoteService $noteService, HighlightService $highlightService, Logger $logger) {
            $this->placeService = $placeService;
            $this->photoService = $photoService;
            $this->labelService = $labelService;
            $this->noteService = $noteService;
            $this->highlightService = $highlightService;
            $this->logger = $logger;
        }

        public static function register(App $app, PlaceService $placeService, PhotoService $photoService, LabelService $labelService, NoteService $noteService, HighlightService $highlightService, Logger $logger) : void {
            $resource = new self($placeService, $photoService, $labelService, $noteService, $highlightService, $logger);

            $app->group("/places", function($group) use($resource) {
                $group->post("", [$resource, "createPlace"]);
                $group->get("", [$resource, "listPlaces"]);
                $group->get("/{placeId}", [$resource, "getPlace"]);
                $group->patch("/{placeId}", [$resource, "updatePlace"]);
                $group->delete("/{placeId}", [$resource, "removePlace"]);
                $group->post("/{placeId}/labels", [$resource, "createPlaceLabel"]);
                $group->delete("/{placeId}/labels/{labelId}", [$resource, "removePlaceLabel"]);
                $group->post("/{placeId}/notes", [$resource, "createPlaceNote"]);
                $group->patch("/{placeId}/notes/{noteId}", [$resource, "updatePlaceNote"]);
                $group->delete("/{placeId}/notes/{noteId}", [$resource, "removePlaceNote"]);
                $group->post("/{placeId}/highlights", [$resource, "createPlaceHighlight"]);
                $group->post("/{placeId}/highlights/refresh", [$resource, "refreshPlaceHighlights"]);
                $group->delete("/{placeId}/highlights/{highlightId}", [$resource, "removePlaceHighlight"]);
                $group->post("/{placeId}/albums", [$resource, "createPlaceAlbum"]);
                $group->patch("/{placeId}/albums/{albumId}", [$resource, "updatePlaceAlbum"]);
                $group->post("/{placeId}/albums/{albumId}/refresh", [$resource, "refreshPlaceAlbum"]);
                $group->post("/{placeId}/albums/{albumId}/photos", [$resource, "createPlaceAlbumPhoto"]);
                $group->get("/{placeId}/albums/{albumId}/photos", [$resource, "listPlaceAlbumPhotos"]);
                $group->delete("/{placeId}/albums/{albumId}/photos/{photoId}", [$resource, "removePlaceAlbumPhoto"]);
            });
        }
        
        #[OAS\Operation\Post(
            path: "/places",
            summary: "Create a place",
            operationId: "createPlace",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "address",
                    in: "query",
                    required: true,
                    description: "The address of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "Vodičkova 25, 110 00 Prague 1, Czech Republic",
                ),
                new OAS\Parameter(
                    name: "type",
                    in: "query",
                    required: true,
                    description: "The type of the place",
                    schema: new OAS\Schema(ref: "#/components/schemas/SpecialPlaceType")
                )
            ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["name"],
                    properties: [
                        new OAS\Property(
                            property: "name",
                            schema: new OAS\Schema(description: "The name of the place", type: "string", example: "Prague")
                        )
                    ]
                )
            ),
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. The place was created.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Place")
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
        public function createPlace(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceEdit);
            $this->requireDefaultLanguageForFields($request, array("name"));

            $name = $this->requireJsonBodyField($request, "name");
            $address = $this->requireQueryParameter($request, "address");
            $type = $this->requireQueryParameter($request, "type");

            $mappedType = SpecialPlaceType::from($type);
            
            return match ($mappedType) {
                SpecialPlaceType::Permanent => $this->placeService->createPermanentPlace($name, $address),
                SpecialPlaceType::Candidate => $this->placeService->createCandidatePlace($name, $address)
            };
        }

        #[OAS\Operation\Get(
            path: "/places",
            summary: "Retrieve a collection of places",
            operationId: "listPlaces",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "year",
                    in: "query",
                    description: "The year of the places",
                    schema: new OAS\Schema(type: "integer"),
                    example: 2025
                ),
                new OAS\Parameter(
                    name: "tripId",
                    in: "query",
                    description: "The identifier of the trip of the places",
                    schema: new OAS\Schema(type: "string"),
                    example: "ed94e7ac-a1f7-41ba-b2bf-6e211504037c"
                ),
                new OAS\Parameter(
                    name: "categoryId",
                    in: "query",
                    description: "The identifier of the category of the places",
                    schema: new OAS\Schema(type: "string"),
                    example: "9ca296dd-55ac-4015-8ed3-5003402f1c74"
                ),
                new OAS\Parameter(
                    name: "labelId",
                    in: "query",
                    description: "The identifier of the label of the places",
                    schema: new OAS\Schema(type: "string"),
                    example: "ceb8f307-b2e5-4b1b-810c-eaf270e547a0"
                ),
                new OAS\Parameter(
                    name: "albumId",
                    in: "query",
                    description: "The identifier of the album of the places",
                    schema: new OAS\Schema(type: "string"),
                    example: "5d7bae2e-6530-403a-a668-bdbcbe5d8a81"
                ),
                new OAS\Parameter(
                    name: "photoId",
                    in: "query",
                    description: "The identifier of the photo of the places",
                    schema: new OAS\Schema(type: "string"),
                    example: "3f3afd99-f667-4cb4-aef1-b9d26d318a54"
                ),
                new OAS\Parameter(
                    name: "minStart",
                    in: "query",
                    description: "The minimum start date of the places in epoch seconds",
                    schema: new OAS\Schema(type: "integer", format: "int64"),
                    example: 1689786000
                ),
                new OAS\Parameter(
                    name: "maxEnd",
                    in: "query",
                    description: "The maximum end date of the places in epoch seconds",
                    schema: new OAS\Schema(type: "integer", format: "int64"),
                    example: 1689786000
                ),
                new OAS\Parameter(
                    name: "maxQuality",
                    in: "query",
                    description: "The maximum quality of the places",
                    schema: new OAS\Schema(type: "number", format: "float"),
                    example: 80
                ),
                new OAS\Parameter(
                    name: "type",
                    in: "query",
                    description: "The type of the place",
                    schema: new OAS\Schema(ref: "#/components/schemas/PlaceType")
                ),
                new OAS\Parameter(
                    name: "nearbyPlaces",
                    in: "query",
                    description: "The count of nearby places for each returned place",
                    schema: new OAS\Schema(type: "integer"),
                    example: 3
                ),
                new OAS\Parameter(
                    name: "limit",
                    in: "query",
                    description: "The limit of returned places",
                    schema: new OAS\Schema(type: "integer"),
                    example: 50
                ),
                new OAS\Parameter(
                    name: "include",
                    in: "query",
                    description: "The comma-separated list of included entities",
                    schema: new OAS\Schema(type: "string"),
                    example: "highlights,dates"
                ),
                new OAS\Parameter(
                    name: "sort",
                    in: "query",
                    description: "The sorting strategy of the places",
                    schema: new OAS\Schema(ref: "#/components/schemas/PlaceSortingStrategy"),
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of places.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/Place")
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
        public function listPlaces(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceRead);

            $year = $this->getQueryParameter($request, "year");
            $tripId = $this->getQueryParameter($request, "tripId");
            $categoryId = $this->getQueryParameter($request, "categoryId");
            $labelId = $this->getQueryParameter($request, "labelId");
            $albumId = $this->getQueryParameter($request, "albumId");
            $photoId = $this->getQueryParameter($request, "photoId");
            $minStart = $this->getQueryParameter($request, "minStart");
            $maxEnd = $this->getQueryParameter($request, "maxEnd");
            $maxQuality = $this->getQueryParameter($request, "maxQuality");
            $type = $this->getQueryParameter($request, "type") ?? PlaceType::Regular->value;
            $nearbyPlaces = $this->getQueryParameter($request, "nearbyPlaces");
            $limit = $this->getQueryParameter($request, "limit");
            $include = $this->getQueryParameter($request, "include") ?? "";
            $sort = $this->getQueryParameter($request, "sort") ?? PlaceSortingStrategy::OldestAscending->value;
            
            $requestedIncludes = array_map(fn($entity) => PlaceIncludedEntity::from($entity), array_filter(explode(",", $include)));
            $allowedIncludes = array_filter($requestedIncludes, function($entity) use(&$request) {
                $requiredRole = match ($entity) {
                    PlaceIncludedEntity::Categories => UserRole::PlaceCategoryRead,
                    PlaceIncludedEntity::Dates => UserRole::PlaceDateRead,
                    PlaceIncludedEntity::Highlights => UserRole::PlaceHighlightRead,
                    PlaceIncludedEntity::Labels => UserRole::PlaceLabelRead,
                    PlaceIncludedEntity::Notes => UserRole::PlaceNoteRead,
                    default => null
                };

                return $requiredRole === null || $this->hasRole($request, $requiredRole);
            });

            // TODO: Do not use the backing value, refactor the service code first.
            $mappedInclude = array_map(fn($include) => $include->value, $allowedIncludes);
            $mappedSort = PlaceSortingStrategy::from($sort);
            $mappedType = PlaceType::from($type);
           
            $places = match ($mappedType) {
                PlaceType::Regular => $this->placeService->getRegularPlaces($categoryId, $labelId, $tripId, $year, $albumId, $photoId, $maxQuality, $minStart, $maxEnd, $nearbyPlaces, $limit, $mappedInclude, $mappedSort),
                PlaceType::Candidate => $this->placeService->getCandidatePlaces($categoryId, $tripId, $labelId, $nearbyPlaces, $mappedInclude)
            };

            foreach ($places as &$place) {
                foreach ($place->getDates() as &$date) {
                    $this->filterDatePermissions($date, $request);
                }
            }

            return $places;
        }

        #[OAS\Operation\Get(
            path: "/places/{placeId}",
            summary: "Retrieve a place with the specified identifier",
            operationId: "getPlace",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "nearbyPlaces",
                    in: "query",
                    description: "The count of nearby places for the returned place",
                    schema: new OAS\Schema(type: "integer"),
                    example: 3
                ),
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a place with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Place")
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
        public function getPlace(Request $request, Response $response, array $routeArguments) : mixed {  
            $this->requireRole($request, UserRole::PlaceRead);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $nearbyPlaces = $this->getQueryParameter($request, "nearbyPlaces");

            return $this->filterPlacePermissions($this->doGetPlace($placeId, $nearbyPlaces), $request);
        }
        
        #[OAS\Operation\Patch(
            path: "/places/{placeId}",
            summary: "Update a place with the specified identifier",
            operationId: "updatePlace",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    properties: [
                        new OAS\Property(
                            property: "name",
                            schema: new OAS\Schema(description: "The name of the place", type: "string", example: "Prague")
                        ),
                        new OAS\Property(
                            property: "country",
                            schema: new OAS\Schema(description: "The country of the place", type: "string", example: "Czechia")
                        ),
                        new OAS\Property(
                            property: "latitude",
                            schema: new OAS\Schema(type: "number", format: "float", description: "The latitude of the place", example: 50.0755)
                        ),
                        new OAS\Property(
                            property: "longitude",
                            schema: new OAS\Schema(type: "number", format: "float", description: "The longitude of the place", example: 14.4378)
                        ),
                        new OAS\Property(
                            property: "excerpt",
                            schema: new OAS\Schema(type: "string", description: "The excerpt of the place", example: "Prague, the capital of the Czech Republic, is a city where medieval charm meets vibrant modern life. Known as the \"City of a Hundred Spires,\" it dazzles with its Gothic cathedrals, baroque palaces, and the fairytale-like Prague Castle towering above the Vltava River. Strolling across the historic Charles Bridge or wandering the cobblestone lanes of the Old Town, visitors find a mix of history, art, and lively cafés. With its rich culture and timeless beauty, Prague feels both grand and intimate, a city that leaves a lasting impression.")
                        ),
                        new OAS\Property(
                            property: "mainHighlight",
                            schema: new OAS\Schema(description: "The main highlight of the place", type: "object", required: ["id"], properties: [
                                new OAS\Property(
                                    property: "id",
                                    schema: new OAS\Schema(description: "The identifier of the main highlight of the place", type: "string", example: "f93c6a37-9151-4747-af7f-30eac920216e")
                                )
                            ])
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Updated a place with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Place")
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
        public function updatePlace(Request $request, Response $response, array $routeArguments) : mixed {           
            $this->requireRole($request, UserRole::PlaceEdit);
            $this->requireDefaultLanguageForFields($request, array("name", "country", "excerpt"));

            $wasUpdated = false;

            $placeId = $this->requirePathArgument($routeArguments, "placeId");

            $newName = $this->getJsonBodyField($request, "name");
            if ($newName !== null) {
                $wasUpdated |= $this->placeService->updatePlaceName($placeId, $newName);
            }

            $newCountry = $this->getJsonBodyField($request, "country");
            if ($newCountry !== null) {
                $wasUpdated |= $this->placeService->updatePlaceCountry($placeId, $newCountry);
            }

            $newLatitude = $this->getJsonBodyField($request, "latitude");
            $newLongitude = $this->getJsonBodyField($request, "longitude");
            if ($newLatitude !== null && $newLatitude !== null) {
                $wasUpdated |= $this->placeService->updatePlaceLocation($placeId, $newLatitude, $newLongitude);
            }

            if ($this->existsJsonBodyField($request, "excerpt")) {
                $newExcerpt = $this->getJsonBodyField($request, "excerpt");
                $wasUpdated |= $this->placeService->updatePlaceExcerpt($placeId, $newExcerpt);
            }                 
            
            $newMainHighlight = $this->getJsonBodyField($request, "mainHighlight");
            if ($newMainHighlight !== null && isset($newMainHighlight["id"])) {
                $wasUpdated |= $this->placeService->updatePlaceMainHighlight($placeId, $newMainHighlight["id"]);
            }      
            
            if (!$wasUpdated) {
                $this->logger->warning("The place with the identifier '{$placeId}' was not updated.");
            }

            return $this->filterPlacePermissions($this->doGetPlace($placeId), $request);
        }

        #[OAS\Operation\Delete(
            path: "/places/{placeId}",
            summary: "Remove a place with the specified identifier",
            operationId: "removePlace",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "type",
                    in: "query",
                    required: false,
                    description: "The type of the place. When omitted, the regular place is removed.",
                    schema: new OAS\Schema(ref: "#/components/schemas/SpecialPlaceType")
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a place with the specified identifier."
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
        public function removePlace(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceEdit);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $type = $this->getQueryParameter($request, "type");

            if ($type === null) {
                $wasRemoved = $this->placeService->removeRegularPlace($placeId);
            } 
            else {
                $mappedType = SpecialPlaceType::from($type);

                $wasRemoved = match ($mappedType) {
                    SpecialPlaceType::Permanent => $this->placeService->removePermanentPlace($placeId),
                    SpecialPlaceType::Candidate => $this->placeService->removeCandidatePlace($placeId)
                };
            }
            
            if (!$wasRemoved) {
                throw new NotFoundException($placeId);
            }

            return null;
        }  

        #[OAS\Operation\Post(
            path: "/places/{placeId}/notes",
            summary: "Create a note for a place with the specified identifier",
            operationId: "createPlaceNote",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["content"],
                    properties: [
                        new OAS\Property(
                            property: "content",
                            schema: new OAS\Schema(description: "The MD content of the note", type: "string", example: "**Lorem ipsum** dolor sit amet, consectetur adipiscing elit. Morbi fringilla sem sed nulla luctus iaculis. Cras rutrum turpis massa. Suspendisse.")
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Created a note for a place with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Note")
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
        public function createPlaceNote(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceNoteEdit);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $content = $this->requireJsonBodyField($request, "content");

            return $this->noteService->createPlaceNote($placeId, $content);
        }

        #[OAS\Operation\Patch(
            path: "/places/{placeId}/notes/{noteId}",
            summary: "Update a note for a place with the specified identifier",
            operationId: "updatePlaceNote",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    properties: [
                        new OAS\Property(
                            property: "content",
                            schema: new OAS\Schema(description: "The MD content of the note", type: "string", example: "**Lorem ipsum** dolor sit amet, consectetur adipiscing elit. Morbi fringilla sem sed nulla luctus iaculis. Cras rutrum turpis massa. Suspendisse.")
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "noteId",
                    in: "path",
                    required: true,
                    description: "The identifier of the note",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Updated a note for a place with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Place")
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
        public function updatePlaceNote(Request $request, Response $response, array $routeArguments) : mixed {           
            $this->requireRole($request, UserRole::PlaceNoteEdit);

            $wasUpdated = false;

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $noteId = $this->requirePathArgument($routeArguments, "noteId");

            $newContent = $this->getJsonBodyField($request, "content");
            if ($newContent !== null) {
                $wasUpdated |= $this->noteService->updateNoteContent($noteId, $newContent);
            }     
            
            if (!$wasUpdated) {
                $this->logger->warning("The note with the identifier '{$noteId}' was not updated.");
            }

            return $this->noteService->getPlaceNote($placeId, $noteId);
        }

        #[OAS\Operation\Delete(
            path: "/places/{placeId}/notes/{noteId}",
            summary: "Remove a note for a place with the specified identifier",
            operationId: "removePlaceNote",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "noteId",
                    in: "path",
                    required: true,
                    description: "The identifier of the note",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a note for a place with the specified identifier."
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
        public function removePlaceNote(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceNoteEdit);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $noteId = $this->requirePathArgument($routeArguments, "noteId");

            $wasRemoved = $this->noteService->removePlaceNote($placeId, $noteId);
            if (!$wasRemoved) {
                throw new NotFoundException($noteId);                
            }

            return null;
        }

        #[OAS\Operation\Post(
            path: "/places/{placeId}/highlights",
            summary: "Create a highlight for a place with the specified identifier",
            operationId: "createPlaceHighlight",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["photo"],
                    properties: [
                        new OAS\Property(
                            property: "photo",
                            schema: new OAS\Schema(description: "The photo representing the highlight", type: "object", required: ["id"], properties: [
                                new OAS\Property(
                                    property: "id",
                                    schema: new OAS\Schema(description: "The identifier of the photo representing the highlight", type: "string", example: "f93c6a37-9151-4747-af7f-30eac920216e")
                                )
                            ])
                        ),
                        new OAS\Property(
                            property: "tier",
                            schema: new OAS\Schema(description: "The highlight quality tier. Required when no highlight exists for the photo yet, ignored otherwise.", ref: "#/components/schemas/HighlightTier")
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Created a highlight for a place with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Highlight")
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
        public function createPlaceHighlight(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceHighlightEdit);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $photo = $this->requireJsonBodyField($request, "photo");
            if (!is_array($photo) || !isset($photo["id"])) {
                throw new \InvalidArgumentException("The required request body field 'photo.id' is missing.");
            }

            $tier = $this->getJsonBodyField($request, "tier");
            $mappedTier = $tier !== null ? HighlightTier::from($tier) : null;

            if ($mappedTier === null && empty($this->highlightService->getHighlightsByPhotoIds(array($photo["id"])))) {
                throw new \InvalidArgumentException("The tier is required when no highlight exists for the photo yet.");
            }

            return $this->highlightService->createPlaceHighlight($placeId, $photo["id"], $mappedTier);
        }

        #[OAS\Operation\Post(
            path: "/places/{placeId}/highlights/refresh",
            summary: "Refresh highlights for a place with the specified identifier",
            operationId: "refreshPlaceHighlights",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "count",
                    in: "query",
                    required: true,
                    description: "The count of highlights to select",
                    schema: new OAS\Schema(type: "integer"),
                    example: 15,
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Refreshed highlights for a place with the specified identifier.",
                    content: new OAS\MediaType\Json(
                        type: "array",
                        items: new OAS\Schema\Items(ref: "#/components/schemas/Highlight")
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
        public function refreshPlaceHighlights(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceHighlightEdit);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $count = $this->requireQueryParameter($request, "count");

            $this->placeService->refreshPlaceHighlights($placeId, $count);
            
            return $this->doGetPlace($placeId)?->getHighlights();
        }

        #[OAS\Operation\Delete(
            path: "/places/{placeId}/highlights/{highlightId}",
            summary: "Remove a highlight for a place with the specified identifier",
            operationId: "removePlaceHighlight",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "highlightId",
                    in: "path",
                    required: true,
                    description: "The identifier of the highlight",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a highlight for a place with the specified identifier."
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
        public function removePlaceHighlight(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceHighlightEdit);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $highlightId = $this->requirePathArgument($routeArguments, "highlightId");

            $wasRemoved = $this->highlightService->removePlaceHighlight($placeId, $highlightId);
            if (!$wasRemoved) {
                throw new NotFoundException($highlightId);                
            }

            return null;
        }

        #[OAS\Operation\Post(
            path: "/places/{placeId}/labels",
            summary: "Create a label for a place with the specified identifier",
            operationId: "createPlaceLabel",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["name"],
                    properties: [
                        new OAS\Property(
                            property: "name",
                            schema: new OAS\Schema(description: "The name of the label", type: "string", example: "City")
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Created a label for a place with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Label")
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
        public function createPlaceLabel(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceLabelEdit);
            $this->requireDefaultLanguageForFields($request, array("name"));

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $name = $this->requireJsonBodyField($request, "name");

            return $this->labelService->createLabel($placeId, $name);
        }

        #[OAS\Operation\Delete(
            path: "/places/{placeId}/labels/{labelId}",
            summary: "Remove a label for a place with the specified identifier",
            operationId: "removePlaceLabel",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "labelId",
                    in: "path",
                    required: true,
                    description: "The identifier of the label",
                    schema: new OAS\Schema(type: "string"),
                    example: "6846808f-b8d8-409c-bc78-97878b3a4446",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a label for a place with the specified identifier."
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
        public function removePlaceLabel(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceLabelEdit);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $labelId = $this->requirePathArgument($routeArguments, "labelId");

            $wasRemoved = $this->labelService->removeLabelForPlace($placeId, $labelId);
            if (!$wasRemoved) {
                throw new NotFoundException($labelId);                
            }

            return null;
        }

        #[OAS\Operation\Post(
            path: "/places/{placeId}/albums",
            summary: "Create an album for a place with the specified identifier",
            operationId: "createPlaceAlbum",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "timestamp",
                    in: "query",
                    required: true,
                    description: "The timestamp of the album in epoch seconds",
                    schema: new OAS\Schema(type: "integer"),
                    example: 1755714600
                )
            ],
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Created an album for a place with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Album")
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
        public function createPlaceAlbum(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceAlbumEdit);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $timestamp = $this->requireQueryParameter($request, "timestamp");

            $place = $this->doGetPlace($placeId);

            return $this->photoService->createAlbum($place->getPlaceIdentifier(), $timestamp);
        }

        #[OAS\Operation\Patch(
            path: "/places/{placeId}/albums/{albumId}",
            summary: "Update an album for a place with the specified identifier",
            operationId: "updatePlaceAlbum",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    properties: [
                        new OAS\Property(
                            property: "reviewed",
                            schema: new OAS\Schema(type: "boolean", description: "Whether the album has been reviewed or not", example: true)
                        )
                    ]
                )
            ),
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "albumId",
                    in: "path",
                    required: true,
                    description: "The identifier of the album",
                    schema: new OAS\Schema(type: "string"),
                    example: "95d623f3-5891-4de6-ba8b-fe3d8ba45e8d",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Updated an album for a place with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Album")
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
        public function updatePlaceAlbum(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceAlbumEdit);
            
            $wasUpdated = false;

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $albumId = $this->requirePathArgument($routeArguments, "albumId");
            
            $place = $this->doGetPlace($placeId);
            $album = $place->findAlbum($albumId);

            if ($album === null) {
                throw new NotFoundException($albumId);
            }

            $reviewed = $this->getJsonBodyField($request, "reviewed");
            if ($reviewed !== null) {
                if (boolval($reviewed) === true) {
                    $wasUpdated |= $this->photoService->updateAlbumReviewed($albumId);
                }
                else {
                    throw new \InvalidArgumentException("The request body field 'reviewed' cannot be 'false'.");
                }
            }
            
            if (!$wasUpdated) {
                $this->logger->warning("The album with the identifier '{$albumId}' was not updated.");
            }
            
            
            $place = $this->doGetPlace($placeId);
            return $place->findAlbum($albumId);
        }

        #[OAS\Operation\Post(
            path: "/places/{placeId}/albums/{albumId}/refresh",
            summary: "Refresh an album for a place with the specified identifier",
            operationId: "refreshPlaceAlbum",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "albumId",
                    in: "path",
                    required: true,
                    description: "The identifier of the album",
                    schema: new OAS\Schema(type: "string"),
                    example: "95d623f3-5891-4de6-ba8b-fe3d8ba45e8d",
                ),
                new OAS\Parameter(
                    name: "mainPhotoPosition",
                    in: "query",
                    description: "The position of the main photo of the album",
                    schema: new OAS\Schema(type: "integer"),
                    example: 15,
                ),
                new OAS\Parameter(
                    name: "batchId",
                    in: "query",
                    description: "The identifier of the batch to create photos for",
                    schema: new OAS\Schema(type: "string"),
                    example: "d451237a-b280-4902-8578-f12ef1a29499",
                ),
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Refreshed an album for a place with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Album")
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
        public function refreshPlaceAlbum(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceAlbumEdit);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $albumId = $this->requirePathArgument($routeArguments, "albumId");
            $mainPhotoPosition = $this->getQueryParameter($request, "mainPhotoPosition");
            $mainPhotoId = $this->getQueryParameter($request, "mainPhotoId");
            $batchId = $this->getQueryParameter($request, "batchId");

            $place = $this->doGetPlace($placeId);
            $album = $place->findAlbum($albumId);

            if ($album === null) {
                throw new NotFoundException($albumId);
            }

            $this->photoService->updateAlbum($albumId, $mainPhotoPosition ?? $mainPhotoId, $batchId);
            
            $place = $this->doGetPlace($placeId);
            return $place->findAlbum($albumId);
        }

        #[OAS\Operation\Post(
            path: "/places/{placeId}/albums/{albumId}/photos",
            summary: "Create a photo for an album for a place with the specified identifier",
            operationId: "createPlaceAlbumPhoto",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "albumId",
                    in: "path",
                    required: true,
                    description: "The identifier of the album",
                    schema: new OAS\Schema(type: "string"),
                    example: "95d623f3-5891-4de6-ba8b-fe3d8ba45e8d",
                )
            ],
            requestBody: new OAS\RequestBody(
                required: true,
                content: new OAS\MediaType\Json(
                    type: "object",
                    required: ["fileName", "data"],
                    properties: [
                        new OAS\Property(
                            property: "fileName",
                            schema: new OAS\Schema(type: "string", description: "The original name of the uploaded file", example: "DSC_0001.jpg")
                        ),
                        new OAS\Property(
                            property: "batchId",
                            schema: new OAS\Schema(type: "string", description: "The identifier for the current upload batch", example: "39e5816f-8d47-4545-ac1b-c42bcf6a3f13")
                        ),
                        new OAS\Property(
                            property: "expectedBatchSize",
                            schema: new OAS\Schema(type: "integer", description: "The total number of photos expected in the batch", example: 10)
                        ),
                        new OAS\Property(
                            property: "batchPosition",
                            schema: new OAS\Schema(type: "integer", description: "The zero-based index of the photo within the batch", example: 3)
                        ),
                        new OAS\Property(
                            property: "replacedPhotoId",
                            schema: new OAS\Schema(type: "string", description: "The ID of the photo being replaced. May be combined with the batch fields to replace a photo as a part of a batch.", example: "87122d18-1ab1-4d2a-8340-858b94dbb76e")
                        ),
                        new OAS\Property(
                            property: "data",
                            schema: new OAS\Schema(type: "string", description: "The Base64-encoded data representing the photo", example: "kMuvQKDPessd0F9iA92L4zYs9kXWD16RArp3IbMxTaTdW8avf6ajPwTeUvpRSibB")
                        )
                    ]
                )
            ),
            responses: [
                new OAS\Response(
                    response: 201,
                    description: "Success. Create a photo for an album for a place with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/PendingPhoto")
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
        public function createPlaceAlbumPhoto(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceAlbumEdit);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $albumId = $this->requirePathArgument($routeArguments, "albumId");

            $fileName = $this->requireJsonBodyField($request, "fileName");
            $data = $this->requireJsonBodyField($request, "data");
            $batchId = $this->getJsonBodyField($request, "batchId");
            $expectedBatchSize = $this->getJsonBodyField($request, "expectedBatchSize");
            $batchPosition = $this->getJsonBodyField($request, "batchPosition");
            $replacedPhotoId = $this->getJsonBodyField($request, "replacedPhotoId");
            
            $place = $this->doGetPlace($placeId);
            $album = $place->findAlbum($albumId);

            if ($album === null) {
                throw new NotFoundException($albumId);
            }

            if ($batchId !== null && $expectedBatchSize !== null && $batchPosition !== null) {
                return $this->photoService->uploadPhoto($fileName, $albumId, $batchId, $expectedBatchSize, $batchPosition, $data, $replacedPhotoId);
            }
            if ($replacedPhotoId !== null) {
                return $this->photoService->replacePhoto($fileName, $albumId, $replacedPhotoId, $data);
            }

            throw new \InvalidArgumentException("The request body fields combination is incorrect.");
        }

        #[OAS\Operation\Get(
            path: "/places/{placeId}/albums/{albumId}/photos",
            summary: "Retrieve a collection of photos for an album for a place with the specified identifier",
            operationId: "listPlaceAlbumPhotos",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "albumId",
                    in: "path",
                    required: true,
                    description: "The identifier of the album",
                    schema: new OAS\Schema(type: "string"),
                    example: "95d623f3-5891-4de6-ba8b-fe3d8ba45e8d",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 200,
                    description: "Success. Retrieved a collection of photos for an album for a place with the specified identifier.",
                    content: new OAS\MediaType\Json(ref: "#/components/schemas/Photo")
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
        public function listPlaceAlbumPhotos(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceAlbumRead);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $albumId = $this->requirePathArgument($routeArguments, "albumId");
            
            $place = $this->doGetPlace($placeId);
            $album = $place->findAlbum($albumId);

            if ($album === null) {
                throw new NotFoundException($albumId);
            }

            return $this->photoService->getPhotosForAlbum($albumId);
        }

        #[OAS\Operation\Delete(
            path: "/places/{placeId}/albums/{albumId}/photos/{photoId}",
            summary: "Remove a photo for an album for a place with the specified identifier",
            operationId: "removePlaceAlbumPhoto",
            tags: ["Places"],
            security: [ new OAS\Security\Requirement(scheme: "bearerAuth") ],
            parameters: [
                new OAS\Parameter(
                    name: "placeId",
                    in: "path",
                    required: true,
                    description: "The identifier of the place",
                    schema: new OAS\Schema(type: "string"),
                    example: "80e193aa-8d74-4ff6-af1a-91cc2d6cef8a",
                ),
                new OAS\Parameter(
                    name: "albumId",
                    in: "path",
                    required: true,
                    description: "The identifier of the album",
                    schema: new OAS\Schema(type: "string"),
                    example: "95d623f3-5891-4de6-ba8b-fe3d8ba45e8d",
                ),
                new OAS\Parameter(
                    name: "photoId",
                    in: "path",
                    required: true,
                    description: "The identifier of the photo",
                    schema: new OAS\Schema(type: "string"),
                    example: "87122d18-1ab1-4d2a-8340-858b94dbb76e",
                )
            ],
            responses: [
                new OAS\Response(
                    response: 204,
                    description: "Success. Removed a photo for an album for a place with the specified identifier."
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
        public function removePlaceAlbumPhoto(Request $request, Response $response, array $routeArguments) : mixed {
            $this->requireRole($request, UserRole::PlaceAlbumEdit);

            $placeId = $this->requirePathArgument($routeArguments, "placeId");
            $albumId = $this->requirePathArgument($routeArguments, "albumId");
            $photoId = $this->requirePathArgument($routeArguments, "photoId");

            $place = $this->doGetPlace($placeId);
            $album = $place->findAlbum($albumId);

            if ($album === null) {
                throw new NotFoundException($albumId);
            }

            if ($this->photoService->getAlbumForPhotoId($photoId)?->getId() !== $albumId) {
                throw new NotFoundException($photoId);
            }

            $this->photoService->trashPhoto($albumId, $photoId);

            return null;
        }

        private function doGetPlace(string $placeId, ?int $nearbyPlaces = null) : Place {            
            $place = $this->placeService->getRegularPlace($placeId, $nearbyPlaces);
            if ($place !== null) {
                return $place;
            }
            
            $place = $this->placeService->getCandidatePlace($placeId, $nearbyPlaces);
            if ($place !== null) {
                return $place;
            }

            throw new NotFoundException($placeId);
        }

        private function filterPlacePermissions(Place $place, Request $request) : Place {
            if (!$this->hasRole($request, UserRole::PlaceCategoryRead)) {
                $place->resetCategories();
            }
            if (!$this->hasRole($request, UserRole::PlaceHighlightRead)) {
                $place->resetHighlights();
            }
            if (!$this->hasRole($request, UserRole::PlaceLabelRead)) {
                $place->resetLabels();
            }
            if (!$this->hasRole($request, UserRole::PlaceNoteRead)) {
                $place->resetNotes();
            }
            if (!$this->hasRole($request, UserRole::PlaceDateRead)) {
                $place->resetDates();
            }
            else {
                foreach ($place->getDates() as &$date) {
                    $this->filterDatePermissions($date, $request);
                }
            }
            return $place;
        }

        private function filterDatePermissions(Date $date, Request $request) : Date {
            if (!$this->hasRole($request, UserRole::TripRead)) {
                $date->resetTrip();
            }
            if (!$this->hasRole($request, UserRole::PlaceAlbumRead)) {
                $date->resetAlbum();
            }
            return $date;
        }
    }
?>
