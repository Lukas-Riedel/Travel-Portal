package cz.lriedel.agent;

import com.fasterxml.jackson.databind.ObjectMapper;
import cz.lriedel.agent.client.CoreClient;
import cz.lriedel.agent.client.HttpEntityProvider;
import cz.lriedel.agent.client.IamClient;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.MutablePropertySources;
import org.springframework.core.env.PropertySource;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.DefaultUriBuilderFactory;
import org.springframework.web.util.UriBuilderFactory;

import java.util.Map;
import java.util.Objects;
import java.util.function.Supplier;
import java.util.function.UnaryOperator;

public class AgentApplicationContextInitializer implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    private static final String USER_CONFIGURATION_PROPERTY_SOURCE = "UserConfigurationPropertySource";
    private static final String INTERNAL_CONFIGURATION_PROPERTY_SOURCE = "InternalConfigurationPropertySource";

    private static final String SERVICE_IAM_URL_PROPERTY_PLACEHOLDER = "service.iam.url";
    private static final String SERVICE_CORE_URL_PROPERTY_PLACEHOLDER = "service.core.url";
    private static final String AGENT_CLIENT_ID_PROPERTY_PLACEHOLDER = "agent.client.id";
    private static final String AGENT_CLIENT_SECRET_PROPERTY_PLACEHOLDER = "agent.client.secret";
    private static final String AGENT_DEFAULT_USERNAME_PROPERTY_PLACEHOLDER = "agent.core.default.username";
    private static final String AGENT_DEFAULT_PASSWORD_PROPERTY_PLACEHOLDER = "agent.core.default.password";

    private static final String AGENT_CONFIGURATION_KEY = "agent";

    private final LoggingContext loggingContext = new LoggingContext();
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final UriBuilderFactory uriBuilderFactory = new DefaultUriBuilderFactory();

    @Override
    public void initialize(ConfigurableApplicationContext applicationContext) {
        ConfigurableEnvironment environment = applicationContext.getEnvironment();

        String coreUrl = Objects.requireNonNull(environment.getProperty(SERVICE_CORE_URL_PROPERTY_PLACEHOLDER), "The Core URL cannot be null.");
        String iamUrl = Objects.requireNonNull(environment.getProperty(SERVICE_IAM_URL_PROPERTY_PLACEHOLDER), "The IAM URL cannot be null.");

        String agentClientId = Objects.requireNonNull(environment.getProperty(AGENT_CLIENT_ID_PROPERTY_PLACEHOLDER),
                "The Agent Client ID cannot be null.");
        String agentClientSecret = Objects.requireNonNull(environment.getProperty(AGENT_CLIENT_SECRET_PROPERTY_PLACEHOLDER),
                "The Agent Client Secret cannot be null.");

        RestClient iamRestClient = RestClient.builder().baseUrl(iamUrl)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE).build();
        IamClient iamClient = new IamClient(iamRestClient, objectMapper, loggingContext);

        MutablePropertySources sources = environment.getPropertySources();
        sources.addAfter(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME,
                createPropertySource(INTERNAL_CONFIGURATION_PROPERTY_SOURCE, coreUrl,
                        () -> iamClient.createClientToken(agentClientId, agentClientSecret).getAccessToken(), UnaryOperator.identity()));

        String defaultUsername = Objects.requireNonNull(environment.getProperty(AGENT_DEFAULT_USERNAME_PROPERTY_PLACEHOLDER),
                "The Agent Default Username cannot be null.");
        String defaultPassword = Objects.requireNonNull(environment.getProperty(AGENT_DEFAULT_PASSWORD_PROPERTY_PLACEHOLDER),
                "The Agent Default Password cannot be null.");

        sources.addAfter(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME,
                createPropertySource(USER_CONFIGURATION_PROPERTY_SOURCE, coreUrl,
                        () -> iamClient.createUserToken(defaultUsername, defaultPassword).getAccessToken(),
                        properties -> (Map<String, Object>) properties.get(AGENT_CONFIGURATION_KEY)));
    }

    private PropertySource<?> createPropertySource(String name, String coreBaseUrl, Supplier<String> tokenSupplier,
            UnaryOperator<Map<String, Object>> propertiesExtractor) {
        RestClient coreRestClient = RestClient.builder().baseUrl(coreBaseUrl)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE).build();
        CoreClient coreClient = new CoreClient(coreRestClient, new HttpEntityProvider(objectMapper, loggingContext, tokenSupplier),
                uriBuilderFactory);

        return new MapPropertySource(name, propertiesExtractor.apply(coreClient.getConfiguration()));
    }
}
