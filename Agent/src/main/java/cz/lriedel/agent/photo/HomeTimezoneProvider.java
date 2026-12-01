package cz.lriedel.agent.photo;

import cz.lriedel.agent.client.CoreClient;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Component;

import java.time.ZoneId;
import java.util.Map;

@Component
public class HomeTimezoneProvider {

    private static final String HOME_LOCATION_CONFIGURATION_KEY = "homeLocation";
    private static final String TIMEZONE_HOME_LOCATION_CONFIGURATION_KEY = "timezone";

    private final CoreClient coreClient;

    @Nullable
    private ZoneId timezone;

    public HomeTimezoneProvider(CoreClient coreClient) {
        this.coreClient = coreClient;
    }

    public ZoneId getTimezone() {
        if (timezone == null) {
            timezone = ZoneId.of(((Map<String, Object>) coreClient.getConfiguration().get(HOME_LOCATION_CONFIGURATION_KEY)).get(
                TIMEZONE_HOME_LOCATION_CONFIGURATION_KEY).toString());
        }

        return timezone;
    }
}
