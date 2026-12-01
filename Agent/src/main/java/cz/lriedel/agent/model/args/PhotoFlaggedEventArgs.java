package cz.lriedel.agent.model.args;

import cz.lriedel.agent.model.api.Photo;
import org.apache.commons.lang3.Validate;

import java.util.Objects;

public record PhotoFlaggedEventArgs(String albumName, Photo photo, boolean sendNotification) implements EventArgs {

    public PhotoFlaggedEventArgs {
        Validate.notBlank(albumName, "The album name cannot be blank.");
        Objects.requireNonNull(photo, "The photo is required.");
    }
}
