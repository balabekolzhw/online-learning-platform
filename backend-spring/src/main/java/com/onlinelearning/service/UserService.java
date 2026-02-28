package com.onlinelearning.service;

import com.onlinelearning.dto.request.ProfileUpdateRequest;
import com.onlinelearning.dto.request.RoleUpdateRequest;
import com.onlinelearning.entity.Course;
import com.onlinelearning.entity.User;
import com.onlinelearning.entity.enums.Role;
import com.onlinelearning.exception.BadRequestException;
import com.onlinelearning.exception.ResourceNotFoundException;
import com.onlinelearning.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class UserService {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final TestResultRepository testResultRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, CourseRepository courseRepository,
                       EnrollmentRepository enrollmentRepository, TestResultRepository testResultRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.testResultRepository = testResultRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<User> getAllUsers() {
        log.info("Fetching all users");
        return userRepository.findAll();
    }

    public User getProfile(Long userId) {
        log.debug("Fetching profile for userId={}", userId);
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    public User updateProfile(Long userId, ProfileUpdateRequest request) {
        log.info("Updating profile for userId={}", userId);
        User user = getProfile(userId);

        if (StringUtils.hasText(request.getFull_name())) user.setFullName(request.getFull_name());
        if (request.getBio() != null) user.setBio(request.getBio());
        if (request.getAvatar() != null) user.setAvatar(request.getAvatar());

        if (StringUtils.hasText(request.getNewPassword())) {
            if (!StringUtils.hasText(request.getCurrentPassword())) {
                log.warn("Profile update failed: current password required for userId={}", userId);
                throw new BadRequestException("Current password is required");
            }
            if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
                log.warn("Profile update failed: incorrect current password for userId={}", userId);
                throw new BadRequestException("Current password is incorrect");
            }
            user.setPassword(passwordEncoder.encode(request.getNewPassword()));
            log.info("Password changed for userId={}", userId);
        }

        user = userRepository.save(user);
        log.info("Profile updated successfully for userId={}", userId);
        return user;
    }

    public Map<String, Object> getStats(Long userId, Role role) {
        log.debug("Fetching stats for userId={}, role={}", userId, role);
        Map<String, Object> stats = new HashMap<>();

        switch (role) {
            case STUDENT -> {
                stats.put("enrolled_courses", enrollmentRepository.countByStudentId(userId));
                stats.put("completed_courses", enrollmentRepository.countByStudentIdAndCompletedTrue(userId));
                stats.put("tests_taken", testResultRepository.countByStudentId(userId));
                stats.put("passed_tests", testResultRepository.countByStudentIdAndPassedTrue(userId));
            }
            case TEACHER -> {
                List<Course> courses = courseRepository.findByTeacherId(userId);
                stats.put("total_courses", courses.size());
                stats.put("total_students", enrollmentRepository.countDistinctStudentsByTeacherId(userId));
            }
            case ADMIN -> {
                stats.put("total_users", userRepository.count());
                stats.put("total_courses", courseRepository.count());
                stats.put("total_students", userRepository.countByRole(Role.STUDENT));
                stats.put("total_teachers", userRepository.countByRole(Role.TEACHER));
                stats.put("total_enrollments", enrollmentRepository.count());
            }
        }

        log.info("Stats fetched for userId={}: {}", userId, stats);
        return stats;
    }

    public Map<String, Object> getPublicProfile(Long userId) {
        log.debug("Fetching public profile for userId={}", userId);
        User user = getProfile(userId);
        List<Course> courses = courseRepository.findByTeacherId(userId).stream()
                .filter(Course::getIsPublished).toList();

        Map<String, Object> result = new HashMap<>();
        result.put("teacher", user);
        result.put("courses", courses);
        result.put("courseCount", courses.size());

        long studentCount = enrollmentRepository.countDistinctStudentsByTeacherId(userId);
        result.put("studentCount", studentCount);

        log.info("Public profile fetched for userId={}", userId);
        return result;
    }

    public void deleteUser(Long userId) {
        log.info("Deleting userId={}", userId);
        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException("User not found");
        }
        userRepository.deleteById(userId);
        log.info("User deleted: userId={}", userId);
    }

    public User changeRole(Long userId, RoleUpdateRequest request) {
        log.info("Changing role for userId={} to {}", userId, request.getRole());
        User user = getProfile(userId);
        user.setRole(Role.fromValue(request.getRole()));
        user = userRepository.save(user);
        log.info("Role changed for userId={} to {}", userId, user.getRole());
        return user;
    }
}
