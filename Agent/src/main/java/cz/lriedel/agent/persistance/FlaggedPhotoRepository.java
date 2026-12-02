package cz.lriedel.agent.persistance;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

public interface FlaggedPhotoRepository extends JpaRepository<FlaggedPhoto, String> {

    List<FlaggedPhoto> findByFileName(String fileName);

    @Modifying
    @Transactional
    long deleteByFlaggedBefore(Instant timestamp);
}
