package com.onlinelearning.service;

import com.onlinelearning.dto.request.TestRequest;
import com.onlinelearning.dto.request.TestSubmitRequest;
import com.onlinelearning.entity.*;
import com.onlinelearning.entity.enums.QuestionType;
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
public class TestService {

    private static final Logger log = LoggerFactory.getLogger(TestService.class);

    private final TestRepository testRepository;
    private final TestResultRepository testResultRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final LessonRepository lessonRepository;

    public TestService(TestRepository testRepository, TestResultRepository testResultRepository,
                       CourseRepository courseRepository, EnrollmentRepository enrollmentRepository,
                       UserRepository userRepository, LessonRepository lessonRepository) {
        this.testRepository = testRepository;
        this.testResultRepository = testResultRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
        this.lessonRepository = lessonRepository;
    }

    @Transactional
    public Test createTest(TestRequest request, Long userId, Role role) {
        log.info("Creating test: title={}, courseId={}", request.getTitle(), request.getCourse_id());
        Course course = courseRepository.findById(request.getCourse_id())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found"));
        checkCourseOwnership(course, userId, role);

        Test test = Test.builder()
                .course(course)
                .title(request.getTitle())
                .description(request.getDescription() != null ? request.getDescription() : "")
                .passingScore(request.getPassing_score() != null ? request.getPassing_score() : 70)
                .build();

        if (request.getLesson_id() != null) {
            Lesson lesson = lessonRepository.findById(request.getLesson_id()).orElse(null);
            test.setLesson(lesson);
        }

        if (request.getQuestions() != null) {
            for (TestRequest.QuestionDto qDto : request.getQuestions()) {
                Question question = Question.builder()
                        .test(test)
                        .questionText(qDto.getQuestion_text())
                        .questionType(qDto.getQuestion_type() != null ?
                                QuestionType.fromValue(qDto.getQuestion_type()) : QuestionType.MULTIPLE_CHOICE)
                        .points(qDto.getPoints() != null ? qDto.getPoints() : 1)
                        .orderNumber(qDto.getOrder_number() != null ? qDto.getOrder_number() : 1)
                        .build();

                if (qDto.getAnswers() != null) {
                    for (TestRequest.AnswerDto aDto : qDto.getAnswers()) {
                        Answer answer = Answer.builder()
                                .question(question)
                                .answerText(aDto.getAnswer_text())
                                .isCorrect(aDto.getIs_correct() != null ? aDto.getIs_correct() : false)
                                .build();
                        question.getAnswers().add(answer);
                    }
                }

                test.getQuestions().add(question);
            }
        }

        test = testRepository.save(test);
        log.info("Test created: id={}, questions={}", test.getId(), test.getQuestions().size());
        return test;
    }

    public Map<String, Object> getTestById(Long id, Long userId, Role role) {
        log.debug("Fetching test id={} for userId={}, role={}", id, userId, role);
        Test test = findById(id);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", test.getId());
        result.put("course", test.getCourse().getId());
        result.put("title", test.getTitle());
        result.put("description", test.getDescription());
        result.put("passing_score", test.getPassingScore());
        result.put("created_at", test.getCreatedAt());

        List<Map<String, Object>> questions = new ArrayList<>();
        for (Question q : test.getQuestions()) {
            Map<String, Object> qMap = new LinkedHashMap<>();
            qMap.put("id", q.getId());
            qMap.put("question_text", q.getQuestionText());
            qMap.put("question_type", q.getQuestionType());
            qMap.put("points", q.getPoints());
            qMap.put("order_number", q.getOrderNumber());

            List<Map<String, Object>> answers = new ArrayList<>();
            for (Answer a : q.getAnswers()) {
                Map<String, Object> aMap = new LinkedHashMap<>();
                aMap.put("id", a.getId());
                aMap.put("answer_text", a.getAnswerText());
                if (role != Role.STUDENT) {
                    aMap.put("is_correct", a.getIsCorrect());
                }
                answers.add(aMap);
            }
            qMap.put("answers", answers);
            questions.add(qMap);
        }
        result.put("questions", questions);

        log.debug("Test id={} returned, isCorrect hidden={}", id, role == Role.STUDENT);
        return result;
    }

    @Transactional
    public Map<String, Object> submitTest(Long testId, TestSubmitRequest request, Long studentId) {
        log.info("Submitting test id={} by studentId={}", testId, studentId);
        Test test = findById(testId);

        if (!enrollmentRepository.existsByStudentIdAndCourseId(studentId, test.getCourse().getId())) {
            log.warn("Test submit rejected: student {} not enrolled in course {}", studentId, test.getCourse().getId());
            throw new BadRequestException("Must be enrolled to take this test");
        }

        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        int score = 0;
        int maxScore = 0;
        List<StudentAnswer> studentAnswers = new ArrayList<>();

        for (Question question : test.getQuestions()) {
            maxScore += question.getPoints();

            TestSubmitRequest.AnswerSubmit submitted = null;
            if (request.getAnswers() != null) {
                submitted = request.getAnswers().stream()
                        .filter(a -> a.getQuestion_id().equals(question.getId()))
                        .findFirst().orElse(null);
            }

            boolean isCorrect = false;
            Answer selectedAnswer = null;

            if (submitted != null && submitted.getAnswer_id() != null) {
                selectedAnswer = question.getAnswers().stream()
                        .filter(a -> a.getId().equals(submitted.getAnswer_id()))
                        .findFirst().orElse(null);

                if (selectedAnswer != null) {
                    QuestionType type = question.getQuestionType();
                    if (type == QuestionType.MULTIPLE_CHOICE || type == QuestionType.TRUE_FALSE) {
                        isCorrect = selectedAnswer.getIsCorrect();
                    }
                }
            }

            if (isCorrect) {
                score += question.getPoints();
            }

            StudentAnswer sa = StudentAnswer.builder()
                    .question(question)
                    .answer(selectedAnswer)
                    .answerText(submitted != null && submitted.getAnswer_text() != null ? submitted.getAnswer_text() : "")
                    .isCorrect(isCorrect)
                    .build();
            studentAnswers.add(sa);
        }

        double percentage = maxScore > 0 ? Math.round((double) score / maxScore * 1000.0) / 10.0 : 0;
        boolean passed = percentage >= test.getPassingScore();

        TestResult testResult = TestResult.builder()
                .student(student)
                .test(test)
                .score(score)
                .maxScore(maxScore)
                .passed(passed)
                .percentage(percentage)
                .build();

        for (StudentAnswer sa : studentAnswers) {
            sa.setTestResult(testResult);
        }
        testResult.setAnswers(studentAnswers);

        testResultRepository.save(testResult);

        log.info("Test submitted: testId={}, studentId={}, score={}/{}, percentage={}%, passed={}",
                testId, studentId, score, maxScore, percentage, passed);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("score", score);
        result.put("max_score", maxScore);
        result.put("percentage", percentage);
        result.put("passed", passed);
        result.put("answers", studentAnswers);
        return result;
    }

    public Test updateTest(Long id, TestRequest request, Long userId, Role role) {
        log.info("Updating test id={}", id);
        Test test = findById(id);
        checkCourseOwnership(test.getCourse(), userId, role);

        if (request.getTitle() != null) test.setTitle(request.getTitle());
        if (request.getDescription() != null) test.setDescription(request.getDescription());
        if (request.getPassing_score() != null) test.setPassingScore(request.getPassing_score());

        if (request.getQuestions() != null) {
            test.getQuestions().clear();
            for (TestRequest.QuestionDto qDto : request.getQuestions()) {
                Question question = Question.builder()
                        .test(test)
                        .questionText(qDto.getQuestion_text())
                        .questionType(qDto.getQuestion_type() != null ?
                                QuestionType.fromValue(qDto.getQuestion_type()) : QuestionType.MULTIPLE_CHOICE)
                        .points(qDto.getPoints() != null ? qDto.getPoints() : 1)
                        .orderNumber(qDto.getOrder_number() != null ? qDto.getOrder_number() : 1)
                        .build();

                if (qDto.getAnswers() != null) {
                    for (TestRequest.AnswerDto aDto : qDto.getAnswers()) {
                        Answer answer = Answer.builder()
                                .question(question)
                                .answerText(aDto.getAnswer_text())
                                .isCorrect(aDto.getIs_correct() != null ? aDto.getIs_correct() : false)
                                .build();
                        question.getAnswers().add(answer);
                    }
                }
                test.getQuestions().add(question);
            }
        }

        test = testRepository.save(test);
        log.info("Test updated: id={}", id);
        return test;
    }

    public void deleteTest(Long id, Long userId, Role role) {
        log.info("Deleting test id={}", id);
        Test test = findById(id);
        checkCourseOwnership(test.getCourse(), userId, role);
        testRepository.delete(test);
        log.info("Test deleted: id={}", id);
    }

    public List<TestResult> getTestResults(Long testId, Long studentId) {
        log.debug("Fetching test results: testId={}, studentId={}", testId, studentId);
        return testResultRepository.findByTestIdAndStudentIdOrderByCreatedAtDesc(testId, studentId);
    }

    public List<TestResult> getAllTestResults(Long testId) {
        log.debug("Fetching all test results for testId={}", testId);
        return testResultRepository.findByTestIdOrderByCreatedAtDesc(testId);
    }

    private Test findById(Long id) {
        return testRepository.findById(id)
                .orElseThrow(() -> {
                    log.warn("Test not found: id={}", id);
                    return new ResourceNotFoundException("Test not found");
                });
    }

    private void checkCourseOwnership(Course course, Long userId, Role role) {
        if (role != Role.ADMIN && !course.getTeacher().getId().equals(userId)) {
            log.warn("Access denied: userId={} not owner of course id={}", userId, course.getId());
            throw new ForbiddenException("Access denied");
        }
    }
}
