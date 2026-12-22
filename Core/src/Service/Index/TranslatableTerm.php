<?php
    namespace Core\Service\Index;

    class TranslatableTerm {

        private readonly string $text;
        private readonly ?string $context;
        private readonly string $suffix;

        private function __construct(string $text, ?string $context, string $suffix) {
            $this->text = $text;
            $this->context = $context;
            $this->suffix = $suffix;
        }

        public static function create(?string $text, ?string $context = null, string $suffix = "") : ?TranslatableTerm {
            return $text === null || trim($text) === "" ? null : new TranslatableTerm($text, $context === null || trim($context) === "" ? null : trim($context), $suffix);
        }

        public function getText() : string {
            return $this->text;
        }

        public function getContext() : ?string {
            return $this->context;
        }

        public function getSuffix() : string {
            return $this->suffix;
        }
    }
?>
