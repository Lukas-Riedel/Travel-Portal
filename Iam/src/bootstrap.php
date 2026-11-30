<?php
    require_once(__DIR__ . "/../vendor/autoload.php");

    use Common\Client\Cache\RedisCacheClient;
    use Common\Client\Encryption\EncryptionClient;
    use Common\Client\Http\StandardHttpClient;
    use Common\LoggingContext;
    use Common\Service\Authentication\AuthenticationService;
    use Iam\Service\Certificate\CertificateService;
    use Iam\Service\Google\GoogleService;
    use Iam\Service\IbmCloud\IbmCloudService;
    use Iam\Service\Token\TokenService;
    use Iam\Service\User\UserService;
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
    $distributedCacheClient = new RedisCacheClient(getenv("REDIS_HOST"), getenv("REDIS_PORT"), getenv("REDIS_PASSWORD"));
    $httpClient = new StandardHttpClient(getenv("APP_NAME"), $loggingContext, $logger, array());
    $encryptionClient = new EncryptionClient(getenv("ENCRYPTION_PRIVATE_KEY"));
    $healthCheckables = array(
        $distributedCacheClient
    );

    // Services.
    $tokenService = new TokenService($httpClient, getenv("IAM_APP_CLIENT_ID"), getenv("INTERNAL_IAM_BASE_URL"));
    $userService = new UserService($tokenService, $httpClient, $distributedCacheClient, getenv("IAM_APP_CLIENT_ID"), getenv("IAM_BACKEND_CLIENT_ID"), getenv("IAM_BACKEND_CLIENT_SECRET"), getenv("INTERNAL_ADMIN_IAM_BASE_URL"));
    $googleService = new GoogleService($userService, $httpClient, $encryptionClient, $distributedCacheClient, getenv("FCM_PROJECT_ID"), getenv("FCM_PRIVATE_KEY_ID"), getenv("FCM_PRIVATE_KEY"), getenv("FCM_CLIENT_EMAIL"),
        getenv("FCM_CLIENT_ID"), getenv("GOOGLE_API_CLIENT_ID"), getenv("FCM_CLIENT_X509_CERTIFICATE_URL"), getenv("GOOGLE_API_CLIENT_SECRET"), getenv("IAM_BASE_URL"));
    $ibmCloudService = new IbmCloudService($httpClient, getenv("IBM_CLOUD_IAM_BASE_URL"), getenv("IBM_CLOUD_API_KEY"));
    $certificateService = new CertificateService($httpClient, getenv("INTERNAL_IAM_BASE_URL"));
    $authenticationService = new AuthenticationService($distributedCacheClient, $httpClient, "localhost", getenv("SERVICE_PORT"), getenv("IAM_APP_CLIENT_ID"), array_filter(explode(",", getenv("ALLOWLISTED_SERVICE_CLIENTS"))));
?>