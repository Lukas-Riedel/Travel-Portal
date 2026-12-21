<?php
    namespace Core\Client\Translation;

    use Common\Client\Cache\CacheClient;
    use Core\Common\CommonConstants;

    class CachingTranslationClient implements TranslationClient {

        private const TRANSLATED_TEXT_CACHE_KEY_FORMAT = "CachingTranslationClient:TranslatedText:%s:%s:%s";
        private const TRANSLATED_TEXT_CACHE_TTL = CommonConstants::ONE_YEAR_SECONDS;

        private readonly TranslationClient $client;
        private readonly CacheClient $cacheClient;

        public function __construct(TranslationClient $client, CacheClient $cacheClient) {
            $this->client = $client;
            $this->cacheClient = $cacheClient;
        }

        public function translate(string $text, string $sourceLanguage, string $targetLanguage) : ?string {
            $cacheKey = $this->getCacheKey($text, $sourceLanguage, $targetLanguage);
            $cachedTranslation = $this->cacheClient->get($cacheKey, self::TRANSLATED_TEXT_CACHE_TTL);
            if ($cachedTranslation !== null) {
                return $cachedTranslation;
            }

            $translatedText = $this->client->translate($text, $sourceLanguage, $targetLanguage);
            if ($translatedText !== null) {
                $this->cacheClient->set($cacheKey, $translatedText, self::TRANSLATED_TEXT_CACHE_TTL);
            }

            return $translatedText;
        }

        public function translateAll(array $texts, string $sourceLanguage, string $targetLanguage) : array {
            $translations = array();
            $missingTexts = array();

            foreach (array_unique($texts) as $key => $text) {
                $cachedTranslation = $this->cacheClient->get($this->getCacheKey($text, $sourceLanguage, $targetLanguage), self::TRANSLATED_TEXT_CACHE_TTL);
                if ($cachedTranslation !== null) {
                    $translations[$text] = $cachedTranslation;
                }
                else {
                    $missingTexts[$key] = $text;
                }
            }

            if (count($missingTexts) > 0) {
                $translatedTexts = $this->client->translateAll($missingTexts, $sourceLanguage, $targetLanguage);
                foreach ($missingTexts as $key => $text) {
                    $translatedText = $translatedTexts[$key] ?? null;
                    if ($translatedText !== null) {
                        $translations[$text] = $translatedText;
                        $this->cacheClient->set($this->getCacheKey($text, $sourceLanguage, $targetLanguage), $translatedText, self::TRANSLATED_TEXT_CACHE_TTL);
                    }
                }
            }

            return array_map(fn($text) => $translations[$text] ?? null, $texts);
        }

        private function getCacheKey(string $text, string $sourceLanguage, string $targetLanguage) : string {
            return sprintf(self::TRANSLATED_TEXT_CACHE_KEY_FORMAT, $sourceLanguage, $targetLanguage, hash("sha256", $text));
        }
    }
?>