<?php
    namespace Core\Client\Embedding;

    use Common\Client\Cache\CacheClient;
    use Common\Client\Http\HttpClient;
    use Common\Client\Http\HttpMethod;
    use Core\Client\Translation\TranslationClient;
    use Core\Common\CommonConstants;
    use Core\Service\Authentication\AuthenticationService;

    class CortexEmbeddingClient implements EmbeddingClient {

        private const PHOTO_EMBEDDING_API_ENDPOINT_PATH = "/embeddings/photo";
        private const TEXT_EMBEDDING_API_ENDPOINT_PATH = "/embeddings/text";

        private const TEXT_EMBEDDING_CACHE_KEY_FORMAT = "CortexEmbeddingClient:TextEmbedding:%s";
        private const TEXT_EMBEDDING_CACHE_TTL = CommonConstants::ONE_YEAR_SECONDS;

        private const TEXT_EMBEDDING_TARGET_LANGUAGE = "en";

        private readonly AuthenticationService $authenticationService;
        private readonly HttpClient $httpClient;
        private readonly CacheClient $distributedCacheClient;
        private readonly TranslationClient $translationClient;

        private readonly string $cortexHost;
        private readonly int $cortexPort;

        public function __construct(AuthenticationService $authenticationService, HttpClient $httpClient, CacheClient $distributedCacheClient,
            TranslationClient $translationClient, string $cortexHost, int $cortexPort) {
            $this->authenticationService = $authenticationService;
            $this->httpClient = $httpClient;
            $this->distributedCacheClient = $distributedCacheClient;
            $this->translationClient = $translationClient;
            $this->cortexHost = $cortexHost;
            $this->cortexPort = $cortexPort;
        }

        public function getPhotoEmbedding(string $base64Data) : ?array {
            $payload = array("data" => $base64Data);
            $response = $this->httpClient->executeRequest(HttpMethod::POST, $this->getCortexBaseUrl() . self::PHOTO_EMBEDDING_API_ENDPOINT_PATH,
                array("Authorization: Bearer " . $this->authenticationService->getServiceAccessToken(), "Content-Type: application/json"), json_encode($payload));
            return isset($response["embedding"]) && is_array($response["embedding"]) ? $response["embedding"] : null;
        }

        public function getTextEmbedding(string $text, string $language) : ?array {
            $language = strtolower($language);

            $cacheKey = sprintf(self::TEXT_EMBEDDING_CACHE_KEY_FORMAT, hash("sha256", $language . ":" . mb_strtolower($text)));
            $cachedEmbedding = $this->distributedCacheClient->get($cacheKey, self::TEXT_EMBEDDING_CACHE_TTL);
            if ($cachedEmbedding !== null) {
                return $cachedEmbedding;
            }

            $embeddingText = $language === self::TEXT_EMBEDDING_TARGET_LANGUAGE ? $text : ($this->translationClient->translate($text, $language, self::TEXT_EMBEDDING_TARGET_LANGUAGE) ?? $text);
            $payload = array("data" => $embeddingText);

            $response = $this->httpClient->executeRequest(HttpMethod::POST, $this->getCortexBaseUrl() . self::TEXT_EMBEDDING_API_ENDPOINT_PATH,
                array("Authorization: Bearer " . $this->authenticationService->getServiceAccessToken(), "Content-Type: application/json"), json_encode($payload));
            if (!isset($response["embedding"]) || !is_array($response["embedding"])) {
                return null;
            }

            $this->distributedCacheClient->set($cacheKey, $response["embedding"], self::TEXT_EMBEDDING_CACHE_TTL);
            return $response["embedding"];
        }

        public function getEmbeddingSimilarity(array $a, array $b) : float {
            return array_sum(array_map(fn($v, $w) => $v * $w, $a, $b));
        }

        private function getCortexBaseUrl() : string {
            return "http://" . $this->cortexHost . ":" . $this->cortexPort;
        }
    }
?>
