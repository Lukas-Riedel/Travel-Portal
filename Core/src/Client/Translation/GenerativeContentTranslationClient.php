<?php
    namespace Core\Client\Translation;

    use Core\Client\GenerativeContent\GenerativeContentClient;
    use Core\Service\Configuration\ConfigurationService;

    class GenerativeContentTranslationClient implements TranslationClient {

        private readonly GenerativeContentClient $generativeContentClient;
        private readonly ConfigurationService $configurationService;

        public function __construct(GenerativeContentClient $generativeContentClient, ConfigurationService $configurationService) {
            $this->generativeContentClient = $generativeContentClient;
            $this->configurationService = $configurationService;
        }

        public function translate(string $text, string $sourceLanguage, string $targetLanguage) : ?string {
            $prompt = $this->configurationService->getConfigurationEntry("generativeContentPrompt")["translation"];
            $response = $this->generativeContentClient->getResponse($prompt, array("text" => $text, "sourceLanguage" => $sourceLanguage, "targetLanguage" => $targetLanguage));
            if ($response === null) {
                return null;
            }

            $translatedText = trim($response);
            return $translatedText !== "" ? $translatedText : null;
        }
    }
