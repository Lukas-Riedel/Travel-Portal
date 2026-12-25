<?php
    use Core\Event\Event;

    $eventPublisher->publish(Event::AllDynamicLabelsInvalidated());
?>
