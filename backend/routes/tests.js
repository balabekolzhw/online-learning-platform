const express = require('express');
const router = express.Router();
const Test = require('../models/Test');
const TestResult = require('../models/TestResult');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const logger = require('../config/logger');

// Create test
router.post('/', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  const { course_id, lesson_id, title, description, passing_score, questions } = req.body;

  try {
    const course = await Course.findById(course_id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (req.user.role !== 'admin' && course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const test = await Test.create({
      course: course_id,
      lesson: lesson_id || null,
      title,
      description,
      passing_score: passing_score || 70,
      questions: (questions || []).map((q, i) => ({
        question_text: q.question_text,
        question_type: q.question_type || 'multiple_choice',
        points: q.points || 1,
        order_number: i + 1,
        answers: q.answers || []
      }))
    });

    logger.info('Test created', { testId: test._id, courseId: course_id, title });
    res.status(201).json(test.toJSON());
  } catch (error) {
    logger.error('Create test error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get test with questions
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const test = await Test.findById(req.params.id).lean();
    if (!test) return res.status(404).json({ error: 'Test not found' });

    let questions = test.questions;
    if (req.user.role === 'student') {
      questions = questions.map(q => ({
        ...q,
        answers: q.answers.map(a => ({ _id: a._id, id: a._id, answer_text: a.answer_text }))
      }));
    }

    res.json({ ...test, id: test._id, questions });
  } catch (error) {
    logger.error('Get test error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Submit test
router.post('/:id/submit', authenticateToken, authorizeRoles('student'), async (req, res) => {
  const { answers } = req.body;

  try {
    const test = await Test.findById(req.params.id);
    if (!test) return res.status(404).json({ error: 'Test not found' });

    const enrollment = await Enrollment.findOne({ student: req.user.id, course: test.course });
    if (!enrollment) return res.status(403).json({ error: 'You must be enrolled to take this test' });

    let totalScore = 0;
    let maxScore = 0;
    const studentAnswers = [];

    for (const question of test.questions) {
      maxScore += question.points;
      const studentAnswer = answers[question._id.toString()];

      if (question.question_type === 'multiple_choice' || question.question_type === 'true_false') {
        const correctAnswer = question.answers.find(
          a => a._id.toString() === studentAnswer && a.is_correct
        );
        const isCorrect = !!correctAnswer;
        if (isCorrect) totalScore += question.points;

        studentAnswers.push({
          question: question._id,
          answer: studentAnswer || null,
          is_correct: isCorrect
        });
      } else {
        studentAnswers.push({
          question: question._id,
          answer_text: studentAnswer || '',
          is_correct: false
        });
      }
    }

    const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
    const passed = percentage >= test.passing_score;

    const result = await TestResult.create({
      student: req.user.id,
      test: req.params.id,
      score: totalScore,
      max_score: maxScore,
      passed,
      percentage: Math.round(percentage * 100) / 100,
      answers: studentAnswers
    });

    const feedback = test.questions.map((question, idx) => {
      const correctAnswer = question.answers.find(a => a.is_correct);
      const studentAnswerId = answers[question._id.toString()];
      const selectedAnswer = question.answers.find(a => a._id.toString() === studentAnswerId);
      return {
        question_text: question.question_text,
        your_answer: selectedAnswer ? selectedAnswer.answer_text : null,
        correct_answer: correctAnswer ? correctAnswer.answer_text : null,
        is_correct: studentAnswers[idx].is_correct,
        points: question.points
      };
    });

    logger.info('Test submitted', { testId: req.params.id, userId: req.user.id, score: totalScore, maxScore, percentage: result.percentage, passed });
    res.json({
      score: totalScore,
      max_score: maxScore,
      percentage: result.percentage,
      passed,
      result_id: result._id,
      course_id: test.course,
      feedback
    });
  } catch (error) {
    logger.error('Submit test error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Update test
router.put('/:id', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  const { title, description, passing_score, questions } = req.body;
  try {
    const test = await Test.findById(req.params.id).populate('course');
    if (!test) return res.status(404).json({ error: 'Test not found' });

    if (req.user.role !== 'admin' && test.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    test.title = title || test.title;
    test.description = description !== undefined ? description : test.description;
    test.passing_score = passing_score || test.passing_score;
    if (questions) {
      test.questions = questions.map((q, i) => ({
        question_text: q.question_text,
        question_type: q.question_type || 'multiple_choice',
        points: q.points || 1,
        order_number: i + 1,
        answers: q.answers || []
      }));
    }
    await test.save();
    res.json(test.toJSON());
  } catch (error) {
    logger.error('Update test error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete test
router.delete('/:id', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  try {
    const test = await Test.findById(req.params.id).populate('course');
    if (!test) return res.status(404).json({ error: 'Test not found' });

    if (req.user.role !== 'admin' && test.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await Test.findByIdAndDelete(req.params.id);
    logger.info('Test deleted', { testId: req.params.id });
    res.json({ message: 'Test deleted successfully' });
  } catch (error) {
    logger.error('Delete test error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get test results for student
router.get('/:id/results', authenticateToken, async (req, res) => {
  try {
    const results = await TestResult.find({
      test: req.params.id,
      student: req.user.id
    })
      .populate('test', 'title passing_score')
      .sort({ createdAt: -1 })
      .lean();

    res.json(results.map(r => ({ ...r, id: r._id, test_title: r.test ? r.test.title : '' })));
  } catch (error) {
    logger.error('Get test results error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all results for a test (teacher/admin)
router.get('/:id/all-results', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  try {
    const results = await TestResult.find({ test: req.params.id })
      .populate('student', 'full_name email')
      .sort({ createdAt: -1 })
      .lean();

    res.json(results.map(r => ({ ...r, id: r._id })));
  } catch (error) {
    logger.error('Get all results error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
