package cz.lriedel.agent.photo.compression;

import java.nio.file.Path;

public interface JpegCompressionService {

    void compress(Path input, Path output, int quality);
}
