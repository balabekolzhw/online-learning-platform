package com.onlinelearning.service;

import com.onlinelearning.dto.request.CourseRequest;
import com.onlinelearning.dto.request.RatingRequest;
import com.onlinelearning.entity.Course;
import com.onlinelearning.entity.Rating;
import com.onlinelearning.entity.User;
import com.onlinelearning.entity.enums.CourseLevel;
import com.onlinelearning.entity.enums.Role;
import com.onlinelearning.exception.BadRequestException;
import com.onlinelearning.exception.ForbiddenException;
import com.onlinelearning.exception.ResourceNotFoundException;
import com.onlinelearning.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class CourseService {

    private static final Logger log = LoggerFactory.getLogger(CourseService.class);

    private final CourseRepository courseRepository;
    private final UserRepository userRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final TestRepository testRepository;

    public CourseService(CourseRepository courseRepository, UserRepository userRepository,
                         LessonRepository lessonRepository, EnrollmentRepository enrollmentRepository,
                         TestRepository testRepository) {
        this.courseRepository = courseRepository;
        this.userRepository = userRepository;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.testRepository = testRepository;
    }

    public List<Map<String, Object>> getAllCourses(String search, String category, String level,
                                                    String sort, boolean isAdmin) {
        log.info("Fetching courses: search={}, category={}, level={}, sort={}", search, category, level, sort);

        List<Course> courses;
        if (search != null && !search.isBlank()) {
            courses = isAdmin ? courseRepository.findAll() : courseRepository.searchPublished(search);
        } else {
            courses = isAdmin ? courseRepository.findAll() : courseRepository.findByIsPublishedTrue();
        }

        if (category != null && !category.isBlank()) {
            courses = courses.stream().filter(c -> category.equalsIgnoreCase(c.getCategory())).toList();
        }
        if (level != null && !level.isBlank()) {
            courses = courses.stream().filter(c -> level.equalsIgnoreCase(c.getLevel().getValue())).toList();
        }

        List<Map<String, Object>> result = new ArrayList<>();
        for (Course course : courses) {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", course.getId());
            map.put("title", course.getTitle());
            map.put("description", course.getDescription());
            map.put("teacher", course.getTeacher());
            map.put("category", course.getCategory());
            map.put("thumbnail_url", course.getThumbnailUrl());
            map.put("level", course.getLevel());
            map.put("tags", course.getTags());
            map.put("averageRating", course.getAverageRating());
            map.put("ratings", course.getRatings());
            map.put("isPublished", course.getIsPublished());
            map.put("created_at", course.getCreatedAt());
            map.put("student_count", enrollmentRepository.countByCourseId(course.getId()));
            map.put("lesson_count", lessonRepository.countByCourseId(course.getId()));
            result.add(map);
        }

        if ("rating".equals(sort)) {
            result.sort((a, b) -> Double.compare((Double) b.get("averageRating"), (Double) a.get("averageRating")));
        } else if ("popular".equals(sort)) {
            result.sort((a, b) -> Long.compare((Long) b.get("student_count"), (Long) a.get("student_count")));
        }

        log.info("Returned {} courses", result.size());
        return result;
    }

    public Course getCourseById(Long id) {
        log.debug("Fetching course id={}", id);
        return courseRepository.findById(id)
                .orElseThrow(() -> {
                    log.warn("Course not found: id={}", id);
                    return new ResourceNotFoundException("Course not found");
                });
    }

    public Course createCourse(CourseRequest request, Long teacherId) {
        log.info("Creating course: title={}, teacherId={}", request.getTitle(), teacherId);
        User teacher = userRepository.findById(teacherId)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found"));

        Course course = Course.builder()
                .title(request.getTitle())
                .description(request.getDescription() != null ? request.getDescription() : "")
                .teacher(teacher)
                .category(request.getCategory() != null ? request.getCategory() : "")
                .thumbnailUrl(request.getThumbnail_url() != null ? request.getThumbnail_url() : "")
                .level(request.getLevel() != null ? CourseLevel.fromValue(request.getLevel()) : CourseLevel.BEGINNER)
                .tags(request.getTags() != null ? request.getTags() : new ArrayList<>())
                .build();

        course = courseRepository.save(course);
        log.info("Course created: id={}, title={}", course.getId(), course.getTitle());
        return course;
    }

    public Course updateCourse(Long id, CourseRequest request, Long userId, Role role) {
        log.info("Updating course id={} by userId={}", id, userId);
        Course course = getCourseById(id);
        checkOwnership(course, userId, role);

        if (request.getTitle() != null) course.setTitle(request.getTitle());
        if (request.getDescription() != null) course.setDescription(request.getDescription());
        if (request.getCategory() != null) course.setCategory(request.getCategory());
        if (request.getThumbnail_url() != null) course.setThumbnailUrl(request.getThumbnail_url());
        if (request.getLevel() != null) course.setLevel(CourseLevel.fromValue(request.getLevel()));
        if (request.getTags() != null) course.setTags(request.getTags());

        course = courseRepository.save(course);
        log.info("Course updated: id={}", course.getId());
        return course;
    }

    @Transactional
    public void deleteCourse(Long id, Long userId, Role role) {
        log.info("Deleting course id={} by userId={}", id, userId);
        Course course = getCourseById(id);
        checkOwnership(course, userId, role);

        lessonRepository.deleteByCourseId(id);
        testRepository.deleteByCourseId(id);
        enrollmentRepository.deleteByCourseId(id);
        courseRepository.delete(course);
        log.info("Course deleted with cascades: id={}", id);
    }

    public Course togglePublish(Long id, Long userId, Role role) {
        log.info("Toggling publish for course id={}", id);
        Course course = getCourseById(id);
        checkOwnership(course, userId, role);
        course.setIsPublished(!course.getIsPublished());
        course = courseRepository.save(course);
        log.info("Course id={} published={}", id, course.getIsPublished());
        return course;
    }

    public Course rateCourse(Long courseId, RatingRequest request, Long studentId) {
        log.info("Rating course id={} by studentId={}, rating={}", courseId, studentId, request.getRating());
        Course course = getCourseById(courseId);

        if (!enrollmentRepository.existsByStudentIdAndCourseId(studentId, courseId)) {
            log.warn("Rating rejected: student {} not enrolled in course {}", studentId, courseId);
            throw new BadRequestException("You must be enrolled to rate this course");
        }

        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        Optional<Rating> existing = course.getRatings().stream()
                .filter(r -> r.getStudent().getId().equals(studentId)).findFirst();

        if (existing.isPresent()) {
            existing.get().setRating(request.getRating());
            existing.get().setReview(request.getReview() != null ? request.getReview() : "");
            log.info("Updated existing rating for course id={}", courseId);
        } else {
            Rating rating = Rating.builder()
                    .course(course).student(student)
                    .rating(request.getRating())
                    .review(request.getReview() != null ? request.getReview() : "")
                    .build();
            course.getRatings().add(rating);
            log.info("Added new rating for course id={}", courseId);
        }

        course.updateAverageRating();
        course = courseRepository.save(course);
        log.info("Course id={} new averageRating={}", courseId, course.getAverageRating());
        return course;
    }

    public List<Map<String, Object>> getCourseStudents(Long courseId, Long userId, Role role) {
        log.info("Fetching students for course id={}", courseId);
        Course course = getCourseById(courseId);
        checkOwnership(course, userId, role);

        return enrollmentRepository.findByCourseId(courseId).stream().map(e -> {
            Map<String, Object> map = new HashMap<>();
            map.put("student", e.getStudent());
            map.put("progress", e.getProgress());
            map.put("completed", e.getCompleted());
            map.put("completed_lessons", e.getCompletedLessons().size());
            map.put("total_lessons", lessonRepository.countByCourseId(courseId));
            map.put("enrolled_at", e.getCreatedAt());
            return map;
        }).toList();
    }

    public List<String> getCategories() {
        log.debug("Fetching course categories");
        return courseRepository.findDistinctCategories();
    }

    public Map<String, Object> getStats() {
        log.debug("Fetching platform stats");
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalCourses", courseRepository.countByIsPublishedTrue());
        stats.put("totalEnrollments", enrollmentRepository.count());
        stats.put("totalTeachers", userRepository.countByRole(Role.TEACHER));
        return stats;
    }

    public List<Map<String, Object>> getTeacherCourses(Long teacherId) {
        log.info("Fetching courses for teacherId={}", teacherId);
        List<Course> courses = courseRepository.findByTeacherId(teacherId);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Course c : courses) {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", c.getId());
            map.put("title", c.getTitle());
            map.put("description", c.getDescription());
            map.put("category", c.getCategory());
            map.put("level", c.getLevel());
            map.put("isPublished", c.getIsPublished());
            map.put("averageRating", c.getAverageRating());
            map.put("created_at", c.getCreatedAt());
            map.put("student_count", enrollmentRepository.countByCourseId(c.getId()));
            map.put("lesson_count", lessonRepository.countByCourseId(c.getId()));
            result.add(map);
        }
        return result;
    }

    private void checkOwnership(Course course, Long userId, Role role) {
        if (role != Role.ADMIN && !course.getTeacher().getId().equals(userId)) {
            log.warn("Access denied: userId={} is not owner of course id={}", userId, course.getId());
            throw new ForbiddenException("Access denied");
        }
    }
}
