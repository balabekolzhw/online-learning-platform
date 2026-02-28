const express = require('express');
const router = express.Router();
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const logger = require('../config/logger');

// Enroll in course
router.post('/', authenticateToken, authorizeRoles('student'), async (req, res) => {
  const { course_id } = req.body;

  try {
    const course = await Course.findById(course_id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const existing = await Enrollment.findOne({ student: req.user.id, course: course_id });
    if (existing) {
      return res.status(400).json({ error: 'Already enrolled in this course' });
    }

    const enrollment = await Enrollment.create({
      student: req.user.id,
      course: course_id
    });

    logger.info('Student enrolled', { userId: req.user.id, courseId: course_id });
    res.status(201).json(enrollment.toJSON());
  } catch (error) {
    logger.error('Enrollment error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get student's enrolled courses
router.get('/my-courses', authenticateToken, authorizeRoles('student'), async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ student: req.user.id })
      .populate({
        path: 'course',
        populate: { path: 'teacher', select: 'full_name avatar' }
      })
      .sort({ createdAt: -1 })
      .lean();

    const result = await Promise.all(enrollments.map(async (e) => {
      const totalLessons = await Lesson.countDocuments({ course: e.course._id });
      return {
        ...e.course,
        id: e.course._id,
        enrollment_id: e._id,
        teacher_id: e.course.teacher?._id,
        teacher_name: e.course.teacher?.full_name,
        progress: e.progress,
        completed: e.completed,
        enrolled_at: e.createdAt,
        total_lessons: totalLessons,
        completed_lessons: e.completedLessons?.length || 0
      };
    }));

    res.json(result);
  } catch (error) {
    logger.error('Get enrolled courses error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Check enrollment
router.get('/check/:course_id', authenticateToken, async (req, res) => {
  try {
    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.course_id
    });

    res.json({
      enrolled: !!enrollment,
      enrollment: enrollment ? enrollment.toJSON() : null
    });
  } catch (error) {
    logger.error('Check enrollment error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Update progress manually
router.put('/:course_id/progress', authenticateToken, authorizeRoles('student'), async (req, res) => {
  const { progress, completed } = req.body;

  try {
    const enrollment = await Enrollment.findOne({ student: req.user.id, course: req.params.course_id });
    if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });

    if (progress !== undefined) enrollment.progress = progress;
    if (completed !== undefined) enrollment.completed = completed;
    await enrollment.save();

    res.json(enrollment.toJSON());
  } catch (error) {
    logger.error('Update progress error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Unenroll
router.delete('/:course_id', authenticateToken, authorizeRoles('student'), async (req, res) => {
  try {
    const result = await Enrollment.findOneAndDelete({
      student: req.user.id,
      course: req.params.course_id
    });
    if (!result) return res.status(404).json({ error: 'Enrollment not found' });
    logger.info('Student unenrolled', { userId: req.user.id, courseId: req.params.course_id });
    res.json({ message: 'Unenrolled successfully' });
  } catch (error) {
    logger.error('Unenroll error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
