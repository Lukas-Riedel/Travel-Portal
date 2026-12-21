<?php
    namespace Core\Client\Translation;

    class TextChunker {
        public static function chunk(array $texts, int $maxCount, int $maxCharacters) : array {
            $chunks = array();
            $chunk = array();
            $characters = 0;

            foreach ($texts as $key => $text) {
                $length = mb_strlen($text);
                if (count($chunk) > 0 && (count($chunk) >= $maxCount || $characters + $length > $maxCharacters)) {
                    $chunks[] = $chunk;
                    $chunk = array();
                    $characters = 0;
                }

                $chunk[$key] = $text;
                $characters += $length;
            }

            if (count($chunk) > 0) {
                $chunks[] = $chunk;
            }

            return $chunks;
        }
    }
?>
