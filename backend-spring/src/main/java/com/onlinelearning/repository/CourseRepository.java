package com.onlinelearning.repository;

import com.onlinelearning.entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {
    List<Course> findByIsPublishedTrue();
    List<Course> findByTeacherId(Long teacherId);
    long countByIsPublishedTrue();

    @Query("SELECT c FROM Course c WHERE c.isPublished = true AND " +
           "(LOWER(c.title) LIKE LOWER(CONCAT('%',:search,'%')) OR " +
           " LOWER(c.description) LIKE LOWER(CONCAT('%',:search,'%')))")
    List<Course> searchPublished(@Param("search") String search);

    @Query("SELECT DISTINCT c.category FROM Course c WHERE c.isPublished = true AND c.category <> ''")
    List<String> findDistinctCategories();
}
