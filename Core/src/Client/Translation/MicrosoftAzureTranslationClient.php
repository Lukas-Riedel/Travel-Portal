<?php
    namespace Core\Client\Translation;

    use Common\Client\Http\HttpClient;
    use Common\Client\Http\HttpMethod;
    use Monolog\Logger;

    class MicrosoftAzureTranslationClient implements TranslationClient {

        private const TRANSLATION_API_URL_FORMAT = "https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=%s&to=%s&textType=plain";

        private const MAX_TEXTS_PER_REQUEST = 100;
        private const MAX_CHARACTERS_PER_REQUEST = 10000;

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
            return $this->translateAll(array($text), $sourceLanguage, $targetLanguage)[0];
        }

        public function translateAll(array $texts, string $sourceLanguage, string $targetLanguage) : array {
            $results = array_fill_keys(array_keys($texts), null);

            foreach (TextChunker::chunk($texts, self::MAX_TEXTS_PER_REQUEST, self::MAX_CHARACTERS_PER_REQUEST) as $chunk) {
                $characterCount = array_sum(array_map(fn($text) => mb_strlen($text), $chunk));
                $this->logger->debug("Translating " . count($chunk) . " text(s) ($characterCount characters) from '$sourceLanguage' to '$targetLanguage' using Microsoft Azure Translator...");

                $response = $this->httpClient->executeRequest(HttpMethod::POST,
                    sprintf(self::TRANSLATION_API_URL_FORMAT, urlencode($sourceLanguage), urlencode($targetLanguage)),
                    array(
                        "Content-Type: application/json; charset=UTF-8",
                        "Ocp-Apim-Subscription-Key: " . $this->apiKey,
                        "Ocp-Apim-Subscription-Region: " . $this->apiRegion
                    ),
                    json_encode(array_map(fn($text) => array("Text" => $text), array_values($chunk))));

                $failed = false;
                foreach (array_keys($chunk) as $index => $key) {
                    $translatedText = $response[$index]["translations"][0]["text"] ?? null;
                    if (is_string($translatedText)) {
                        $results[$key] = $translatedText;
                    }
                    else {
                        $failed = true;
                    }
                }

                if ($failed) {
                    $this->logger->error("Some texts could not be translated. Response: " . json_encode($response));
                }
            }

            return $results;
        }
    }
?>
