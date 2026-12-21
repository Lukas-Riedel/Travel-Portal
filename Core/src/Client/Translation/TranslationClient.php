<?php
    namespace Core\Client\Translation;

    interface TranslationClient {
        public function translate(string $text, string $sourceLanguage, string $targetLanguage) : ?string;
        public function translateAll(array $texts, string $sourceLanguage, string $targetLanguage) : array;
    }
?>
