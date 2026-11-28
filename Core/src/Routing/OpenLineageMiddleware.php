<?php
    namespace Core\Routing;

    use Core\OpenLineage\OpenLineageEventManager;
    use Psr\Http\Message\ResponseInterface;
    use Psr\Http\Message\ServerRequestInterface;
    use Psr\Http\Server\MiddlewareInterface;
    use Psr\Http\Server\RequestHandlerInterface;

    class OpenLineageMiddleware implements MiddlewareInterface {

        private const OPENLINEAGE_JOB_TYPE = "API_ENDPOINT";

        private readonly ?OpenLineageEventManager $openLineageEventManager;

        public function __construct(?OpenLineageEventManager $openLineageEventManager) {
            $this->openLineageEventManager = $openLineageEventManager;
        }

        public function process(ServerRequestInterface $request, RequestHandlerInterface $handler) : ResponseInterface {
            $this->openLineageEventManager?->initializeEvent(ltrim($request->getUri()->getPath(), "/"), self::OPENLINEAGE_JOB_TYPE);
            $response = $handler->handle($request);
            $this->openLineageEventManager?->publishCurrentEventAsync();
            return $response;
        }
    }
?>