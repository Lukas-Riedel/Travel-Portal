<?php
    namespace Common\Routing;

    interface ResponseTranslator {
        public function translate(mixed $result, string $language) : mixed;
    }
?>
