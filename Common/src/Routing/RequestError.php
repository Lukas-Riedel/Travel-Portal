<?php
    namespace Common\Routing;

    use OpenApi\Spec as OAS;

    #[OAS\Schema(
        component: "RequestError",
        type: "object",
        description: "A class representing a request error",
        required: ["code", "type", "message", "path"],
        properties: [
            new OAS\Property(
                property: "code",
                schema: new OAS\Schema(type: "integer", description: "The HTTP status code of the request", example: 401)
            ),
            new OAS\Property(
                property: "type",
                schema: new OAS\Schema(type: "string", description: "The type of the error", example: "AuthenticationException")
            ),
            new OAS\Property(
                property: "message",
                schema: new OAS\Schema(type: "string", description: "The human-readable message describing the error", example: "The access token expired at 2025-08-02T18:08:35.269Z.")
            ),
            new OAS\Property(
                property: "path",
                schema: new OAS\Schema(type: "string", description: "The path where the error occurred", example: "/configuration")
            ),
        ]
    )]
    class RequestError implements \JsonSerializable {
        
        private readonly int $code;
        private readonly string $type;
        private readonly string $message;
        private readonly string $path;

        public function __construct(int $code, string $type, string $message, string $path) {
            $this->code = $code;
            $this->type = $type;
            $this->message = $message;
            $this->path = $path;
        }

        public function getCode() : int {
            return $this->code;
        }

        public function getType() : string {
            return $this->type;
        }

        public function getMessage() : string {
            return $this->message;
        }

        public function getPath() : string {
            return $this->path;
        }        

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
