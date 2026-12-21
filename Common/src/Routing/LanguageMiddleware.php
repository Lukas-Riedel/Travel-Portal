<?php
    namespace Common\Routing;

    use Common\CommonConstants;
    use Psr\Http\Message\ResponseInterface;
    use Psr\Http\Message\ServerRequestInterface;
    use Psr\Http\Server\MiddlewareInterface;
    use Psr\Http\Server\RequestHandlerInterface;

    class LanguageMiddleware implements MiddlewareInterface {

        private const ACCEPT_LANGUAGE_HEADER = "Accept-Language";
        private const QUALITY_PATTERN = "/^q\s*=\s*([0-9.]+)$/i";

        private readonly array $supportedLanguages;
        private readonly string $defaultLanguage;

        public function __construct(array $supportedLanguages, string $defaultLanguage) {
            $this->supportedLanguages = $supportedLanguages;
            $this->defaultLanguage = $defaultLanguage;
        }

        public function process(ServerRequestInterface $request, RequestHandlerInterface $handler) : ResponseInterface {
            $language = $this->resolveLanguage($request->getHeaderLine(self::ACCEPT_LANGUAGE_HEADER));
            $response = $handler->handle($request
                ->withAttribute(CommonConstants::LANGUAGE_ATTRIBUTE_KEY, $language)
                ->withAttribute(CommonConstants::DEFAULT_LANGUAGE_ATTRIBUTE_KEY, $this->defaultLanguage));

            return $response->withAddedHeader("Vary", self::ACCEPT_LANGUAGE_HEADER);
        }

        private function resolveLanguage(string $acceptLanguage) : string {
            foreach ($this->parseAcceptLanguage($acceptLanguage) as $tag) {
                $normalized = strtolower(str_replace("_", "-", $tag));
                $primary = explode("-", $normalized)[0];
                foreach (array($normalized, $primary) as $candidate) {
                    if (in_array($candidate, $this->supportedLanguages, true)) {
                        return $candidate;
                    }
                }
            }

            return $this->defaultLanguage;
        }

        private function parseAcceptLanguage(string $acceptLanguage) : array {
            $entries = array();
            foreach (explode(",", $acceptLanguage) as $index => $part) {
                $segments = array_map("trim", explode(";", $part));
                $tag = $segments[0];
                if ($tag === "" || $tag === "*") {
                    continue;
                }

                $quality = 1.0;
                foreach (array_slice($segments, 1) as $parameter) {
                    if (preg_match(self::QUALITY_PATTERN, $parameter, $matches)) {
                        $quality = floatval($matches[1]);
                    }
                }

                if ($quality > 0) {
                    $entries[] = array("tag" => $tag, "quality" => $quality, "index" => $index);
                }
            }

            usort($entries, fn($a, $b) => $b["quality"] <=> $a["quality"] ?: $a["index"] <=> $b["index"]);
            return array_map(fn($entry) => $entry["tag"], $entries);
        }
    }
?>
