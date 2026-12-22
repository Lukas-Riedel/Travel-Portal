<?php
    namespace Core\Service\GenerativeContent;

    use Core\Client\Translation\TranslationClient;

    class GenerativeContentPromptFactory {

        private const SOURCE_LANGUAGE = "en";

        private const CALORIES_PROMPT = "You are a professional nutrition specialist. Determine the approximate number of calories for the meal \"%s\". Output only a single number rounded to the nearest tens, e.g. \"420\". No explanations, no units, and no additional text.";
        private const TRANSLATION_PROMPT = "You are a professional translator. The following JSON array contains texts to translate from language \"%s\" to language \"%s\" (ISO 639-1 language codes). Translate each text separately and output only a JSON array of the translations. The array must contain the same number of items in the same order as the input: the i-th output item is the translation of the i-th input item. Do not merge, split, omit, or change the order of the texts. No explanations, no notes, and no formatting outside JSON. Inside items, do not use extra quotes or formatting. Translate proper names (people, places, businesses, brands) only if they have an established equivalent in the target language (e.g. Prague → Praha). Otherwise, leave them unchanged. Keep dates, numbers, delimiters, and characters like \"@\", \"-\", or \",\" in the same format; translate only words. Preserve the meaning, conciseness, and style of the original. Do not add or omit anything. If the text is already in the target language or cannot be translated, return it unchanged. Texts to translate: %s";
        private const PLACE_EXCERPT_PROMPT = "Please write an article about %s (%s) for my travel blog. The article will be published without edits, so it must be well-written, accurate, engaging, and factually rich. Focus on a general description of the place, emphasizing its history, geographical layout, cultural and natural characteristics, social and economic significance, and any unique features that set it apart. If it is a city or larger municipality, you may briefly mention population size or other basic data, but avoid lengthy descriptions of climate, transportation, or technical data. Do not list specific tourist attractions and do not use marketing phrases. The text should read smoothly and naturally, avoid a dry encyclopedic tone, and capture what makes the place unique and interesting. Maintain a length of roughly 200 to 400 words depending on the significance of the place. Write it as one continuous paragraph without headings, emojis, or direct calls to action. The article should provide the reader with a valuable, factual, and comprehensive overview that sparks curiosity to learn more. If you are not sure which place it is, it is a place in the region %s. This information may, but definitely does not have to be mentioned in the resulting text. It only makes sense to mention it if the city is not very well known. The text MUST be grammatically correct and must not contain fabricated words.";
        private const TRIP_KEYWORDS_PROMPT = "Generate 5 to 10 distinct keywords or short visual phrases for representative photos of the entire trip covering these places: %s. Choose the count based on the visual variability of the trip. Describe primarily photographed motifs, such as landscape type, architecture, panorama, atmosphere, or characteristic environment type. Do not use names of cities, specific buildings, streets, or other individual landmarks. Instead, use more general visual or geographical terms, such as historical center, coastal village, desert oasis, silk road, or tropical city skyline. Try to cover multiple different environment types. Each item must be short, specific, and usable as a standalone search query. The keywords must be visually diverse from one another.";
        private const YEAR_KEYWORDS_PROMPT = "Generate 5 to 10 distinct keywords or short visual phrases for the best representative photos of the entire year based on these visited places: %s. Prioritize visually unusual and distinctive environments that are not common for Central European travel. Describe primarily landscape, architecture, panorama, light, atmosphere, and environment type. Do not use names of cities, specific buildings, streets, or individual landmarks. Replace them with more general terms, such as Uzbek Silk Road, futuristic city skyline, desert historic city, tropical coast, or ancient Mediterranean ruins. Choose the number of keywords based on the diversity of visited places. The keywords must together form a visually diverse selection and must not focus on just one type of photo.";
        private const PLACE_KEYWORDS_PROMPT = "Generate 5 to 10 distinct keywords or short visual phrases for representative photos of %s in %s. Because the photos already belong to this place, do not use the name of the city, country, or specific landmarks. Describe only visual motifs that may appear in the photos: characteristic architecture, landscape type, panorama, skyline, wide outdoor views, or atmosphere. Choose the count based on the variability of the place. Each item must be short, specific, and usable as a standalone search query. The keywords must be visually diverse from one another.";
        private const CATEGORY_KEYWORDS_PROMPT = "Generate 5 to 10 distinct keywords or short visual phrases for representative photos of the region %s, which includes these places: %s. Because the photos will already be restricted to this region, do not use names of individual cities, buildings, streets, or specific landmarks. Focus on common or typical visual motifs of the region: architecture, cultural heritage, landscape, natural scenery, city skylines, and outdoor atmosphere. Use general geographic or cultural terms instead of names of specific locations. Choose the count based on the variability of the region. The keywords must be visually diverse from one another.";
        private const ALTERNATIVE_ADDRESS_PROMPT = "You are a professional geocoding and location search expert. Find an alternative name or query for the place \"%s\" for use with the Google Maps Geocoding API. Output only the alternative place name. No explanations, no notes, and no additional text.";
        private const LABEL_AUTO_ASSIGNMENT_FOR_LABEL_PROMPT = "For the label %s, evaluate each of the places listed below. Answer 'true' only if the given place is distinctly known for this label - it is not enough for the label to apply only marginally. Nor is it possible to make simplifications (e.g. 'Capital' applies only to the capital city of a country, not of a region, or 'Castle' applies only to a castle, not a chateau, but can be generalized to a historic fortress). If you do not know the place, answer 'false'. Places: %s";
        private const LABEL_AUTO_ASSIGNMENT_FOR_PLACE_PROMPT = "For the place %s (%s), evaluate each label listed below. Answer 'true' only if the place is distinctly known for this label - not just because it vaguely fits. Nor is it possible to make simplifications (e.g. 'Capital' applies only to the capital city of a country, not of a region, or 'Castle' applies only to a castle, not a chateau, but can be generalized to a historic fortress). If you do not know the place, answer 'false' for all labels. If you are not sure which place it is, it is located in the region %s. Labels: %s";

        private readonly TranslationClient $translationClient;
        private readonly string $defaultLanguage;

        public function __construct(TranslationClient $translationClient, string $defaultLanguage) {
            $this->translationClient = $translationClient;
            $this->defaultLanguage = $defaultLanguage;
        }

        public function createCaloriesPrompt(string $description) : string {
            return sprintf($this->getPrompt(self::CALORIES_PROMPT), $description);
        }

        public function createTranslationPrompt(string $sourceLanguage, string $targetLanguage, string $texts) : string {
            return sprintf($this->getPrompt(self::TRANSLATION_PROMPT), $sourceLanguage, $targetLanguage, $texts);
        }

        public function createPlaceExcerptPrompt(string $name, ?string $country, ?string $region) : string {
            return sprintf($this->getPrompt(self::PLACE_EXCERPT_PROMPT), $name, $country ?? "UNKNOWN", $region ?? "UNKNOWN");
        }

        public function createTripKeywordsPrompt(string $places) : string {
            return sprintf($this->getPrompt(self::TRIP_KEYWORDS_PROMPT), $places);
        }

        public function createYearKeywordsPrompt(string $places) : string {
            return sprintf($this->getPrompt(self::YEAR_KEYWORDS_PROMPT), $places);
        }

        public function createPlaceKeywordsPrompt(string $name, ?string $country) : string {
            return sprintf($this->getPrompt(self::PLACE_KEYWORDS_PROMPT), $name, $country ?? "");
        }

        public function createCategoryKeywordsPrompt(string $name, string $places) : string {
            return sprintf($this->getPrompt(self::CATEGORY_KEYWORDS_PROMPT), $name, $places);
        }

        public function createAlternativeAddressPrompt(string $address) : string {
            return sprintf($this->getPrompt(self::ALTERNATIVE_ADDRESS_PROMPT), $address);
        }

        public function createLabelAutoAssignmentForLabelPrompt(string $label, string $places) : string {
            return sprintf($this->getPrompt(self::LABEL_AUTO_ASSIGNMENT_FOR_LABEL_PROMPT), $label, $places);
        }

        public function createLabelAutoAssignmentForPlacePrompt(string $name, ?string $country, ?string $region, string $labels) : string {
            return sprintf($this->getPrompt(self::LABEL_AUTO_ASSIGNMENT_FOR_PLACE_PROMPT), $name, $country ?? "UNKNOWN", $region ?? "UNKNOWN", $labels);
        }

        private function getPrompt(string $prompt) : string {
            if ($this->defaultLanguage === self::SOURCE_LANGUAGE) {
                return $prompt;
            }

            return $this->translationClient->translate($prompt, self::SOURCE_LANGUAGE, $this->defaultLanguage) ?? $prompt;
        }
    }
?>