package com.onlinelearning.service;

import com.onlinelearning.entity.Course;
import com.onlinelearning.entity.Enrollment;
import com.onlinelearning.entity.User;
import com.onlinelearning.exception.BadRequestException;
import com.onlinelearning.exception.ResourceNotFoundException;
import com.onlinelearning.repository.CourseRepository;
import com.onlinelearning.repository.EnrollmentRepository;
import com.onlinelearning.repository.LessonRepository;
import com.onlinelearning.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class EnrollmentService {

    private static final Logger log = LoggerFactory.getLogger(EnrollmentService.class);

    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;
    private final LessonRepository lessonRepository;

    public EnrollmentService(EnrollmentRepository enrollmentRepository, CourseRepository courseRepository,
                             UserRepository userRepository, LessonRepository lessonRepository) {
        this.enrollmentRepository = enrollmentRepository;
        this.courseRepository = courseRepository;
        this.userRepository = userRepository;
        this.lessonRepository = lessonRepository;
    }

    public Enrollment enroll(Long courseId, Long studentId) {
        log.info("Enrolling studentId={} in courseId={}", studentId, courseId);

        if (enrollmentRepository.existsByStudentIdAndCourseId(studentId, courseId)) {
            log.warn("Enrollment rejected: student {} already enrolled in course {}", studentId, courseId);
            throw new BadRequestException("Already enrolled in this course");
        }

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found"));
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        Enrollment enrollment = Enrollment.builder()
                .student(student).course(course)
                .progress(0).completed(false)
                .build();

        enrollment = enrollmentRepository.save(enrollment);
        log.info("Student {} enrolled in course {}, enrollmentId={}", studentId, courseId, enrollment.getId());
        return enrollment;
    }

    public List<Map<String, Object>> getStudentCourses(Long studentId) {
        log.debug("Fetching enrolled courses for studentId={}", studentId);
        List<Enrollment> enrollments = enrollmentRepository.findByStudentId(studentId);
        List<Map<String, Object>> result = new ArrayList<>();

        for (Enrollment e : enrollments) {
            Map<String, Object> map = new LinkedHashMap<>();
            Course c = e.getCourse();
            map.put("id", c.getId());
            map.put("title", c.getTitle());
            map.put("description", c.getDescription());
            map.put("teacher", c.getTeacher());
            map.put("category", c.getCategory());
            map.put("thumbnail_url", c.getThumbnailUrl());
            map.put("level", c.getLevel());
            map.put("averageRating", c.getAverageRating());
            map.put("progress", e.getProgress());
            map.put("completed", e.getCompleted());
            map.put("completed_lessons", e.getCompletedLessons().size());
            map.put("total_lessons", lessonRepository.countByCourseId(c.getId()));
            map.put("enrolled_at", e.getCreatedAt());
            result.add(map);
        }

        log.info("Returned {} enrolled courses for studentId={}", result.size(), studentId);
        return result;
    }

    public Map<String, Object> checkEnrollment(Long courseId, Long studentId) {
        log.debug("Checking enrollment: studentId={}, courseId={}", studentId, courseId);
        boolean enrolled = enrollmentRepository.existsByStudentIdAndCourseId(studentId, courseId);
        Enrollment enrollment = enrolled ?
                enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId).orElse(null) : null;

        Map<String, Object> result = new HashMap<>();
        result.put("enrolled", enrolled);
        if (enrollment != null) {
            result.put("progress", enrollment.getProgress());
            result.put("completed", enrollment.getCompleted());
        }
        return result;
    }

    public void unenroll(Long courseId, Long studentId) {
        log.info("Unenrolling studentId={} from courseId={}", studentId, courseId);
        Enrollment enrollment = enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found"));
        enrollmentRepository.delete(enrollment);
        log.info("Student {} unenrolled from course {}", studentId, courseId);
    }
}
