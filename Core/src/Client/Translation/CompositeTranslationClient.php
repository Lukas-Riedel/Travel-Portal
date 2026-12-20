<?php
    namespace Core\Client\Translation;

    use Monolog\Logger;

    class CompositeTranslationClient implements TranslationClient {

        private readonly array $translationClients;
        private readonly Logger $logger;

        public function __construct(array $translationClients, Logger $logger) {
            $this->translationClients = $translationClients;
            $this->logger = $logger;
        }

        public function translate(string $text, string $sourceLanguage, string $targetLanguage) : ?string {
            foreach ($this->translationClients as $translationClient) {
                try {
                    $translatedText = $translationClient->translate($text, $sourceLanguage, $targetLanguage);
                    if ($translatedText !== null) {
                        return $translatedText;
                    }
                }
                catch (\RuntimeException $e) {
                    $this->logger->warning("The text could not be translated by " . get_class($translationClient) . ". Reason: " . $e->getMessage());
                }
            }

            return null;
        }
    }
