<?php
    namespace Core\Client\Translation;

    use Common\Client\Http\HttpClient;
    use Common\Client\Http\HttpMethod;

    class LibreTranslateTranslationClient implements TranslationClient {

        private const TRANSLATION_API_ENDPOINT_PATH = "/translate";

        private readonly HttpClient $httpClient;
        
        private readonly string $libreTranslateHost;
        private readonly int $libreTranslatePort;

        public function __construct(HttpClient $httpClient, string $libreTranslateHost, int $libreTranslatePort) {
            $this->httpClient = $httpClient;
            $this->libreTranslateHost = $libreTranslateHost;
            $this->libreTranslatePort = $libreTranslatePort;
        }
        
        public function translate(string $text, string $sourceLanguage, string $targetLanguage) : ?string {
            $payload = array(
                "q" => $text,
                "source" => $sourceLanguage,
                "target" => $targetLanguage,
                "format" => "text"
            );

            $response = $this->httpClient->executeRequest(HttpMethod::POST, $this->getlibreTranslateBaseUrl()
                . sprintf(self::TRANSLATION_API_ENDPOINT_PATH, $sourceLanguage, $targetLanguage),
                array("Content-Type: application/json"), json_encode($payload));
                
            if ($response === false) {
                return null;
            }

            return $response["translatedText"];
        }

        public function translateAll(array $texts, string $sourceLanguage, string $targetLanguage) : array {
            return array_map(fn($text) => $this->translate($text, $sourceLanguage, $targetLanguage), $texts);
        }

        private function getlibreTranslateBaseUrl() : string {
            return "http://" . $this->libreTranslateHost . ":" . $this->libreTranslatePort;
        }
    }
