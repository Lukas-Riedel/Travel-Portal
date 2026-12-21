<?php
    namespace Core\Routing;

    class TranslatableText implements \JsonSerializable {

        private readonly string $text;
        private ?string $translation;

        public function __construct(string $text) {
            $this->text = $text;
            $this->translation = null;
        }

        public function getText() : string {
            return $this->text;
        }

        public function setTranslation(?string $translation) : void {
            $this->translation = $translation;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return $this->translation ?? $this->text;
        }
    }
?>
