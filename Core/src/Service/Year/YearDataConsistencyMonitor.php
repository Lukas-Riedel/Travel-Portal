<?php
    namespace Core\Service\Year;

    use Core\Service\Highlight\HighlightService;
    use Core\Service\Highlight\HighlightType;
    use Core\Service\Monitoring\DataConsistencyIssue;
    use Core\Service\Monitoring\DataConsistencyMonitor;

    class YearDataConsistencyMonitor implements DataConsistencyMonitor {

        private const NON_REVIEWED_YEAR_HIGHLIGHTS_ISSUE_NAME = "NON_REVIEWED_YEAR_HIGHLIGHTS";

        private readonly YearService $yearService;
        private readonly HighlightService $highlightService;

        public function __construct(YearService $yearService, HighlightService $highlightService) {
            $this->yearService = $yearService;
            $this->highlightService = $highlightService;
        }

        public function fetchDataConsistencyIssues() : array {
            $dataConsistencyIssues = array();

            foreach ($this->highlightService->getEntityIdsWithNonReviewedHighlights(HighlightType::Year) as &$year) {
                $yearIdentifier = $this->yearService->getYearIdentifier(intval($year));
                if ($yearIdentifier !== null) {
                    $dataConsistencyIssues[] = new DataConsistencyIssue(self::NON_REVIEWED_YEAR_HIGHLIGHTS_ISSUE_NAME, $year, $yearIdentifier, time());
                }
            }

            return $dataConsistencyIssues;
        }
    }
?>