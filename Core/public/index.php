<?php
    use Common\Routing\AuthenticationMiddleware;
    use Common\Routing\CorsMiddleware;
    use Common\Routing\ErrorHandlingMiddleware;
    use Common\Routing\JsonInvocationStrategy;
    use Common\Routing\LanguageMiddleware;
    use Common\Routing\LoggingMiddleware;
    use Common\Routing\RequestError;
    use Core\Routing\AuthorizationMiddleware;
    use Core\Routing\OpenLineageMiddleware;
    use Psr\Http\Message\ResponseInterface;
    use Psr\Http\Message\ServerRequestInterface;
    use Slim\Factory\AppFactory;
    use Slim\Handlers\Strategies\RequestResponse;

    require_once(__DIR__ . "/../src/bootstrap.php");

    $basePath = parse_url(getenv("CORE_BASE_URL"))["path"] ?? "";
    $whitelistedPaths = array("/swagger", "/events/webhook", "/management/liveness", "/management/readiness");

    $app = AppFactory::create();
    $app->getRouteCollector()->setDefaultInvocationStrategy(new JsonInvocationStrategy($responseTranslator));
    $app->setBasePath($basePath);

    $app->add(new AuthorizationMiddleware($authenticationService, $basePath, $whitelistedPaths));
    $app->add(new AuthenticationMiddleware($commonAuthenticationService, $basePath, $whitelistedPaths));
    $app->addRoutingMiddleware();
    $app->add(new LoggingMiddleware($loggingContext, $logger));
    $app->addBodyParsingMiddleware();
    $app->add(new ErrorHandlingMiddleware($logger));
    $app->add(new OpenLineageMiddleware($openLineageEventManager));
    $app->add(new LanguageMiddleware(array_filter(explode(",", getenv("SUPPORTED_LANGUAGES"))), getenv("DEFAULT_LANGUAGE")));
    $app->add(new CorsMiddleware(explode(",", getenv("ALLOWED_REQUEST_ORIGINS"))));

    (require_once(__DIR__ . "/../src/routes.php"))($app, getenv("APP_NAME"), getenv("VERSION_TAG"), getenv("CORE_BASE_URL"));

    $app->any("/{path:.*}", function(ServerRequestInterface $request, ResponseInterface $response, array $routeArguments) use(&$basePath) {
        $acceptHeader = $request->getHeaderLine("Accept");
        if (str_contains($acceptHeader, "text/html")) {
            return $response
                ->withStatus(302)
                ->withHeader("Location", $basePath. "/swagger");
        }

        $error = new RequestError(404, "RouteNotFoundException",
            "The resource '" . $request->getUri()->getPath() . "' does not exist.",
            $request->getUri()->getPath());
        $response->getBody()->write(json_encode($error));

        return $response
            ->withStatus($error->getCode())
            ->withHeader("Content-Type", "application/json");
    })->setInvocationStrategy(new RequestResponse());

    $app->run();
?>