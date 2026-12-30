<?php
    namespace Core\Service\Expense;

    use OpenApi\Spec as OAS;
    
    #[OAS\Schema(
        component: "Expense",
        type: "object",
        description: "A class representing an expense",
        required: ["id", "description", "value", "currency", "exchangeRate", "type", "mainCurrencyValue"],
        properties: [
            new OAS\Property(
                property: "id",
                schema: new OAS\Schema(type: "string", description: "The unique identifier of the expense", example: "c799fd70-cbc1-4624-992f-a3c740706f8a")
            ),
            new OAS\Property(
                property: "description",
                schema: new OAS\Schema(type: "string", description: "The description of the expense", example: "Hierapolis Archeological Site")
            ),
            new OAS\Property(
                property: "value",
                schema: new OAS\Schema(description: "The value of the expense in the specified currency", type: "number", format: "float", example: 30)
            ),
            new OAS\Property(
                property: "currency",
                schema: new OAS\Schema(description: "The currency of the expense", ref: "#/components/schemas/ExpenseCurrency")
            ),
            new OAS\Property(
                property: "exchangeRate",
                schema: new OAS\Schema(description: "The exchange rate of the specified currency to the main currency at the time of expense creation", type: "number", format: "float", example: 25.21)
            ),
            new OAS\Property(
                property: "type",
                schema: new OAS\Schema(description: "The type of the expense", ref: "#/components/schemas/ExpenseType")
            ),
            new OAS\Property(
                property: "mainCurrencyValue",
                schema: new OAS\Schema(description: "The value of the expense in the main currency", type: "number", format: "float", example: 756.3)
            ),
            new OAS\Property(
                property: "subscription",
                schema: new OAS\Schema(description: "The subscription of the expense", ref: "#/components/schemas/Subscription")
            ),
            new OAS\Property(
                property: "debtors",
                schema: new OAS\Schema(description: "The users who owe the value of the expense", type: "array", items: new OAS\Schema\Items(ref: "#/components/schemas/User"))
            )
        ]
    )]
    class Expense implements \JsonSerializable { 
               
        private ?string $id;
        private readonly string $description;
        private readonly float $value;
        private readonly ExpenseCurrency $currency;
        private readonly float $exchangeRate;
        private readonly ExpenseType $type;
        private readonly float $mainCurrencyValue;
        private readonly ?Subscription $subscription;
        private array $debtors;

        public function __construct(?string $id, string $description, float $value, ExpenseCurrency $currency,
            float $exchangeRate, ExpenseType $type, float $mainCurrencyValue, ?Subscription $subscription, array $debtors) {
            $this->id = $id;
            $this->description = $description;
            $this->value = $value;
            $this->currency = $currency;
            $this->exchangeRate = $exchangeRate;
            $this->type = $type;
            $this->mainCurrencyValue = $mainCurrencyValue;
            $this->subscription = $subscription;
            $this->debtors = $debtors;
        }

        public function getId() : string {
            return $this->id;
        }

        public function setId(string $id) : void {
            $this->id = $id;
        }

        public function getDescription() : string {
            return $this->description;
        }

        public function getValue() : float {
            return $this->value;
        }

        public function getCurrency() : ExpenseCurrency {
            return $this->currency;
        }

        public function getExchangeRate() : float {
            return $this->exchangeRate;
        }

        public function getMainCurrencyValue() : float {
            return $this->mainCurrencyValue;
        }

        public function getType() : ExpenseType {
            return $this->type;
        }

        public function getSubscription() : ?Subscription {
            return $this->subscription;
        }

        public function getDebtors() : array {
            return $this->debtors;
        }

        public function setDebtors(array $debtors) : void {
            $this->debtors = $debtors;
        }

        #[\ReturnTypeWillChange]
        public function jsonSerialize() : mixed {
            return get_object_vars($this);
        }
    }
?>
