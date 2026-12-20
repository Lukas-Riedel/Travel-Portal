<?php
    namespace Core\OpenAPI;

    use OpenApi\Spec as OAS;

    #[OAS\Info(
        title: "Core API",
        version: "1.0.0"
    )]
    #[OAS\Security\Scheme(
        securityScheme: "bearerAuth",
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT"
    )]
    class OpenAPIInfo {
        // Intentionally empty.
    }
?>
