package cz.lriedel.agent.photo.compression;

import jakarta.annotation.PostConstruct;
import lombok.SneakyThrows;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.Validate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

@Slf4j
@Service
@ConditionalOnExpression("T(org.apache.commons.lang3.SystemUtils).IS_OS_WINDOWS")
class MozJpegCompressionService implements JpegCompressionService {

    private static final String MOZJPEG_WINDOWS_EXE_FILE_NAME = "mozjpeg_4.1.1_x64";
    private static final String MOZJPEG_WINDOWS_DOWNLOAD_URL = "https://mozjpeg.codelove.de/bin/" + MOZJPEG_WINDOWS_EXE_FILE_NAME + ".zip";

    private static final String MOJZPEG_DIRECTORY_NAME = "mozjpeg";

    private static final String ZIP_FILE_EXTENSION = ".zip";

    private final Path mozJpegDirectory;

    MozJpegCompressionService(@Value("${agent.core.data.directory}") Path dataDirectory) {
        this.mozJpegDirectory = dataDirectory.resolve(MOJZPEG_DIRECTORY_NAME);
    }

    @SneakyThrows
    @PostConstruct
    void installMozJpeg() {
        if (getCJpegExeFilePath().toFile().exists()) {
            log.info("MozJPEG is already installed, skipping the installation...");
            return;
        }

        Files.createDirectories(mozJpegDirectory);
        Path tempZip = Files.createTempFile(UUID.randomUUID().toString(), ZIP_FILE_EXTENSION);

        try (InputStream in = new URL(MOZJPEG_WINDOWS_DOWNLOAD_URL).openStream()) {
            Files.copy(in, tempZip, StandardCopyOption.REPLACE_EXISTING);
        }

        try (ZipInputStream zip = new ZipInputStream(Files.newInputStream(tempZip))) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                Path outPath = mozJpegDirectory.resolve(entry.getName());
                if (entry.isDirectory()) {
                    Files.createDirectories(outPath);
                }
                else {
                    Files.createDirectories(outPath.getParent());
                    Files.copy(zip, outPath, StandardCopyOption.REPLACE_EXISTING);
                }
                zip.closeEntry();
            }
        }

        Files.delete(tempZip);

        Validate.isTrue(getCJpegExeFilePath().toFile().exists(), "Installation failed. Unable to locate '" + getCJpegExeFilePath() + "'.");
        log.info("MozJPEG has been successfully installed...");
    }

    @SneakyThrows
    @Override
    public void compress(Path input, Path output, int quality) {
        Process cjpeg = new ProcessBuilder(getCJpegExeFilePath().toAbsolutePath().toString(),
                "-quality", String.valueOf(quality),
                "-outfile", output.toAbsolutePath().toString(),
                "-progressive",
                "-optimize"
        ).start();

        try (InputStream in = Files.newInputStream(input);
             OutputStream out = cjpeg.getOutputStream()) {
            in.transferTo(out);
        }

        ProcessUtils.waitForSuccess(cjpeg, "cjpeg");
    }

    private Path getCJpegExeFilePath() {
        return mozJpegDirectory.resolve(MOZJPEG_WINDOWS_EXE_FILE_NAME).resolve("shared").resolve("tools").resolve("cjpeg.exe");
    }
}
