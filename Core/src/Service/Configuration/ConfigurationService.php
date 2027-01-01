<?php
    namespace Core\Service\Configuration;

    use Core\Client\Database\DatabaseClient;
    use Core\Client\Database\TransactionManager;
    use Core\Event\Event;
    use Core\Event\EventPublisher;

    // TODO: Define a strategy for initializing system default configuration entries on fresh install and migrating them when keys are added or removed.
    class ConfigurationService {

        private readonly ConfigurationMapper $configurationMapper;
        private readonly EventPublisher $eventPublisher;
        private readonly TransactionManager $transactionManager;

        private readonly string $rabbitMqHost;
        private readonly string $rabbitMqPort;
        private readonly string $rabbitMqVhost;
        private readonly string $rabbitMqUser;
        private readonly string $rabbitMqPassword;
        private readonly string $defaultUsername;
        private readonly string $defaultPassword;

        public function __construct(DatabaseClient $databaseClient, EventPublisher $eventPublisher,
            string $rabbitMqHost, string $rabbitMqPort, string $rabbitMqVhost, string $rabbitMqUser, string $rabbitMqPassword,
            string $defaultUsername, string $defaultPassword) {
            $this->configurationMapper = new ConfigurationMapper($databaseClient);
            $this->eventPublisher = $eventPublisher;
            $this->transactionManager = $databaseClient;
            $this->rabbitMqHost = $rabbitMqHost;
            $this->rabbitMqPort = $rabbitMqPort;
            $this->rabbitMqVhost = $rabbitMqVhost;
            $this->rabbitMqUser = $rabbitMqUser;
            $this->rabbitMqPassword = $rabbitMqPassword;
            $this->defaultUsername = $defaultUsername;
            $this->defaultPassword = $defaultPassword;
        }
        
        public function getAllConfigurationEntries(bool $allowPrivate) : mixed {
            return $this->configurationMapper->selectAllConfigurationEntries($allowPrivate);
        }
        
        public function getConfigurationEntry(string $key) : mixed {
            return $this->configurationMapper->selectConfigurationEntry($key);
        }

        public function getAgentConfigurationEntries() : mixed {
            return array(
                "spring.rabbitmq.host" => $this->rabbitMqHost,
                "spring.rabbitmq.port" => $this->rabbitMqPort,
                "spring.rabbitmq.virtual-host" => $this->rabbitMqVhost,
                "spring.rabbitmq.username" => $this->rabbitMqUser,
                "spring.rabbitmq.password" => $this->rabbitMqPassword,
                "agent.core.default.username" => $this->defaultUsername,
                "agent.core.default.password" => $this->defaultPassword
            );
        }

        // TODO: The value for a given key is not validated and can be anything. This must be solved through typed hydration - deserializing configuration entries from plain arrays into strongly-typed objects, which will make structural validation a natural byproduct of the PHP type system.
        public function updateConfigurationEntry(string $key, mixed $value) : bool {
            $wasUpdated = true;
            $this->transactionManager->executeAtomically(function() use(&$wasUpdated, &$key, &$value) {
                $oldEntry = $this->configurationMapper->selectConfigurationEntry($key);
                $wasUpdated &= $this->configurationMapper->updateConfigurationEntry($key, $value);
                if ($wasUpdated) {
                    $this->eventPublisher->publish(Event::ConfigurationEntryUpdated($key, $oldEntry));
                }                
            });
            return $wasUpdated;
        }
    }
?>