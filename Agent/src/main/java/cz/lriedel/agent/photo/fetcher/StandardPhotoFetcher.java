package cz.lriedel.agent.photo.fetcher;

import lombok.SneakyThrows;

import java.io.FileInputStream;
import java.io.InputStream;
import java.nio.file.Path;

class StandardPhotoFetcher implements PhotoFetcher {

    @SneakyThrows
    @Override
    public byte[] fetch(Path path) {
        try (InputStream inputStream = new FileInputStream(path.toFile())) {
            return inputStream.readAllBytes();
        }
    }
}
