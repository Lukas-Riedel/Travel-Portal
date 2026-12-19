<?php
    namespace Core\Client\CloudMessaging;

    use Common\Client\Http\HttpClient;
    use Common\Client\Http\HttpMethod;
    use Common\CommonConstants;
    use Common\LoggingContext;
    use Core\Event\CloudMessagingEvent;
    use Core\Event\Event;
    use Core\OpenLineage\OpenLineageEventManager;
    use Core\Service\Authentication\AuthenticationService;
    use Core\Service\Device\DeviceType;
    use Monolog\Logger;

    class FirebaseCloudMessagingClient implements CloudMessagingClient {

        private const FCM_SEND_URL_FORMAT = "https://fcm.googleapis.com/v1/projects/%s/messages:send";
        
        private const OPENLINEAGE_DATASET_NAMESPACE_FORMAT = "fcm://%s";
        private const OPENLINEAGE_DATASET_NAME_FORMAT = "%s/%s";

        private readonly AuthenticationService $authenticationService;
        private readonly HttpClient $httpClient;
        private readonly LoggingContext $loggingContext;
        private readonly Logger $logger;

        private readonly string $projectId;

        private ?OpenLineageEventManager $openLineageEventManager;

        public function __construct(AuthenticationService $authenticationService, string $projectId, HttpClient $httpClient, LoggingContext $loggingContext, Logger $logger) {
            $this->authenticationService = $authenticationService;
            $this->projectId = $projectId;
            $this->httpClient = $httpClient;
            $this->loggingContext = $loggingContext;
            $this->logger = $logger;
            $this->openLineageEventManager = null;
        }

        public function setOpenLineageEventManager(OpenLineageEventManager $openLineageEventManager) : void {
            $this->openLineageEventManager = $openLineageEventManager;
        }

        public function publish(Event $event, array $deviceTokens) : void {
            foreach ($deviceTokens as &$deviceToken) {
                $payload = array(
                    "message" => array(
                        "token" => $deviceToken,
                        "android" => array(
                            "priority" => "high"
                        ),
                        "data" => array(
                            "headers" => json_encode((object) array(
                                CommonConstants::TRANSACTION_ID_HEADER => $this->loggingContext->getTransactionId()
                            )),
                            "event" => $event->getName(),
                            "args" => json_encode((object) $event->getArgs())
                        )
                    )
                );
                
                if ($this->openLineageEventManager !== null) {
                    $namespace = sprintf(self::OPENLINEAGE_DATASET_NAMESPACE_FORMAT, $this->projectId);
                    if ($event instanceof CloudMessagingEvent) {
                        foreach ($event->getSupportedDeviceTypes() as &$deviceType) {
                            $name = sprintf(self::OPENLINEAGE_DATASET_NAME_FORMAT, $deviceType->name, $event->getName());
                            $this->openLineageEventManager->getCurrentEvent()?->addOutput($namespace, $name, $this->getHierarchy($deviceType, $event), $event->getArgs());                        
                        }
                    }
                }
                
                $this->logger->debug("Publishing the '" . $event->getName() . "' event to FCM...", $payload);

                $response = $this->httpClient->executeRequest(HttpMethod::POST, sprintf(self::FCM_SEND_URL_FORMAT, $this->projectId),
                    array("Authorization: Bearer " . $this->authenticationService->getGoogleFcmAccessToken(), "Content-Type: application/json"), json_encode($payload));

                if (!is_array($response) || isset($response["error"])) {
                    $this->logger->error("FCM rejected the '" . $event->getName() . "' event.", array("response" => $response));
                }
            }
        }

        private function getHierarchy(DeviceType $deviceType, Event $event) : array {
            return array(
                array("type" => "Device", "name" => $deviceType),
                array("type" => "Event", "name" => $event->getName())
            );
        }
    }
?>
