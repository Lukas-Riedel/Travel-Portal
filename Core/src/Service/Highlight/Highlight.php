<?php
    namespace Core\Service\Highlight;

    use Core\Service\Photo\Photo;
    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "Highlight",
        type: "object",
        description: "A class representing a highlight",
        required: ["id", "url", "photo", "tier"],
        properties: [
            new OAS\Property(
                property: "id",
                schema: new OAS\Schema(type: "string", description: "The unique identifier of the highlight", example: "c799fd70-cbc1-4624-992f-a3c740706f8a")
            ),
            new OAS\Property(
                property: "url",
                schema: new OAS\Schema(description: "The URLs of the highlight", ref: "#/components/schemas/HighlightUrl")
            ),
            new OAS\Property(
                property: "photo",
                schema: new OAS\Schema(description: "The highlighted photo", ref: "#/components/schemas/Photo")
            ),
            new OAS\Property(
                property: "tier",
                schema: new OAS\Schema(description: "The quality tier of the highlight", ref: "#/components/schemas/HighlightTier")
            )
        ]
    )]
    class Highlight implements \JsonSerializable {  
              
        private readonly string $id;
        private readonly HighlightUrl $url;
        private readonly Photo $photo;
        private readonly HighlightTier $tier;

        public function __construct(string $id, ?string $thumbnailUrl, ?string $fullUrl, string $photoId, ?string $photoPermalink,
            ?string $camera, ?float $focalLength, ?float $aperture, ?float $shutterSpeed, ?int $iso, HighlightTier $tier, ?int $timestamp) {
            $this->id = $id;
            $this->url = new HighlightUrl($thumbnailUrl, $fullUrl);
            $this->photo = new Photo($photoId, fn() => $fullUrl, $photoPermalink === null ? $fullUrl : $photoPermalink, $camera,
                $focalLength, $aperture, $shutterSpeed, $iso, $timestamp);
            $this->tier = $tier;
        }

        public function getId() : string {
            return $this->id;
        }

        public function getUrl() : HighlightUrl {
            return $this->url;
        }

        public function getPhoto() : Photo {
            return $this->photo;
        }

        public function getTier() : HighlightTier {
            return $this->tier;
        }

        public function getQuality() : float {
            return $this->tier->getQuality();
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
