package com.onlinelearning.service;

import com.onlinelearning.dto.request.LessonRequest;
import com.onlinelearning.entity.Course;
import com.onlinelearning.entity.Enrollment;
import com.onlinelearning.entity.Lesson;
import com.onlinelearning.entity.enums.Role;
import com.onlinelearning.exception.BadRequestException;
import com.onlinelearning.exception.ForbiddenException;
import com.onlinelearning.exception.ResourceNotFoundException;
import com.onlinelearning.repository.CourseRepository;
import com.onlinelearning.repository.EnrollmentRepository;
import com.onlinelearning.repository.LessonRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class LessonService {

    private static final Logger log = LoggerFactory.getLogger(LessonService.class);

    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    public LessonService(LessonRepository lessonRepository, CourseRepository courseRepository,
                         EnrollmentRepository enrollmentRepository) {
        this.lessonRepository = lessonRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    public Lesson createLesson(LessonRequest request, Long userId, Role role) {
        log.info("Creating lesson: title={}, courseId={}", request.getTitle(), request.getCourse_id());
        Course course = courseRepository.findById(request.getCourse_id())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found"));
        checkOwnership(course, userId, role);

        Lesson lesson = Lesson.builder()
                .course(course)
                .title(request.getTitle())
                .content(request.getContent() != null ? request.getContent() : "")
                .videoUrl(request.getVideo_url() != null ? request.getVideo_url() : "")
                .orderNumber(request.getOrder_number() != null ? request.getOrder_number() : 1)
                .duration(request.getDuration() != null ? request.getDuration() : 0)
                .build();

        lesson = lessonRepository.save(lesson);
        log.info("Lesson created: id={}, courseId={}", lesson.getId(), course.getId());
        return lesson;
    }

    public Lesson updateLesson(Long id, LessonRequest request, Long userId, Role role) {
        log.info("Updating lesson id={}", id);
        Lesson lesson = findById(id);
        checkOwnership(lesson.getCourse(), userId, role);

        if (request.getTitle() != null) lesson.setTitle(request.getTitle());
        if (request.getContent() != null) lesson.setContent(request.getContent());
        if (request.getVideo_url() != null) lesson.setVideoUrl(request.getVideo_url());
        if (request.getOrder_number() != null) lesson.setOrderNumber(request.getOrder_number());
        if (request.getDuration() != null) lesson.setDuration(request.getDuration());

        lesson = lessonRepository.save(lesson);
        log.info("Lesson updated: id={}", id);
        return lesson;
    }

    public void deleteLesson(Long id, Long userId, Role role) {
        log.info("Deleting lesson id={}", id);
        Lesson lesson = findById(id);
        checkOwnership(lesson.getCourse(), userId, role);
        lessonRepository.delete(lesson);
        log.info("Lesson deleted: id={}", id);
    }

    public Lesson getLessonById(Long id, Long userId, Role role) {
        log.debug("Fetching lesson id={} for userId={}", id, userId);
        Lesson lesson = findById(id);

        if (role == Role.STUDENT) {
            boolean enrolled = enrollmentRepository.existsByStudentIdAndCourseId(userId, lesson.getCourse().getId());
            if (!enrolled) {
                log.warn("Access denied: student {} not enrolled in course {}", userId, lesson.getCourse().getId());
                throw new ForbiddenException("You must be enrolled to view this lesson");
            }
        }

        return lesson;
    }

    public Map<String, Object> completeLesson(Long lessonId, Long studentId) {
        log.info("Completing lesson id={} for studentId={}", lessonId, studentId);
        Lesson lesson = findById(lessonId);

        Enrollment enrollment = enrollmentRepository
                .findByStudentIdAndCourseId(studentId, lesson.getCourse().getId())
                .orElseThrow(() -> {
                    log.warn("Enrollment not found: studentId={}, courseId={}", studentId, lesson.getCourse().getId());
                    return new BadRequestException("Not enrolled in this course");
                });

        if (!enrollment.getCompletedLessons().contains(lesson)) {
            enrollment.getCompletedLessons().add(lesson);
        }

        long totalLessons = lessonRepository.countByCourseId(lesson.getCourse().getId());
        int progress = totalLessons > 0
                ? (int) Math.round((double) enrollment.getCompletedLessons().size() / totalLessons * 100)
                : 0;
        enrollment.setProgress(progress);
        enrollment.setCompleted(progress == 100);

        enrollmentRepository.save(enrollment);
        log.info("Lesson completed: lessonId={}, progress={}%, completed={}", lessonId, progress, enrollment.getCompleted());

        Map<String, Object> result = new HashMap<>();
        result.put("progress", progress);
        result.put("completed", enrollment.getCompleted());
        return result;
    }

    private Lesson findById(Long id) {
        return lessonRepository.findById(id)
                .orElseThrow(() -> {
                    log.warn("Lesson not found: id={}", id);
                    return new ResourceNotFoundException("Lesson not found");
                });
    }

    private void checkOwnership(Course course, Long userId, Role role) {
        if (role != Role.ADMIN && !course.getTeacher().getId().equals(userId)) {
            log.warn("Access denied: userId={} not owner of course id={}", userId, course.getId());
            throw new ForbiddenException("Access denied");
        }
    }
}
