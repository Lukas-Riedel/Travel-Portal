package cz.lriedel.agent.photo.fetcher;

import cz.lriedel.agent.photo.compression.JpegCompressionService;
import lombok.SneakyThrows;
import lombok.extern.slf4j.Slf4j;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

@Slf4j
class CompressingPhotoFetcher implements PhotoFetcher {

    private final PhotoFetcher photoFetcher;
    private final JpegCompressionService jpegCompressionService;
    private final float outputQuality;

    CompressingPhotoFetcher(PhotoFetcher photoFetcher, JpegCompressionService jpegCompressionService, float outputQuality) {
        this.photoFetcher = photoFetcher;
        this.jpegCompressionService = jpegCompressionService;
        this.outputQuality = outputQuality;
    }

    @SneakyThrows
    @Override
    public byte[] fetch(Path path) {
        byte[] data = photoFetcher.fetch(path);

        Path tempInput = Files.createTempFile(UUID.randomUUID().toString(), null);
        Path tempOutputWithoutMetadata = Files.createTempFile(UUID.randomUUID().toString(), null);

        try {
            Files.write(tempInput, data);
            jpegCompressionService.compress(tempInput, tempOutputWithoutMetadata, (int) (100 * outputQuality));

            return Files.readAllBytes(tempOutputWithoutMetadata);
        }
        finally {
            Files.deleteIfExists(tempInput);
            Files.deleteIfExists(tempOutputWithoutMetadata);
        }
    }
}
