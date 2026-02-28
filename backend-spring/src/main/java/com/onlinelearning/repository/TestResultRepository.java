package com.onlinelearning.repository;

import com.onlinelearning.entity.TestResult;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TestResultRepository extends JpaRepository<TestResult, Long> {
    List<TestResult> findByTestIdAndStudentIdOrderByCreatedAtDesc(Long testId, Long studentId);
    List<TestResult> findByTestIdOrderByCreatedAtDesc(Long testId);
    long countByStudentId(Long studentId);
    long countByStudentIdAndPassedTrue(Long studentId);
}
