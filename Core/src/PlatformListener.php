<?php
    namespace Core;

    use Common\Client\Cache\CacheClient;
    use Common\Client\Http\HttpClient;
    use Common\Client\Http\HttpMethod;
    use Core\Client\Calendar\Calendar;
    use Core\Common\CommonConstants;
    use Core\Event\Event;
    use Core\Event\EventPublisher;
    use Core\Event\Scheduler;

    class PlatformListener {
        
        private const WATCH_CALENDAR_ACTION_NAME = "WATCH_CALENDAR";
        private const WATCH_CALENDAR_ACTION_INTERVAL = CommonConstants::ONE_DAY_SECONDS - CommonConstants::ONE_HOUR_SECONDS;

        private const FETCH_THERMALIUM_STATUS_ACTION_NAME = "FETCH_THERMALIUM_STATUS";
        private const FETCH_THERMALIUM_STATUS_ACTION_INTERVAL = 5 * 60;
        private const THERMALIUM_URL = "https://www.lazneteplice.cz/tipy-na-vylety/thermalium/";
        private const THERMALIUM_RECORDS_CACHE_KEY = "Thermalium:Records";
        private const MAX_THERMALIUM_RECORDS = 10000;

        private readonly EventPublisher $eventPublisher;
        private readonly Scheduler $scheduler;
        private readonly CacheClient $cacheClient;
        private readonly HttpClient $httpClient;

        public function __construct(EventPublisher $eventPublisher, Scheduler $scheduler, CacheClient $cacheClient, HttpClient $httpClient) {
            $this->eventPublisher = $eventPublisher;
            $this->scheduler = $scheduler;
            $this->cacheClient = $cacheClient;
            $this->httpClient = $httpClient;
        }

        // TODO: Split to individual services.
        public function onSchedulerTriggered(mixed $message) : void {
            if ($this->scheduler->requestExecution(self::WATCH_CALENDAR_ACTION_NAME, self::WATCH_CALENDAR_ACTION_INTERVAL)) {
                foreach (Calendar::cases() as &$calendar) {
                    $this->eventPublisher->publish(Event::CalendarWatchRenewing($calendar->value));
                }
            }

            if ($this->scheduler->requestExecution(self::FETCH_THERMALIUM_STATUS_ACTION_NAME, self::FETCH_THERMALIUM_STATUS_ACTION_INTERVAL)) {
                $this->fetchThermaliumStatus();
            }
        }

        private function fetchThermaliumStatus() : void {
            try {
                $response = $this->httpClient->executeRequest(HttpMethod::GET, self::THERMALIUM_URL);
                if (!is_string($response)) {
                    return;
                }

                $text = html_entity_decode(str_replace(array("\xc2\xa0", "&nbsp;"), " ", $response));

                $freeWomen = null;
                $freeMen = null;
                $waitingWomen = null;
                $waitingMen = null;

                if (preg_match('/Voln[aá]\s+m[ií]sta\s+v\s+d[aá]msk[eé]\s+[sš]atn[eě]:\s*(\d+)/iu', $text, $matches)) {
                    $freeWomen = (int)$matches[1];
                }

                if (preg_match('/Voln[aá]\s+m[ií]sta\s+v\s+p[aá]nsk[eé]\s+[sš]atn[eě]:\s*(\d+)/iu', $text, $matches)) {
                    $freeMen = (int)$matches[1];
                }

                if (preg_match('/Na\s+vstup\s+[cč]ek[aá]:\s*(\d+)\s*\D+?\s*(\d+)\s*p[aá]n/iu', $text, $matches)) {
                    $waitingWomen = (int)$matches[1];
                    $waitingMen = (int)$matches[2];
                }

                if ($freeWomen !== null && $freeMen !== null && $waitingWomen !== null && $waitingMen !== null) {
                    $records = $this->cacheClient->get(self::THERMALIUM_RECORDS_CACHE_KEY);
                    if (!is_array($records)) {
                        $records = array();
                    }

                    $records[] = array(
                        "timestamp" => (int)(round(time() / self::FETCH_THERMALIUM_STATUS_ACTION_INTERVAL) * self::FETCH_THERMALIUM_STATUS_ACTION_INTERVAL),
                        "freeWomen" => $freeWomen,
                        "freeMen" => $freeMen,
                        "waitingWomen" => $waitingWomen,
                        "waitingMen" => $waitingMen
                    );

                    if (count($records) > self::MAX_THERMALIUM_RECORDS) {
                        $records = array_slice($records, -self::MAX_THERMALIUM_RECORDS);
                    }

                    $this->cacheClient->set(self::THERMALIUM_RECORDS_CACHE_KEY, $records, CommonConstants::ONE_MONTH_SECONDS);
                }
            }
            catch (\Throwable $e) {
            }
        }
    }
?>