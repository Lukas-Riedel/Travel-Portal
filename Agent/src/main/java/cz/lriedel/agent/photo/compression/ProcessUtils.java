package cz.lriedel.agent.photo.compression;

import lombok.AccessLevel;
import lombok.NoArgsConstructor;
import lombok.SneakyThrows;

@NoArgsConstructor(access = AccessLevel.PRIVATE)
final class ProcessUtils {

    @SneakyThrows
    static void waitForSuccess(Process process, String processName) {
        String error = new String(process.getErrorStream().readAllBytes());

        int exitCode = process.waitFor();
        if (exitCode != 0) {
            throw new IllegalStateException(processName + " failed with exit code " + exitCode + ". Reason: " + error);
        }
    }
}
