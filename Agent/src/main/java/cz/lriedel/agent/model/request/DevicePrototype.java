package cz.lriedel.agent.model.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import cz.lriedel.agent.model.api.DeviceType;
import lombok.Builder;
import org.apache.commons.lang3.Validate;
import org.springframework.lang.Nullable;

import java.util.Locale;

@Builder
public record DevicePrototype(String id, String name, @Nullable Object data) {

    public DevicePrototype {
        Validate.notBlank(id, "The device identifier cannot be blank.");
        Validate.notBlank(name, "The device name cannot be blank.");
    }

    @JsonProperty
    public String type() {
        return DeviceType.AGENT.getValue();
    }

    @JsonProperty
    public String language() {
        return Locale.getDefault().getLanguage();
    }
}
