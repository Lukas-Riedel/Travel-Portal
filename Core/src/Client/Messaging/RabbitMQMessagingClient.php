<?php
    namespace Core\Client\Messaging;

    use Common\Client\HealthCheckable;
    use Common\CommonConstants;
    use Common\LoggingContext;
    use Core\Client\Database\TransactionManager;
    use Core\Event\Event;
    use Core\Event\EventPriority;
    use Core\OpenLineage\OpenLineageEventManager;
    use Monolog\Logger;
    use PhpAmqpLib\Channel\AMQPChannel;
    use PhpAmqpLib\Connection\AMQPStreamConnection;
    use PhpAmqpLib\Message\AMQPMessage;
    use PhpAmqpLib\Wire\AMQPTable;

    class RabbitMQMessagingClient implements MessagingClient, HealthCheckable {

        private const SEND_HEARTBEAT_FILE = "/tmp/timeout";
        private const SEND_HEARTBEAT_THRESHOLD_SECONDS = 10;
        private const APPLICATION_TIMEOUT_SECONDS = 600;

        private const OPENLINEAGE_DATASET_NAMESPACE_FORMAT = "rmq://%s:%s/%s";
        private const OPENLINEAGE_DATASET_NAME_FORMAT = "%s/%s";
        private const OPENLINEAGE_TEMPORARY_DATASET_TYPE = array("datasetType" => "JOB_OUTPUT", "subType" => "TEMPORARY");

        private readonly TransactionManager $transactionManager;
        private readonly LoggingContext $loggingContext;
        private readonly Logger $logger;

        private readonly string $host;
        private readonly string $port;
        private readonly string $vhost;
        private readonly string $user;
        private readonly string $password;
        private readonly int $heartbeatSeconds;
        private readonly int $prefetchCount;

        private ?AMQPStreamConnection $connection;
        private ?AMQPChannel $producerChannel;
        private ?AMQPChannel $consumerChannel;
        private ?OpenLineageEventManager $openLineageEventManager;

        private ?int $lastHeartbeatTimestamp;

        public function __construct(string $host, string $port, string $vhost, string $user, string $password, int $heartbeatSeconds, int $prefetchCount,
            TransactionManager $transactionManager, LoggingContext $loggingContext, Logger $logger) {
            $this->host = $host;
            $this->port = $port;
            $this->vhost = $vhost;
            $this->user = $user;
            $this->password = $password;
            $this->heartbeatSeconds = $heartbeatSeconds;
            $this->prefetchCount = $prefetchCount;
            $this->connection = null;
            $this->producerChannel = null;
            $this->consumerChannel = null;
            $this->loggingContext = $loggingContext;
            $this->logger = $logger;
            $this->transactionManager = $transactionManager;
            $this->openLineageEventManager = null;
            $this->lastHeartbeatTimestamp = null;
        }

        public function __destruct() {
            if ($this->producerChannel !== null) {
                $this->producerChannel->close();
            }
            if ($this->consumerChannel !== null) {
                $this->consumerChannel->close();
            }
            if ($this->connection !== null) {
                $this->connection->close();
            }
        }

        public function setOpenLineageEventManager(OpenLineageEventManager $openLineageEventManager) : void {
            $this->openLineageEventManager = $openLineageEventManager;
        }

        public function getServiceName() : string {
            return "rabbitmq";
        }

        public function isHealthy() : bool {
            try {
                $this->init();
                return $this->connection->isConnected();
            }
            catch (\Throwable $e) {
                return false;
            }
        }

        public function heartbeat() : void {
            if ($this->connection !== null) {
                $secondsSinceLastHeartbeat = time() - ($this->lastHeartbeatTimestamp ?? 0);

                if ($secondsSinceLastHeartbeat > self::SEND_HEARTBEAT_THRESHOLD_SECONDS) {
                    file_put_contents(self::SEND_HEARTBEAT_FILE, time() + self::APPLICATION_TIMEOUT_SECONDS);
                    $this->connection->checkHeartBeat();
                    $this->lastHeartbeatTimestamp = time();
                }
            }
        }

        public function publish(string $queueName, Event $event, ?EventPriority $eventPriority = null) : void {
            $atomicExecution = $this->transactionManager->getCurentAtomicExecution();
            if ($atomicExecution !== null) {
                // Delay publishing to the end of the transaction.
                $atomicExecution->addAfterCommitCallback(function() use(&$queueName, &$event, &$eventPriority) { 
                    $this->doPublish($queueName, $event, $eventPriority); 
                });
            }
            else {
                $this->doPublish($queueName, $event, $eventPriority);
            }
        }

        public function consume(string $queueName, array $event) : void {
            $this->addOpenLineageDataset($queueName, $event["name"], $event["args"] ?? array(), false);
        }

        private function doPublish(string $queueName, Event $event, ?EventPriority $eventPriority = null) : void {
            $this->init();

            $json = json_encode($event, JSON_UNESCAPED_UNICODE);

            $messageHeaders = array("content_type" => "application/json");
            if ($eventPriority !== null) {
                $messageHeaders["priority"] = $eventPriority->value;
            }

            $transactionId = $this->loggingContext->getTransactionId();
            if ($transactionId !== null) {
                $messageHeaders["application_headers"] = new AMQPTable(array(CommonConstants::TRANSACTION_ID_HEADER => $transactionId));
            }

            $this->addOpenLineageDataset($queueName, $event->getName(), $event->getArgs(), true);

            $this->logger->debug("Publishing the '" . $event->getName() . "' event to RabbitMQ...", json_decode($json, true));

            $this->producerChannel->basic_publish(new AMQPMessage($json, $messageHeaders), "", $queueName);
        }

        public function getConsumerChannel() : AMQPChannel {
            $this->init();
            
            return $this->consumerChannel;
        }

        private function addOpenLineageDataset(string $queueName, string $eventName, array $args, bool $isOutput) : void {
            if ($this->openLineageEventManager !== null) {
                $namespace = sprintf(self::OPENLINEAGE_DATASET_NAMESPACE_FORMAT, $this->host, $this->port, $this->vhost);
                $name = sprintf(self::OPENLINEAGE_DATASET_NAME_FORMAT, $queueName, $eventName);
                $openLineageEvent = $this->openLineageEventManager->getCurrentEvent();
                
                if ($isOutput) {
                    $openLineageEvent?->addOutput($namespace, $name, $this->getHierarchy($queueName, $eventName), $args, self::OPENLINEAGE_TEMPORARY_DATASET_TYPE);
                }
                else {
                    $openLineageEvent?->addInput($namespace, $name, $this->getHierarchy($queueName, $eventName), $args, self::OPENLINEAGE_TEMPORARY_DATASET_TYPE);
                }
            }
        }

        private function getHierarchy(string $queueName, string $eventName) : array {
            return array(
                array("type" => "Queue", "name" => $queueName),
                array("type" => "Event", "name" => $eventName)
            );
        }

        private function init() : void {
            if ($this->connection === null || $this->producerChannel === null) {                    
                $this->connection = new AMQPStreamConnection($this->host, $this->port, $this->user, $this->password, $this->vhost,
                    false, "AMQPLAIN", null, "en_US", round(1.2 * $this->heartbeatSeconds), round(1.2 * $this->heartbeatSeconds),
                    null, true, $this->heartbeatSeconds);
                $this->producerChannel = $this->connection->channel();
                $this->consumerChannel = $this->connection->channel();
                $this->consumerChannel->basic_qos(null, $this->prefetchCount, null);
                $this->lastHeartbeatTimestamp = time();
            }
        }
    }
?>