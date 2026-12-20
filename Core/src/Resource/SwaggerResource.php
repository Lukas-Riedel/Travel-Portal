<?php
    namespace Core\Resource;

    use Common\Resource\AbstractResource;
    use OpenApi\Builder;
    use OpenApi\Spec\Server;
    use Psr\Http\Message\ResponseInterface;
    use Psr\Http\Message\ServerRequestInterface;
    use Slim\App;
    use Slim\Handlers\Strategies\RequestResponse;

    class SwaggerResource extends AbstractResource {

        public static function register(App $app, string $coreBaseUrl) : void {
            $app->get("/swagger/swagger.json", function(ServerRequestInterface $request, ResponseInterface $response) use(&$coreBaseUrl) {
                $sources = array(
                    __DIR__ . "/../Resource/",
                    __DIR__ . "/../Client/",
                    __DIR__ . "/../Service/",
                    __DIR__ . "/../OpenAPI/",
                    __DIR__ . "/../Routing/",
                    __DIR__ . "/../../vendor/lriedel/common/src/Resource/",
                    __DIR__ . "/../../vendor/lriedel/common/src/Service/",
                    __DIR__ . "/../../vendor/lriedel/common/src/Routing/"
                );
                $result = (new Builder())
                    ->addSource($sources)
                    ->withAugmenters(function($augmenters) {
                        $augmenters->configure(array("cleanup" => array("enabled" => false)));
                    })
                    ->withSpecification(function($specification) use($coreBaseUrl) {
                        $specification->servers = array(new Server(url: $coreBaseUrl));
                    })
                    ->build();
                $response->getBody()->write($result->toJson());
                return $response->withHeader("Content-Type", "application/json");
            })->setInvocationStrategy(new RequestResponse());
        }
    }
?>
