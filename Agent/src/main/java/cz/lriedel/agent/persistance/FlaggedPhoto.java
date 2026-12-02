package cz.lriedel.agent.persistance;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
public class FlaggedPhoto {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "file_name", nullable = false)
    private String fileName;

    @Column(name = "photo_id", nullable = false)
    private String photoId;

    @Column(name = "created", nullable = false)
    private Instant created;

    @Column(name = "flagged", nullable = false)
    private Instant flagged;
}
