<?php
    $key = getenv("ENCRYPTION_PRIVATE_KEY");
    $legacyIvLength = openssl_cipher_iv_length("aes-256-cbc");

    $databaseClient->executeAtomically(function() use(&$databaseClient, &$encryptionClient, &$key, &$legacyIvLength) {
        foreach (array("document", "expense_voucher") as $table) {
            $rows = $databaseClient
                ->statementBuilder("SELECT id, code FROM " . $table)
                ->getResultSet();

            foreach ($rows as &$row) {
                if (str_starts_with($row["code"], "v1:")) {
                    continue;
                }

                $data = base64_decode($row["code"], true);
                if ($data === false || strlen($data) <= $legacyIvLength) {
                    throw new \RuntimeException("Invalid legacy encrypted value in " . $table . " " . $row["id"] . ".");
                }

                $plainText = openssl_decrypt(substr($data, $legacyIvLength), "aes-256-cbc", $key, OPENSSL_RAW_DATA, substr($data, 0, $legacyIvLength));
                if ($plainText === false) {
                    throw new \RuntimeException("Could not decrypt legacy value in " . $table . " " . $row["id"] . ".");
                }

                $databaseClient
                    ->statementBuilder("UPDATE " . $table . " SET code = ? WHERE id = ?")
                    ->withParameters($encryptionClient->encrypt($plainText), $row["id"])
                    ->execute();
            }
        }
    });
?>
