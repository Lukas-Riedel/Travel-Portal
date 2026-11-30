<?php
    namespace Common\Client\Encryption;

    class EncryptionClient {
        
        private const CIPHER = "aes-256-gcm";
        private const KEY_LENGTH = 32;
        private const IV_LENGTH = 12;
        private const TAG_LENGTH = 16;
        private const VERSION_PREFIX = "v1:";

        private readonly string $secretKey;

        public function __construct(string $secretKey) {
            if (strlen($secretKey) !== self::KEY_LENGTH) {
                throw new \InvalidArgumentException("The encryption key must be exactly " . self::KEY_LENGTH . " bytes long.");
            }

            $this->secretKey = $secretKey;
        }

        public function encrypt(string $plainText) : string {
            $iv = random_bytes(self::IV_LENGTH);
            $tag = "";
            $cipherText = openssl_encrypt($plainText, self::CIPHER, $this->secretKey, OPENSSL_RAW_DATA, $iv, $tag, self::VERSION_PREFIX, self::TAG_LENGTH);
            if ($cipherText === false) {
                throw new \RuntimeException("The data could not be encrypted.");
            }

            return self::VERSION_PREFIX . base64_encode($iv . $tag . $cipherText);
        }

        public function decrypt(string $encoded) : string {
            if (!str_starts_with($encoded, self::VERSION_PREFIX)) {
                throw new \RuntimeException("The encrypted data has an unsupported format or version.");
            }

            $data = base64_decode(substr($encoded, strlen(self::VERSION_PREFIX)), true);
            if ($data === false) {
                throw new \RuntimeException("The encrypted data is not a valid base64 string.");
            }

            if (strlen($data) < self::IV_LENGTH + self::TAG_LENGTH) {
                throw new \RuntimeException("The encrypted data is too short.");
            }

            $iv = substr($data, 0, self::IV_LENGTH);
            $tag = substr($data, self::IV_LENGTH, self::TAG_LENGTH);
            $cipherText = substr($data, self::IV_LENGTH + self::TAG_LENGTH);

            $plainText = openssl_decrypt($cipherText, self::CIPHER, $this->secretKey, OPENSSL_RAW_DATA, $iv, $tag, self::VERSION_PREFIX);
            if ($plainText === false) {
                throw new \RuntimeException("The encrypted data could not be authenticated or decrypted.");
            }

            return $plainText;
        }
    }
?>
