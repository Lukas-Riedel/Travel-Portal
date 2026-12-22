<?php
    namespace Core\Client\Translation;

    use Core\Client\GenerativeContent\GenerativeContentClient;
    use Core\Service\GenerativeContent\GenerativeContentPromptFactory;
    use Monolog\Logger;

    class GenerativeContentTranslationClient implements TranslationClient {

        private const BATCH_RESPONSE_SCHEMA = array(
            "type" => "array",
            "items" => array(
                "type" => "string",
                "description" => "The translation of the text on the same position in the input array."
            )
        );

        private const MAX_TEXTS_PER_REQUEST = 20;
        private const MAX_CHARACTERS_PER_REQUEST = 15000;

        private readonly GenerativeContentClient $generativeContentClient;
        private readonly Logger $logger;

        private ?GenerativeContentPromptFactory $generativeContentPromptFactory = null;

        public function __construct(GenerativeContentClient $generativeContentClient, Logger $logger) {
            $this->generativeContentClient = $generativeContentClient;
            $this->logger = $logger;
        }

        public function setGenerativeContentPromptFactory(GenerativeContentPromptFactory $generativeContentPromptFactory) : void {
            $this->generativeContentPromptFactory = $generativeContentPromptFactory;
        }

        public function translate(string $text, string $sourceLanguage, string $targetLanguage) : ?string {
            return $this->translateAll(array($text), $sourceLanguage, $targetLanguage)[0];
        }

        public function translateAll(array $texts, string $sourceLanguage, string $targetLanguage) : array {
            $results = array_fill_keys(array_keys($texts), null);
            foreach (TextChunker::chunk($texts, self::MAX_TEXTS_PER_REQUEST, self::MAX_CHARACTERS_PER_REQUEST) as $chunk) {
                $keys = array_keys($chunk);
                $prompt = $this->generativeContentPromptFactory->createTranslationPrompt($sourceLanguage, $targetLanguage, json_encode(array_values($chunk), JSON_UNESCAPED_UNICODE));
                $response = $this->generativeContentClient->getResponse($prompt, self::BATCH_RESPONSE_SCHEMA);

                $decoded = $response !== null ? json_decode($response, true) : null;
                if (!is_array($decoded) || !array_is_list($decoded) || count($decoded) !== count($keys)) {
                    $this->logger->error("The texts could not be translated. Response: " . ($response ?? "null"));
                    continue;
                }

                foreach ($keys as $index => $key) {
                    $translatedText = is_string($decoded[$index]) ? trim($decoded[$index]) : "";
                    if ($translatedText !== "") {
                        $results[$key] = $translatedText;
                    }
                }
            }

            return $results;
        }
    }
?>
