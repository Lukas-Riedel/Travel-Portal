package cz.lriedel.agent.photo.compression;

import jakarta.annotation.PostConstruct;
import lombok.SneakyThrows;
import org.apache.commons.lang3.Validate;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Path;

@Service
@ConditionalOnExpression("!T(org.apache.commons.lang3.SystemUtils).IS_OS_WINDOWS")
class CJpegCompressionService implements JpegCompressionService {

    @PostConstruct
    void checkCJpegAvailable() {
        Validate.isTrue(isCJpegCommandAvailable(), "The 'cjpeg' command is not available.");
    }

    @SneakyThrows
    @Override
    public void compress(Path input, Path output, int quality) {
        Process cjpeg = new ProcessBuilder("cjpeg",
                "-quality", String.valueOf(quality),
                "-outfile", output.toAbsolutePath().toString(),
                "-progressive",
                "-optimize"
        ).start();

        Process djpeg = new ProcessBuilder("djpeg", input.toAbsolutePath().toString()).start();

        try (InputStream in = djpeg.getInputStream();
             OutputStream out = cjpeg.getOutputStream()) {
            in.transferTo(out);
        }

        ProcessUtils.waitForSuccess(djpeg, "djpeg");
        ProcessUtils.waitForSuccess(cjpeg, "cjpeg");
    }

    private boolean isCJpegCommandAvailable() {
        try {
            Process process = new ProcessBuilder("cjpeg", "-version").start();
            return process.waitFor() == 0;
        }
        catch (Exception e) {
            return false;
        }
    }
}
