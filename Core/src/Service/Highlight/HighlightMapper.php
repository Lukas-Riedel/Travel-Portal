<?php
    namespace Core\Service\Highlight;
    
    use Core\Client\Database\DatabaseClient;
    use Core\Client\Database\WhereClauseBuilder;
    use Core\Service\Photo\PhotoService;

    class HighlightMapper {

        private readonly DatabaseClient $databaseClient;
        private readonly PhotoService $photoService;

        public function __construct(DatabaseClient $databaseClient, PhotoService $photoService) {
            $this->databaseClient = $databaseClient;
            $this->photoService = $photoService;
        }

        public function selectHighlight(string $highlightId) : ?Highlight {
            $sql = <<<'SQL'
                SELECT *
                FROM highlight_identifier
                WHERE id = ?
            SQL;
    
            $highlightRow = $this->databaseClient
                ->statementBuilder($sql)
                ->withParameters($highlightId)
                ->getSingleRow();

            if ($highlightRow === null) {
                return null;
            }

            return $this->getHighlight($highlightRow);
        }

        public function selectHighlightsByPhotoIds(array $photoIds) : array {
            $sql = <<<SQL
                SELECT *
                FROM highlight_identifier
                WHERE photo_id IN ({$this->databaseClient->getPlaceholdersSequence(count($photoIds))})
            SQL;

            $highlightRows = $this->databaseClient
                ->statementBuilder($sql)
                ->withParameters(...$photoIds)
                ->getResultSet();

            return $this->getHighlights($highlightRows);
        }

        public function selectHighlightsByIds(array $highlightIds) : array {
            $sql = <<<SQL
                SELECT *
                FROM highlight_identifier
                WHERE id IN ({$this->databaseClient->getPlaceholdersSequence(count($highlightIds))})
            SQL;

            $highlightRows = $this->databaseClient
                ->statementBuilder($sql)
                ->withParameters(...$highlightIds)
                ->getResultSet();

            return $this->getHighlights($highlightRows);
        }

        public function selectHighlightsForEntity(HighlightType $highlightType, string $entityId) : array {
            $sql = <<<SQL
                SELECT hi.*
                FROM {$highlightType->getTableName()} ht
                INNER JOIN highlight_identifier hi
                    ON ht.highlight_id = hi.id
                WHERE ht.id = ?
                ORDER BY photo_id ASC
            SQL;
            
            return $this->databaseClient
                ->statementBuilder($sql)
                ->withParameters($entityId)
                ->getMappedResultSet(function($highlightRow) { 
                    return $this->getHighlight($highlightRow);
                });
        }

        public function selectEntityIdsForHighlightId(HighlightType $highlightType, string $highlightId) : array {
            $sql = <<<SQL
                SELECT ht.id
                FROM {$highlightType->getTableName()} ht
                INNER JOIN highlight_identifier hi
                    ON ht.highlight_id = hi.id
                WHERE ht.highlight_id = ?
            SQL;
            
            return $this->databaseClient
                ->statementBuilder($sql)
                ->withParameters($highlightId)
                ->getResultSetForColumn("id");
        }

        public function selectHighlights(?string $highlightId, ?string $photoId) : array {
            $sql = <<<'SQL'
                SELECT * 
                FROM highlight_identifier
                WHERE :CONDITIONS
            SQL;
            
            $whereClauseBuilder = new WhereClauseBuilder();
            if ($highlightId !== null) {
                $whereClauseBuilder->withClause("id = ?", $highlightId);
            }
            if ($photoId !== null) {
                $whereClauseBuilder->withClause("photo_id = ?", $photoId);
            }
            $whereClause = $whereClauseBuilder->buildForAnd();
            
            return $this->databaseClient
                ->statementBuilder($sql, $whereClause)
                ->getMappedResultSet(function($highlightRow) { 
                    return $this->getHighlight($highlightRow);
                });
        }

        public function selectEntityIdsWithNonReviewedHighlights(HighlightType $highlightType) : array {
            $sql = <<<SQL
                SELECT DISTINCT ht.id
                FROM {$highlightType->getTableName()} ht
                INNER JOIN highlight_identifier hi
                    ON ht.highlight_id = hi.id
                WHERE hi.reviewed IS NULL
            SQL;

            return $this->databaseClient
                ->statementBuilder($sql)
                ->getResultSetForColumn("id");
        }

        public function selectHighlightId(string $photoId) : ?string {
            $sql = <<<'SQL'
                SELECT id
                FROM highlight_identifier
                WHERE photo_id = ?
            SQL;

            return $this->databaseClient
                ->statementBuilder($sql)
                ->withParameters($photoId)
                ->getFirstColumn("id");
        }

        public function selectPhotoId(string $highlightId) : ?string {
            $sql = <<<'SQL'
                SELECT photo_id
                FROM highlight_identifier
                WHERE id = ?
            SQL;

            return $this->databaseClient
                ->statementBuilder($sql)
                ->withParameters($highlightId)
                ->getFirstColumn("photo_id");
        }

        public function insertHighlightId(string $photoId, ?HighlightTier $tier) : bool {
            $sql = <<<'SQL'
                INSERT INTO highlight_identifier (
                    photo_id,
                    tier,
                    reviewed
                )
                VALUES (
                    ?,
                    ?,
                    ?
                )
                ON CONFLICT DO NOTHING
            SQL;

            return $this->databaseClient
                ->statementBuilder($sql)
                ->withParameters($photoId, ($tier ?? HighlightTier::S)->toNumber(), $tier !== null ? time() : null)
                ->execute() === 1;
        }

        public function insertHighlight(HighlightType $highlightType, string $entityId, string $highlightId) : bool {    
            $sql = <<<SQL
                INSERT INTO {$highlightType->getTableName()} (
                    id, 
                    highlight_id
                ) 
                VALUES (
                    ?, 
                    ?
                )
            SQL;

            return $this->databaseClient
                ->statementBuilder($sql)
                ->withParameters($entityId, $highlightId)
                ->execute() === 1;
        }

        public function updateHighlightImageUrl(HighlightSize $highlightSize, string $highlightId, string $imageUrl) : bool {
            $sql = <<<SQL
                UPDATE highlight_identifier
                SET {$highlightSize->getUrlColumnName()} = ?
                WHERE id = ?
            SQL;

            return $this->databaseClient
                ->statementBuilder($sql)
                ->withParameters($imageUrl, $highlightId)
                ->execute() === 1;
        }

        public function updateHighlightTier(string $highlightId, HighlightTier $tier) : bool {
            $sql = <<<'SQL'
                UPDATE highlight_identifier
                SET tier = ?,
                    reviewed = ?
                WHERE id = ?
            SQL;

            return $this->databaseClient
                ->statementBuilder($sql)
                ->withParameters($tier->toNumber(), time(), $highlightId)
                ->execute() === 1;
        }

        public function deleteHighlight(HighlightType $highlightType, string $entityId, string $highlightId) : int {
            $sql = <<<SQL
                DELETE
                FROM {$highlightType->getTableName()}
                WHERE id = ?
                    AND highlight_id = ?
            SQL;

            return $this->databaseClient
                ->statementBuilder($sql)
                ->withParameters($entityId, $highlightId)
                ->execute();
        }

        public function deleteStaleHighlightIdentifiers() : int {
            $sql = <<<'SQL'
                DELETE
                FROM highlight_identifier hi
                WHERE NOT EXISTS (
                        SELECT 1 
                        FROM highlight_place hp
                        WHERE hp.highlight_id = hi.id
                    ) AND NOT EXISTS (
                        SELECT 1 
                        FROM highlight_trip ht
                        WHERE ht.highlight_id = hi.id
                    )
            SQL;

            return $this->databaseClient
                ->statementBuilder($sql)
                ->execute();
        }

        private function getHighlights(array $highlightRows) : array {
            $photoIds = array_filter(array_map(fn($highlightRow) => $highlightRow["photo_id"], $highlightRows), fn($photoId) => $photoId !== null);

            $photos = array();
            foreach ($this->photoService->getPhotosByIds($photoIds) as &$photo) {
                $photos[$photo->getId()] = $photo;
            }

            $highlights = array();
            foreach ($highlightRows as &$highlightRow) {
                $photo = $photos[$highlightRow["photo_id"]] ?? null;
                $highlights[] = new Highlight($highlightRow["id"], $highlightRow["thumbnail_url"], $highlightRow["full_url"], $highlightRow["photo_id"],
                    $photo?->getPermalink(), $photo?->getCamera(), $photo?->getFocalLength(), $photo?->getAperture(), $photo?->getShutterSpeed(), $photo?->getIso(),
                    HighlightTier::fromNumber(intval($highlightRow["tier"])), $photo?->getTimestamp());
            }

            return $highlights;
        }

        private function getHighlight(mixed $highlightRow) : Highlight {
            $photo = $this->photoService->getPhoto($highlightRow["photo_id"]);
            if ($photo === null) {
                return new Highlight($highlightRow["id"], $highlightRow["thumbnail_url"], $highlightRow["full_url"], $highlightRow["photo_id"],
                    null, null, null, null, null, null, HighlightTier::fromNumber(intval($highlightRow["tier"])), null);
            }
            else {
                return new Highlight($highlightRow["id"], $highlightRow["thumbnail_url"], $highlightRow["full_url"], $highlightRow["photo_id"],
                    $photo->getPermalink(), $photo->getCamera(), $photo->getFocalLength(), $photo->getAperture(), $photo->getShutterSpeed(), $photo->getIso(),
                    HighlightTier::fromNumber(intval($highlightRow["tier"])), $photo->getTimestamp());
            }
        }
    }
?>