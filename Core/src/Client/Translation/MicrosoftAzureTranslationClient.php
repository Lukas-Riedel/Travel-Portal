<?php
    namespace Core\Client\Translation;

    use Common\Client\Http\HttpClient;
    use Common\Client\Http\HttpMethod;
    use Monolog\Logger;

    class MicrosoftAzureTranslationClient implements TranslationClient {

        private const TRANSLATION_API_URL_FORMAT = "https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=%s&to=%s&textType=plain";

        private readonly HttpClient $httpClient;
        private readonly Logger $logger;

        private readonly string $apiKey;
        private readonly string $apiRegion;

        public function __construct(HttpClient $httpClient, Logger $logger, string $apiKey, string $apiRegion) {
            $this->httpClient = $httpClient;
            $this->logger = $logger;
            $this->apiKey = $apiKey;
            $this->apiRegion = $apiRegion;
        }

        public function translate(string $text, string $sourceLanguage, string $targetLanguage) : ?string {
            $payload = array(
                array("Text" => $text)
            );

            $response = $this->httpClient->executeRequest(HttpMethod::POST,
                sprintf(self::TRANSLATION_API_URL_FORMAT, urlencode($sourceLanguage), urlencode($targetLanguage)),
                array(
                    "Content-Type: application/json; charset=UTF-8",
                    "Ocp-Apim-Subscription-Key: " . $this->apiKey,
                    "Ocp-Apim-Subscription-Region: " . $this->apiRegion
                ),
                json_encode($payload));

            $translatedText = $response[0]["translations"][0]["text"] ?? null;
            if (!is_string($translatedText)) {
                $this->logger->error("The text could not be translated. Response: " . json_encode($response));
                return null;
            }

            return $translatedText;
        }
    }
?>