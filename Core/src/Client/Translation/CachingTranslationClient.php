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
            $cacheKey = sprintf(self::TRANSLATED_TEXT_CACHE_KEY_FORMAT, $sourceLanguage, $targetLanguage, hash("sha256", $text));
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
    }
?>