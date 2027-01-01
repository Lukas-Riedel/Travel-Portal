package cz.lriedel.agent.client;

import com.fasterxml.jackson.databind.ObjectMapper;
import cz.lriedel.agent.LoggingContext;
import cz.lriedel.agent.model.api.IamResponse;
import cz.lriedel.agent.model.request.TokenPrototype;
import lombok.SneakyThrows;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import static cz.lriedel.agent.AgentApplicationConfiguration.IAM_SERVICE_QUALIFIER;
import static cz.lriedel.agent.LoggingContext.TRANSACTION_ID_HEADER;

@Component
public class IamClient {

    private static final String DEFAULT_TOKEN_SCOPE = "openid offline_access";

    private static final String CREATE_TOKEN_ENDPOINT_PATH = "/token";

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final LoggingContext loggingContext;

    public IamClient(@Qualifier(IAM_SERVICE_QUALIFIER) RestClient restClient, ObjectMapper objectMapper, LoggingContext loggingContext) {
        this.restClient = restClient;
        this.objectMapper = objectMapper;
        this.loggingContext = loggingContext;
    }

    @SneakyThrows
    public IamResponse createUserToken(String username, String password) {
        TokenPrototype tokenPrototype = TokenPrototype.builder().username(username).password(password).scope(DEFAULT_TOKEN_SCOPE).build();

        return sendTokenRequest(tokenPrototype);
    }

    @SneakyThrows
    public IamResponse createClientToken(String clientId, String clientSecret) {
        TokenPrototype tokenPrototype = TokenPrototype.builder().clientId(clientId).clientSecret(clientSecret).build();

        return sendTokenRequest(tokenPrototype);
    }

    @SneakyThrows
    public IamResponse createToken(String refreshToken) {
        TokenPrototype tokenPrototype = TokenPrototype.builder().refreshToken(refreshToken).scope(DEFAULT_TOKEN_SCOPE).build();

        return sendTokenRequest(tokenPrototype);
    }

    @SneakyThrows
    private IamResponse sendTokenRequest(TokenPrototype tokenPrototype) {
        HttpHeaders httpHeaders = new HttpHeaders();
        String transactionId = loggingContext.getTransactionId();
        if (transactionId != null) {
            httpHeaders.add(TRANSACTION_ID_HEADER, transactionId);
        }

        HttpEntity<byte[]> request = new HttpEntity<>(objectMapper.writeValueAsBytes(tokenPrototype), httpHeaders);
        return restClient.post().uri(CREATE_TOKEN_ENDPOINT_PATH)
                .headers(headers -> headers.putAll(request.getHeaders())).body(request.getBody())
                .retrieve().requiredBody(IamResponse.class);
    }
}
