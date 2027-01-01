<?php
    namespace Core\Event;

    class CloudMessagingEvent extends Event {

        private readonly array $requiredRoles;
        private readonly array $supportedDeviceTypes;       
        private readonly ?string $userId;

        public function __construct(string $name, array $requiredRoles, array $supportedDeviceTypes, array $args, ?string $userId = null) {
            parent::__construct($name, $args);
            $this->requiredRoles = $requiredRoles;
            $this->supportedDeviceTypes = $supportedDeviceTypes;
            $this->userId = $userId;
        }
        
        // TODO: Evaluate whether it makes sense to have the array here.
        public function getRequiredRoles() : array {
            return $this->requiredRoles;
        }

        public function getSupportedDeviceTypes() : array {
            return $this->supportedDeviceTypes;
        }

        public function getUserId() : ?string {
            return $this->userId;
        }
    }
?>