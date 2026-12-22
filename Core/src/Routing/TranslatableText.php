<?php
    namespace Core\Routing;

    class TranslatableText implements \JsonSerializable {

        private const CONTEXT_SUFFIX_PATTERN = "/\s*[\(（][^()（）]*[\)）]\s*$/u";

        private readonly string $text;
        private readonly ?string $context;
        private ?string $translation;

        public function __construct(string $text, ?string $context) {
            $this->text = $text;
            $this->context = $context;
            $this->translation = null;
        }

        public function getText() : string {
            return $this->text;
        }

        public function getRequestText() : string {
            return $this->text . ($this->context === null ? "" : " (" . $this->context . ")");
        }

        public function setTranslation(?string $translation) : void {
            if ($translation !== null && $this->context !== null) {
                $translation = trim(preg_replace(self::CONTEXT_SUFFIX_PATTERN, "", $translation, 1) ?? $translation);
            }
            $this->translation = $translation !== "" ? $translation : null;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return $this->translation ?? $this->text;
        }
    }
?>
