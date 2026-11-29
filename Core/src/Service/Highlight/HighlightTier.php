<?php
    namespace Core\Service\Highlight;

    use OpenApi\Attributes as OA;

    #[OA\Schema(
        schema: "HighlightTier",
        type: "string",
        description: "An enum representing a highlight quality tier"
    )]
    enum HighlightTier : string {
        case S = "S";
        case A = "A";
        case B = "B";
        case C = "C";
        case D = "D";
        case E = "E";
        case F = "F";

        public function toNumber() : int {
            return match ($this) {
                self::S => 0,
                self::A => 1,
                self::B => 2,
                self::C => 3,
                self::D => 4,
                self::E => 5,
                self::F => 6
            };
        }

        public static function fromNumber(int $number) : HighlightTier {
            return match ($number) {
                0 => self::S,
                1 => self::A,
                2 => self::B,
                3 => self::C,
                4 => self::D,
                5 => self::E,
                6 => self::F,
                default => throw new \InvalidArgumentException("Invalid highlight tier number '$number'.")
            };
        }

        public function getQuality() : float {
            return match ($this) {
                self::S => 100.0,
                self::A => 90.0,
                self::B => 75.0,
                self::C => 60.0,
                self::D => 40.0,
                self::E => 20.0,
                self::F => 5.0
            };
        }
    }
?>
