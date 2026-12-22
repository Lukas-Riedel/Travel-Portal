<?php
    namespace Core\Client\Translation;

    use Common\Client\Http\HttpClient;
    use Common\Client\Http\HttpMethod;
    use Core\Service\Authentication\AuthenticationService;
    use Monolog\Logger;

    class GoogleTranslationClient implements TranslationClient {

        private const TRANSLATION_API_URL = "https://translation.googleapis.com/language/translate/v2";

        private const MAX_TEXTS_PER_REQUEST = 128;
        private const MAX_CHARACTERS_PER_REQUEST = 5000;

        private readonly AuthenticationService $authenticationService;
        private readonly HttpClient $httpClient;
        private readonly Logger $logger;

        public function __construct(AuthenticationService $authenticationService, HttpClient $httpClient, Logger $logger) {
            $this->authenticationService = $authenticationService;
            $this->httpClient = $httpClient;
            $this->logger = $logger;
        }

        public function translate(string $text, string $sourceLanguage, string $targetLanguage) : ?string {
            return $this->translateAll(array($text), $sourceLanguage, $targetLanguage)[0];
        }

        public function translateAll(array $texts, string $sourceLanguage, string $targetLanguage) : array {
            $results = array_fill_keys(array_keys($texts), null);

            foreach (TextChunker::chunk($texts, self::MAX_TEXTS_PER_REQUEST, self::MAX_CHARACTERS_PER_REQUEST) as $chunk) {
                $characterCount = array_sum(array_map(fn($text) => mb_strlen($text), $chunk));
                $this->logger->debug("Translating " . count($chunk) . " text(s) ($characterCount characters) from '$sourceLanguage' to '$targetLanguage' using Google Translate...");

                $response = $this->httpClient->executeRequest(HttpMethod::POST, self::TRANSLATION_API_URL,
                    array("Content-Type: application/json; charset=UTF-8", "Authorization: Bearer " . $this->authenticationService->getGoogleApiAccessToken()),
                    json_encode(array(
                        "q" => array_values($chunk),
                        "source" => $sourceLanguage,
                        "target" => $targetLanguage,
                        "format" => "text"
                    )));

                $failed = false;
                foreach (array_keys($chunk) as $index => $key) {
                    $translatedText = $response["data"]["translations"][$index]["translatedText"] ?? null;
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
