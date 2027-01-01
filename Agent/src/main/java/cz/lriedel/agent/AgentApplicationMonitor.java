package cz.lriedel.agent;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

@Slf4j
@Component
class AgentApplicationMonitor {

    private final AtomicInteger activeEvents = new AtomicInteger(0);
    private final AtomicBoolean shutdownRequested = new AtomicBoolean(false);

    void onEventProcessingStarted() {
        activeEvents.incrementAndGet();
    }

    void onEventProcessingEnded() {
        if (activeEvents.decrementAndGet() == 0 && shutdownRequested.get()) {
            log.info("No other event is being processed. Shutting down the application...");
            System.exit(0);
        }
    }

    void requestShutdown() {
        shutdownRequested.set(true);
    }
}
