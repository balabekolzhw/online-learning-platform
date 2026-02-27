package com.onlinelearning.entity;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.onlinelearning.entity.enums.CourseLevel;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "courses")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    @Builder.Default
    private String description = "";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "teacher_id", nullable = false)
    private User teacher;

    @Builder.Default
    private String category = "";

    @Column(name = "thumbnail_url")
    @JsonProperty("thumbnail_url")
    @Builder.Default
    private String thumbnailUrl = "";

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private CourseLevel level = CourseLevel.BEGINNER;

    @ElementCollection
    @CollectionTable(name = "course_tags", joinColumns = @JoinColumn(name = "course_id"))
    @Column(name = "tag")
    @Builder.Default
    private List<String> tags = new ArrayList<>();

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<Rating> ratings = new ArrayList<>();

    @Column(name = "average_rating")
    @JsonProperty("averageRating")
    @Builder.Default
    private Double averageRating = 0.0;

    @Column(name = "is_published")
    @JsonProperty("isPublished")
    @Builder.Default
    private Boolean isPublished = true;

    @CreationTimestamp
    @Column(name = "created_at")
    @JsonProperty("created_at")
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    @JsonProperty("updated_at")
    private LocalDateTime updatedAt;

    public void updateAverageRating() {
        if (ratings == null || ratings.isEmpty()) {
            this.averageRating = 0.0;
        } else {
            double sum = ratings.stream().mapToInt(Rating::getRating).sum();
            this.averageRating = Math.round((sum / ratings.size()) * 10.0) / 10.0;
        }
    }
}
