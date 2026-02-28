package com.onlinelearning.repository;

import com.onlinelearning.entity.Test;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TestRepository extends JpaRepository<Test, Long> {
    List<Test> findByCourseId(Long courseId);
    void deleteByCourseId(Long courseId);
}
