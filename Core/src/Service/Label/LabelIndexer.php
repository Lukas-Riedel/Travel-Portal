<?php
    namespace Core\Service\Label;

    use Core\Service\Index\DocumentBuffer;
    use Core\Service\Index\EntityIndexer;
    use Core\Service\Index\IndexableEntityType;
    use Core\Service\Index\IndexType;
    use Core\Service\Index\TranslatableTerm;

    class LabelIndexer implements EntityIndexer {

        private readonly LabelService $labelService;

        public function __construct(LabelService $labelService) {
            $this->labelService = $labelService;
        }

        public function index(DocumentBuffer $documentBuffer, IndexType $indexType, IndexableEntityType $entityType, ?string $entityId) : void {
            if ($indexType === IndexType::Composite && $entityType === IndexableEntityType::Label) {
                $labels = $entityId !== null
                    ? array($this->labelService->getLabel($entityId))
                    : $this->labelService->getAllLabels(array());

                foreach ($labels as &$label) {
                    $documentBuffer->add($label->getId(), array(TranslatableTerm::create($label->getName())), false);
                }
            }
        }
    }
?>