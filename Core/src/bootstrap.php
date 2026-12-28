<?php
    require_once(__DIR__ . "/../vendor/autoload.php");

    use Common\Client\Cache\MemoryCacheClient;
    use Common\Client\Encryption\EncryptionClient;
    use Common\Client\Http\StandardHttpClient;
    use Common\LoggingContext;
    use Common\Service\Authentication\AuthenticationService as CommonAuthenticationService;
    use Core\Client\Cache\ExtendedRedisCacheClient;
    use Core\Client\Calendar\CalendarClient;
    use Core\Client\CloudMessaging\FirebaseCloudMessagingClient;
    use Core\Client\CloudStorage\S3CloudStorageClient;
    use Core\Client\Clustering\CortexClusteringClient;
    use Core\Client\Database\PostgreSQLDatabaseClient;
    use Core\Client\Embedding\CortexEmbeddingClient;
    use Core\Client\ExchangeRate\ExchangeRateApiExchangeRateClient;
    use Core\Client\Flight\FlightRadar24FlightClient;
    use Core\Client\Forecast\OpenMeteoActualForecastClient;
    use Core\Client\Forecast\OpenMeteoHistoricalForecastClient;
    use Core\Client\GenerativeContent\CachingGenerativeContentClient;
    use Core\Client\GenerativeContent\CortexGenerativeContentClient;
    use Core\Client\Google\GoogleClient;
    use Core\Client\Http\ExtendedHttpClient;
    use Core\Client\Http\FlareSolverrHttpClient;
    use Core\Client\Messaging\RabbitMQMessagingClient;
    use Core\Client\Search\OpenSearchClient;
    use Core\Client\Translation\CachingTranslationClient;
    use Core\Client\Translation\CompositeTranslationClient;
    use Core\Client\Translation\GenerativeContentTranslationClient;
    use Core\Client\Translation\GoogleTranslationClient;
    use Core\Client\Translation\LibreTranslateTranslationClient;
    use Core\Event\EventPublisher;
    use Core\Event\RabbitMQEventListener;
    use Core\Event\Scheduler;
    use Core\OpenLineage\GoogleDriveOpenLineageEventPublisher;
    use Core\OpenLineage\IbmCloudOpenLineageEventPublisher;
    use Core\OpenLineage\OpenLineageEventManager;
    use Core\OpenLineage\OpenLineageEventManagerListener;
    use Core\PlatformListener;
    use Core\Routing\TranslatableResponseTranslator;
    use Core\Service\Authentication\AuthenticationService;
    use Core\Service\CarRental\CarRentalService;
    use Core\Service\CarRental\CarRentalServiceListener;
    use Core\Service\CarRental\CarRentalStatisticsProvider;
    use Core\Service\Category\CategoryDataConsistencyMonitor;
    use Core\Service\Category\CategoryIndexer;
    use Core\Service\Category\CategoryService;
    use Core\Service\Category\CategoryServiceListener;
    use Core\Service\Configuration\ConfigurationService;
    use Core\Service\Device\DeviceService;
    use Core\Service\Device\DeviceServiceListener;
    use Core\Service\Document\DocumentService;
    use Core\Service\Document\DocumentServiceListener;
    use Core\Service\Expense\ExpenseService;
    use Core\Service\Expense\ExpenseServiceListener;
    use Core\Service\Expense\ExpenseStatisticsProvider;
    use Core\Service\Fitness\FitnessDataConsistencyMonitor;
    use Core\Service\Fitness\FitnessService;
    use Core\Service\Fitness\FitnessServiceListener;
    use Core\Service\Fitness\FitnessStatisticsProvider;
    use Core\Service\Flight\FlightDataConsistencyMonitor;
    use Core\Service\Flight\FlightIndexer;
    use Core\Service\Flight\FlightService;
    use Core\Service\Flight\FlightServiceListener;
    use Core\Service\Flight\FlightStatisticsProvider;
    use Core\Service\Flight\ScheduledFlightEphemeralTaskProvider;
    use Core\Service\Flight\WatchedFlightEphemeralTaskProvider;
    use Core\Service\Forecast\ForecastService;
    use Core\Service\Forecast\ForecastServiceListener;
    use Core\Service\GenerativeContent\GenerativeContentPromptFactory;
    use Core\Service\GenerativeContent\GenerativeContentService;
    use Core\Service\Geocoding\GeocodingService;
    use Core\Service\Highlight\HighlightService;
    use Core\Service\Highlight\HighlightServiceListener;
    use Core\Service\Index\IndexService;
    use Core\Service\Index\IndexServiceListener;
    use Core\Service\Label\Condition\AnyCategoryTypeDynamicLabelConditionFactory;
    use Core\Service\Label\Condition\MaxAbsLatitudeDynamicLabelConditionFactory;
    use Core\Service\Label\Condition\MaxAgeDynamicLabelConditionFactory;
    use Core\Service\Label\Condition\MaxElevationDynamicLabelConditionFactory;
    use Core\Service\Label\Condition\MinAbsLatitudeDynamicLabelConditionFactory;
    use Core\Service\Label\Condition\MinElevationDynamicLabelConditionFactory;
    use Core\Service\Label\Condition\MinHighlightsDynamicLabelConditionFactory;
    use Core\Service\Label\Condition\NoneCategoryTypeDynamicLabelConditionFactory;
    use Core\Service\Label\LabelIndexer;
    use Core\Service\Label\LabelService;
    use Core\Service\Label\LabelServiceListener;
    use Core\Service\Lifestyle\LifestyleService;
    use Core\Service\Lifestyle\LifestyleServiceListener;
    use Core\Service\Monitoring\MonitoringService;
    use Core\Service\Monitoring\MonitoringServiceListener;
    use Core\Service\Note\NoteService;
    use Core\Service\Photo\PhotoDataConsistencyMonitor;
    use Core\Service\Photo\PhotoIndexer;
    use Core\Service\Photo\PhotoService;
    use Core\Service\Photo\PhotoServiceListener;
    use Core\Service\Photo\PhotoStatisticsProvider;
    use Core\Service\Place\PlaceDataConsistencyMonitor;
    use Core\Service\Place\PlaceIndexer;
    use Core\Service\Place\PlaceService;
    use Core\Service\Place\PlaceServiceListener;
    use Core\Service\Place\PlaceStatisticsProvider;
    use Core\Service\Statistics\StatisticsService;
    use Core\Service\Statistics\StatisticsServiceListener;
    use Core\Service\Stay\StayService;
    use Core\Service\Stay\StayServiceListener;
    use Core\Service\Stay\StayStatisticsProvider;
    use Core\Service\Stay\WatchedStayEphemeralTaskProvider;
    use Core\Service\Task\TaskService;
    use Core\Service\Task\TaskServiceListener;
    use Core\Service\TimeTracking\TimeTrackingService;
    use Core\Service\TimeTracking\TimeTrackingServiceListener;
    use Core\Service\Trip\TripDataConsistencyMonitor;
    use Core\Service\Trip\TripIndexer;
    use Core\Service\Trip\TripService;
    use Core\Service\Trip\TripServiceListener;
    use Core\Service\Trip\TripStatisticsProvider;
    use Core\Service\Year\YearDataConsistencyMonitor;
    use Core\Service\Year\YearIndexer;
    use Core\Service\Year\YearService;
    use Core\Service\Year\YearServiceListener;
    use Monolog\Formatter\JsonFormatter;
    use Monolog\Handler\StreamHandler;
    use Monolog\Level;
    use Monolog\Logger;

    $onError = function($level, $message, $file, $line) {
        throw new \ErrorException($message, 0, $level, $file, $line);
    };
    set_error_handler($onError);

    // Logger.
    $loggingContext = new LoggingContext();
    $logger = new Logger(getenv("APP_NAME"));
    $handler = new StreamHandler("php://stdout", Level::Debug);
    $handler->setFormatter(new JsonFormatter());
    $logger->pushHandler($handler);

    // Clients.
    $distributedCacheClient = new ExtendedRedisCacheClient(getenv("REDIS_HOST"), getenv("REDIS_PORT"), getenv("REDIS_PASSWORD"));
    $memoryCacheClient = new MemoryCacheClient();
    $databaseClient = new PostgreSQLDatabaseClient(getenv("DB_HOST"), getenv("DB_PORT"), getenv("DB_USER"), getenv("DB_PASSWORD"), getenv("DB_NAME"), $distributedCacheClient, $logger); 
    $httpClient = new StandardHttpClient(getenv("APP_NAME"), $loggingContext, $logger, array(getenv("EXCHANGE_RATE_API_KEY"), getenv("BACKEND_GOOGLE_MAPS_API_KEY")));
    $extendedHttpClient = new ExtendedHttpClient($httpClient);
    $flareSolverrHttpClient = new FlareSolverrHttpClient($extendedHttpClient, getenv("FLARESOLVERR_HOST"), getenv("FLARESOLVERR_PORT"), $logger);
    $libreTranslateTranslationClient = new LibreTranslateTranslationClient($extendedHttpClient, getenv("LIBRE_TRANSLATE_HOST"), getenv("LIBRE_TRANSLATE_PORT"));
    $exchangeRateClient = new ExchangeRateApiExchangeRateClient($extendedHttpClient, $logger, getenv("EXCHANGE_RATE_API_KEY"));
    $flightClient = new FlightRadar24FlightClient($flareSolverrHttpClient);
    $actualForecastClient = new OpenMeteoActualForecastClient($extendedHttpClient, $distributedCacheClient, explode(",", getenv("ACTUAL_WEATHER_FORECAST_MODELS")), explode(",", getenv("ACTUAL_WEATHER_FORECAST_REFRESH_HOURS")), getenv("ACTUAL_WEATHER_FORECAST_CLOUD_COVER_CONFIDENCE_COEFFICIENT"));
    $historicalForecastClient = new OpenMeteoHistoricalForecastClient($extendedHttpClient);
    $encryptionClient = new EncryptionClient(getenv("ENCRYPTION_PRIVATE_KEY"));
    $messagingClient = new RabbitMQMessagingClient(getenv("RMQ_INTERNAL_HOST"), getenv("RMQ_INTERNAL_PORT"), getenv("RMQ_VHOST"), getenv("RMQ_USER"), getenv("RMQ_PASSWORD"), getenv("RMQ_HEARTBEAT"), getenv("RMQ_PREFETCH_COUNT"), $databaseClient, $loggingContext, $logger);
    $cloudStorageClient = new S3CloudStorageClient(getenv("S3_REGION"), getenv("S3_HOST"), getenv("S3_PORT"), getenv("S3_ACCESS_KEY"), getenv("S3_SECRET_KEY"), getenv("S3_BASE_URL"));
    $searchClient = new OpenSearchClient(getenv("OPENSEARCH_HOST"), getenv("OPENSEARCH_PORT"), $logger);
    $databaseClient->setProgressReporter($messagingClient);
    $extendedHttpClient->setProgressReporter($messagingClient);
    $healthCheckables = array(
        $distributedCacheClient,
        $databaseClient,
        $messagingClient
    );

    // Authentication service.
    $commonAuthenticationService = new CommonAuthenticationService($distributedCacheClient, $extendedHttpClient, getenv("IAM_HOST"), getenv("IAM_PORT"), getenv("CORE_CLIENT_ID"), array_filter(explode(",", getenv("ALLOWLISTED_SERVICE_CLIENTS"))));
    $authenticationService = new AuthenticationService($extendedHttpClient, $distributedCacheClient, getenv("CORE_CLIENT_ID"), getenv("CORE_CLIENT_SECRET"), getenv("IAM_HOST"), getenv("IAM_PORT"));
    $googleTranslationClient = new GoogleTranslationClient($authenticationService, $extendedHttpClient, $logger);
    $cachingGoogleTranslationClient = new CachingTranslationClient($googleTranslationClient, $distributedCacheClient);

    // Authenticated clients.
    $cloudMessagingClient = new FirebaseCloudMessagingClient($authenticationService, getenv("FCM_PROJECT_ID"), $extendedHttpClient, $loggingContext, $logger);
    $clusteringClient = new CortexClusteringClient($authenticationService, $extendedHttpClient, getenv("CORTEX_HOST"), getenv("CORTEX_PORT"));

    // Event producers.
    $eventPublisher = new EventPublisher($messagingClient, $cloudMessagingClient, $distributedCacheClient, getenv("WORKER_QUEUE_NAME"));

    $scheduler = new Scheduler($databaseClient, $distributedCacheClient, $eventPublisher);

    // Configuration service.
    $configurationService = new ConfigurationService($databaseClient, $eventPublisher, getenv("RMQ_EXTERNAL_HOST"), getenv("RMQ_EXTERNAL_PORT"), getenv("RMQ_VHOST"), getenv("RMQ_USER"), getenv("RMQ_PASSWORD"), getenv("DEFAULT_USERNAME"), getenv("DEFAULT_PASSWORD"));

    // Configured clients.
    $googleClient = new GoogleClient($authenticationService, $distributedCacheClient, $extendedHttpClient, $logger, getenv("BACKEND_GOOGLE_MAPS_API_KEY"), $configurationService, getenv("DEFAULT_LANGUAGE"));
    $generativeContentClient = new CortexGenerativeContentClient($authenticationService, $extendedHttpClient, $logger, getenv("CORTEX_HOST"), getenv("CORTEX_PORT"));
    $cachingGenerativeContentClient = new CachingGenerativeContentClient($generativeContentClient, $distributedCacheClient);
    $generativeContentTranslationClient = new GenerativeContentTranslationClient($generativeContentClient, $logger);
    $cachingGenerativeContentTranslationClient = new CachingTranslationClient($generativeContentTranslationClient, $distributedCacheClient);
    $translationClient = new CompositeTranslationClient(array($cachingGoogleTranslationClient, $cachingGenerativeContentTranslationClient, $libreTranslateTranslationClient), $logger);
    $generativeContentPromptFactory = new GenerativeContentPromptFactory($translationClient, getenv("DEFAULT_LANGUAGE"));
    $generativeContentTranslationClient->setGenerativeContentPromptFactory($generativeContentPromptFactory);
    $responseTranslator = new TranslatableResponseTranslator($translationClient, $logger, getenv("DEFAULT_LANGUAGE"));
    $embeddingClient = new CortexEmbeddingClient($authenticationService, $extendedHttpClient, $distributedCacheClient, $libreTranslateTranslationClient, getenv("CORTEX_HOST"), getenv("CORTEX_PORT"));
    $calendarClient = new CalendarClient($googleClient, $distributedCacheClient, $translationClient, $logger, getenv("CORE_BASE_URL"), getenv("DEFAULT_LANGUAGE"));
    $calendarClient->setEventPublisher($eventPublisher);

    // Services.
    $indexService = new IndexService($clusteringClient, $embeddingClient, $searchClient, $logger, getenv("COMPOSITE_INDEX_NAME"), getenv("PHOTO_INDEX_NAME"),
        getenv("SELECTED_PHOTO_CANDIDATES_LIMIT_COEFFICIENT"), getenv("CLUSTERS_COUNT_COEFFICIENT"), $translationClient,
        array_filter(explode(",", getenv("SUPPORTED_LANGUAGES"))),
        array_column(array_map(fn($entry) => explode(":", $entry, 2), array_filter(explode(",", getenv("INDEX_STEMMER_LANGUAGES")))), 1, 0),
        getenv("DEFAULT_LANGUAGE"));
    $geocodingService = new GeocodingService($configurationService, $distributedCacheClient, $googleClient, $generativeContentClient, $generativeContentPromptFactory);
    $deviceService = new DeviceService($databaseClient, $authenticationService, array_filter(explode(",", getenv("SUPPORTED_LANGUAGES"))), getenv("DEFAULT_LANGUAGE"));
    $timeTrackingService = new TimeTrackingService($databaseClient, $configurationService);
    $statisticsService = new StatisticsService($distributedCacheClient, $eventPublisher, $logger, getenv("STATISTICS_VALUES_COUNT_LIMIT"));
    $noteService = new NoteService($databaseClient);
    $stayService = new StayService($databaseClient, $calendarClient, $googleClient, $eventPublisher);
    $carRentalService = new CarRentalService($databaseClient, $calendarClient, $googleClient, $eventPublisher);
    $photoService = new PhotoService($databaseClient, $embeddingClient, $googleClient, $eventPublisher, $cloudStorageClient, $distributedCacheClient, $extendedHttpClient, $translationClient, getenv("CORE_BASE_URL"), getenv("ALBUM_THUMBNAIL_BUCKET"),
        getenv("PHOTO_THUMBNAIL_WIDTH"), getenv("PHOTO_THUMBNAIL_HEIGHT"), getenv("PHOTO_EMBEDDING_WIDTH"), getenv("PHOTO_EMBEDDING_HEIGHT"), getenv("INDOOR_PHOTO_ISO_THRESHOLD"), getenv("DEFAULT_LANGUAGE"));
    $highlightService = new HighlightService($databaseClient, $photoService, $eventPublisher, $cloudStorageClient, $extendedHttpClient, $logger);
    $categoryService = new CategoryService($databaseClient, $highlightService, $indexService, $statisticsService, $memoryCacheClient, $cachingGenerativeContentClient, $generativeContentPromptFactory, $eventPublisher, $logger);
    $expenseService = new ExpenseService($databaseClient, $configurationService, $eventPublisher, $exchangeRateClient, $distributedCacheClient, $encryptionClient, $authenticationService);
    $fitnessService = new FitnessService($databaseClient, $eventPublisher, $logger, getenv("ALLOW_FITNESS_OVERWRITE_THRESHOLD_COEFFICIENT"),
        getenv("ALLOW_FITNESS_OVERWRITE_THRESHOLD_STEPS"), getenv("ALLOW_FITNESS_OVERWRITE_THRESHOLD_DISTANCE"), getenv("ALLOW_FITNESS_OVERWRITE_THRESHOLD_DURATION"), getenv("UPDATE_FITNESS_THRESHOLD_DAYS"), getenv("STEPS_PER_MINUTE_THRESHOLD"));
    $lifestyleService = new LifestyleService($databaseClient, $generativeContentClient, $generativeContentPromptFactory, getenv("LIFESTYLE_RETENTION_DAYS"));
    $flightService = new FlightService($databaseClient, $geocodingService, $categoryService, $flightClient, $calendarClient, $googleClient, $distributedCacheClient, $eventPublisher);
    $forecastService = new ForecastService($databaseClient, $actualForecastClient, $historicalForecastClient);
    $labelService = new LabelService($databaseClient, $configurationService, $highlightService, $indexService, $translationClient, $generativeContentPromptFactory, $eventPublisher, $generativeContentClient, $logger, getenv("DEFAULT_LANGUAGE"));
    $placeService = new PlaceService($databaseClient, $generativeContentClient, $cachingGenerativeContentClient, $calendarClient, $googleClient, $memoryCacheClient, $configurationService, $categoryService,
        $labelService, $forecastService, $photoService, $highlightService, $noteService, $geocodingService, $indexService, $generativeContentPromptFactory, $eventPublisher);
    $labelService->setPlaceService($placeService);
    $yearService = new YearService($databaseClient, $fitnessService, $placeService, $highlightService, $statisticsService, $indexService, $cachingGenerativeContentClient, $generativeContentPromptFactory);
    $taskService = new TaskService($databaseClient, $distributedCacheClient, $memoryCacheClient, $configurationService);
    $tripService = new TripService($databaseClient, $calendarClient, $googleClient, $cachingGenerativeContentClient, $configurationService, $placeService, $stayService, $carRentalService, $flightService, $expenseService, $fitnessService,
        $noteService, $highlightService, $statisticsService, $yearService, $indexService, $taskService, $generativeContentPromptFactory, $eventPublisher);
    $geocodingService->setTripService($tripService);
    $generativeContentService = new GenerativeContentService($tripService, $placeService, $categoryService, $labelService, $yearService, $configurationService, $distributedCacheClient, $generativeContentClient, $translationClient, getenv("CONTEXT_COMPACTIFICATION_THRESHOLD"), getenv("DEFAULT_LANGUAGE"));
    $monitoringService = new MonitoringService($distributedCacheClient, $eventPublisher, $logger);
    $documentService = new DocumentService($databaseClient, $encryptionClient, $distributedCacheClient);

    // Ephemeral task providers.
    $ephemeralTaskProviders = array(
        new ScheduledFlightEphemeralTaskProvider($flightService),
        new WatchedFlightEphemeralTaskProvider($tripService),
        new WatchedStayEphemeralTaskProvider($tripService, $stayService)
    );
    $taskService->setEphemeralTaskProviders($ephemeralTaskProviders);
    $taskService->setTripService($tripService);

    // Statistics providers.
    $statisticsProviders = array(
        new TripStatisticsProvider($tripService),
        new FlightStatisticsProvider($flightService),
        new CarRentalStatisticsProvider($tripService),
        new StayStatisticsProvider($stayService),
        new FitnessStatisticsProvider($fitnessService, $placeService, $tripService),
        new PhotoStatisticsProvider($photoService, $placeService),
        new ExpenseStatisticsProvider($expenseService, $tripService),
        new PlaceStatisticsProvider($placeService, $configurationService, $geocodingService),
    );
    $statisticsService->setStatisticsProviders($statisticsProviders);

    // Data consistency monitors.
    $dataConsistencyMonitors = array(
        new FitnessDataConsistencyMonitor($fitnessService),
        new PhotoDataConsistencyMonitor($photoService, $placeService),
        new FlightDataConsistencyMonitor($flightService),
        new CategoryDataConsistencyMonitor($categoryService, $placeService),
        new TripDataConsistencyMonitor($tripService, $configurationService, $highlightService),
        new PlaceDataConsistencyMonitor($placeService, $highlightService),
        new YearDataConsistencyMonitor($yearService, $highlightService)
    );
    $monitoringService->setDataConsistencyMonitors($dataConsistencyMonitors);

    // Entity indexers.
    $entityIndexers = array(
        new CategoryIndexer($categoryService, $placeService),
        new PlaceIndexer($placeService, $geocodingService),
        new FlightIndexer($flightService),
        new LabelIndexer($labelService),
        new TripIndexer($tripService),
        new YearIndexer($yearService),
        new PhotoIndexer($photoService, $placeService, $tripService)
    );
    $indexService->setEntityIndexers($entityIndexers);

    // Dynamic label condition factories.
    $dynamicLabelConditionFactories = array(
        new MaxAgeDynamicLabelConditionFactory($placeService, $memoryCacheClient),
        new MinElevationDynamicLabelConditionFactory(),
        new MaxElevationDynamicLabelConditionFactory(),
        new MinAbsLatitudeDynamicLabelConditionFactory(),
        new MaxAbsLatitudeDynamicLabelConditionFactory(),
        new MinHighlightsDynamicLabelConditionFactory(),
        new AnyCategoryTypeDynamicLabelConditionFactory(),
        new NoneCategoryTypeDynamicLabelConditionFactory()
    );

    // OpenLineage manager.
    $openLineageEventManager = null;
    $openLineageEventPublishers = array();
    if (getenv("OPENLINEAGE_IBM_CLOUD_ENABLED") === "true") {
        $openLineageEventPublishers[] = new IbmCloudOpenLineageEventPublisher($authenticationService, $extendedHttpClient, getenv("IBM_DATAPLATFORM_BASE_URL"), $logger);
    }
    if (getenv("OPENLINEAGE_GOOGLE_DRIVE_ENABLED") === "true") {
        $openLineageEventPublishers[] = new GoogleDriveOpenLineageEventPublisher($googleClient);
    }
    if (!empty($openLineageEventPublishers)) {
        $openLineageEventManager = new OpenLineageEventManager($openLineageEventPublishers, $eventPublisher, getenv("CORE_BASE_URL"));
        $messagingClient->setOpenLineageEventManager($openLineageEventManager);
        $cloudMessagingClient->setOpenLineageEventManager($openLineageEventManager);
        $distributedCacheClient->setOpenLineageEventManager($openLineageEventManager);
        $databaseClient->setOpenLineageEventManager($openLineageEventManager);
        $extendedHttpClient->setOpenLineageEventManager($openLineageEventManager);      
        $searchClient->setOpenLineageEventManager($openLineageEventManager);  
    }
    
    // Event listeners.
    $listeners = array(
        new IndexServiceListener($indexService, $photoService, $highlightService, $placeService, $eventPublisher, $scheduler),
        new CategoryServiceListener($categoryService, $placeService, $eventPublisher, $scheduler, $logger, getenv("MAX_HIGHLIGHTS_PER_CATEGORY_COUNT")),
        new FitnessServiceListener($fitnessService, $tripService, $placeService, $eventPublisher, $scheduler, $logger),
        new LifestyleServiceListener($lifestyleService, $configurationService, $eventPublisher, $scheduler, $logger, getenv("LIFESTYLE_RETENTION_DAYS")),
        new FlightServiceListener($flightService, $deviceService, $tripService, $calendarClient, $eventPublisher, $scheduler, $logger),
        new ForecastServiceListener($forecastService, $placeService, $eventPublisher, $scheduler, getenv("ACTUAL_WEATHER_FORECAST_DAYS_TO_CACHE")),
        new HighlightServiceListener($highlightService, $eventPublisher, $scheduler),
        new PhotoServiceListener($photoService, $distributedCacheClient, $eventPublisher, $scheduler),
        new PlaceServiceListener($placeService, $tripService, $categoryService, $photoService, $calendarClient, $eventPublisher, getenv("HIGHLIGHT_SCORE_MULTIPLIER"), getenv("PHOTO_SCORE_MULTIPLIER"), getenv("MAIN_HIGHLIGHT_QUALITY_MULTIPLIER"), getenv("INDOOR_PHOTO_RATIO")),
        new StatisticsServiceListener($statisticsService, $placeService, $tripService, $categoryService, $flightService, $eventPublisher, $scheduler),
        new CarRentalServiceListener($carRentalService, $tripService, $calendarClient),
        new StayServiceListener($stayService, $tripService, $calendarClient),
        new TimeTrackingServiceListener($timeTrackingService, $eventPublisher, $scheduler),
        new TripServiceListener($databaseClient, $tripService, $placeService, $stayService, $carRentalService, $flightService, $photoService, $highlightService, $calendarClient, $eventPublisher, $scheduler, getenv("MAX_HIGHLIGHTS_PER_TRIP_COUNT")),
        new YearServiceListener($yearService, $eventPublisher, $scheduler, $logger, getenv("MAX_HIGHLIGHTS_PER_YEAR_COUNT")),
        new DeviceServiceListener($deviceService, $tripService, $eventPublisher, $scheduler),
        new MonitoringServiceListener($monitoringService, $eventPublisher, $scheduler),
        new LabelServiceListener($labelService, $placeService, $configurationService, $eventPublisher, $scheduler, $logger, getenv("MAX_HIGHLIGHTS_PER_LABEL_COUNT"), $dynamicLabelConditionFactories),
        new TaskServiceListener($taskService, $tripService, $eventPublisher, $scheduler),
        new ExpenseServiceListener($expenseService, $eventPublisher, $scheduler, intval(getenv("VOUCHER_EXPIRING_NOTIFICATION_THRESHOLD")), intval(getenv("SUBSCRIPTION_EXPIRING_NOTIFICATION_THRESHOLD"))),
        new DocumentServiceListener($documentService, $eventPublisher, $scheduler, intval(getenv("DOCUMENT_EXPIRING_NOTIFICATION_THRESHOLD"))),
        new OpenLineageEventManagerListener($openLineageEventManager, getenv("CORE_BASE_URL")),
        new PlatformListener($eventPublisher, $scheduler, $distributedCacheClient, $extendedHttpClient)
    );
    $eventListener = new RabbitMQEventListener($messagingClient, $loggingContext, $logger, $openLineageEventManager, $listeners, getenv("WORKER_QUEUE_NAME"), getenv("RMQ_HEARTBEAT"));
    $eventPublisher->setDeviceService($deviceService);    
?>
