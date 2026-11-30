package cz.lriedel.agent.model.args;

import cz.lriedel.agent.model.api.Photo;

import java.util.Objects;

public record PhotoFlaggedEventArgs(Photo photo) implements EventArgs {

    public PhotoFlaggedEventArgs {
        Objects.requireNonNull(photo, "The photo is required.");
    }
}
