<?php
    namespace Core\Routing;

    use Common\Routing\ResponseTranslator;
    use Common\Routing\Translatable;
    use Core\Client\Translation\TranslationClient;
    use Monolog\Logger;

    class TranslatableResponseTranslator implements ResponseTranslator {

        private readonly TranslationClient $translationClient;
        private readonly Logger $logger;
        private readonly string $defaultLanguage;

        public function __construct(TranslationClient $translationClient, Logger $logger, string $defaultLanguage) {
            $this->translationClient = $translationClient;
            $this->logger = $logger;
            $this->defaultLanguage = $defaultLanguage;
        }

        public function translate(mixed $result, string $language) : mixed {
            if ($language === $this->defaultLanguage) {
                return $result;
            }

            $texts = array();
            $translatedResult = $this->collect($result, $texts);
            if (count($texts) === 0) {
                return $translatedResult;
            }

            $translations = $this->translateTexts(array_keys($texts), $language);
            foreach ($texts as $text => $placeholders) {
                foreach ($placeholders as $placeholder) {
                    $placeholder->setTranslation($translations[$text] ?? null);
                }
            }

            return $translatedResult;
        }

        private function translateTexts(array $texts, string $language) : array {
            $texts = array_map("strval", $texts);
            try {
                $translatedTexts = $this->translationClient->translateAll($texts, $this->defaultLanguage, $language);
            }
            catch (\Exception $e) {
                $this->logger->error("The response could not be translated to the language '$language'. Reason: " . $e->getMessage());
                return array();
            }

            $translations = array();
            foreach ($texts as $index => $text) {
                $translations[$text] = $translatedTexts[$index] ?? null;
            }
            return $translations;
        }

        private function collect(mixed $value, array &$texts) : mixed {
            if ($value instanceof \JsonSerializable) {
                $serialized = $this->collect($value->jsonSerialize(), $texts);
                if ($value instanceof Translatable && is_array($serialized)) {
                    $original = $serialized;
                    foreach ($value->getTranslatableFields() as $path => $contextFields) {
                        if (is_int($path)) {
                            $path = $contextFields;
                            $contextFields = array();
                        }
                        else if (!is_array($contextFields)) {
                            throw new \InvalidArgumentException("The context of the translatable field '$path' in " . get_class($value) . " must be an array of field names.");
                        }

                        $contextValues = array();
                        foreach ($contextFields as $contextField) {
                            $contextValue = $original[$contextField] ?? null;
                            if (is_string($contextValue) && trim($contextValue) !== "") {
                                $contextValues[] = trim($contextValue);
                            }
                        }

                        $context = count($contextValues) > 0 ? implode(", ", $contextValues) : null;
                        $this->replaceTexts($serialized, explode(".", $path), $texts, $context);
                    }
                }
                return $serialized;
            }

            if (is_array($value)) {
                $collected = array();
                foreach ($value as $key => $item) {
                    $collected[$key] = $this->collect($item, $texts);
                }
                return $collected;
            }

            return $value;
        }

        private function replaceTexts(array &$node, array $path, array &$texts, ?string $context) : void {
            $segment = array_shift($path);
            if ($segment === "*") {
                foreach ($node as &$child) {
                    $this->replaceChild($child, $path, $texts, $context);
                }
                unset($child);
            }
            else if (array_key_exists($segment, $node)) {
                $this->replaceChild($node[$segment], $path, $texts, $context);
            }
        }

        private function replaceChild(mixed &$child, array $path, array &$texts, ?string $context) : void {
            if (count($path) > 0) {
                if (is_array($child)) {
                    $this->replaceTexts($child, $path, $texts, $context);
                }
            }
            else if (is_string($child) && trim($child) !== "") {
                $placeholder = new TranslatableText($child, $context);
                $texts[$placeholder->getRequestText()][] = $placeholder;
                $child = $placeholder;
            }
        }
    }
?>
