const express = require('express');
const router = express.Router();
const Lesson = require('../models/Lesson');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const logger = require('../config/logger');

// Create lesson
router.post('/', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  const { course_id, title, content, video_url, order_number, duration } = req.body;

  try {
    const course = await Course.findById(course_id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (req.user.role !== 'admin' && course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const lesson = await Lesson.create({
      course: course_id,
      title,
      content,
      video_url,
      order_number,
      duration: duration || 0
    });

    logger.info('Lesson created', { lessonId: lesson._id, courseId: course_id, title });
    res.status(201).json(lesson.toJSON());
  } catch (error) {
    logger.error('Create lesson error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Update lesson
router.put('/:id', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  const { title, content, video_url, order_number, duration } = req.body;

  try {
    const lesson = await Lesson.findById(req.params.id).populate('course');
    if (!lesson) return res.status(404).json({ error: 'Lesson not found' });

    if (req.user.role !== 'admin' && lesson.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    lesson.title = title || lesson.title;
    lesson.content = content !== undefined ? content : lesson.content;
    lesson.video_url = video_url !== undefined ? video_url : lesson.video_url;
    lesson.order_number = order_number || lesson.order_number;
    lesson.duration = duration !== undefined ? duration : lesson.duration;
    await lesson.save();

    res.json(lesson.toJSON());
  } catch (error) {
    logger.error('Update lesson error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete lesson
router.delete('/:id', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id).populate('course');
    if (!lesson) return res.status(404).json({ error: 'Lesson not found' });

    if (req.user.role !== 'admin' && lesson.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await Lesson.findByIdAndDelete(req.params.id);
    logger.info('Lesson deleted', { lessonId: req.params.id });
    res.json({ message: 'Lesson deleted successfully' });
  } catch (error) {
    logger.error('Delete lesson error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get lesson by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id).populate('course', 'title teacher');
    if (!lesson) return res.status(404).json({ error: 'Lesson not found' });

    // Students must be enrolled
    if (req.user.role === 'student') {
      const enrollment = await Enrollment.findOne({ student: req.user.id, course: lesson.course._id });
      if (!enrollment) {
        return res.status(403).json({ error: 'You must be enrolled to view this lesson' });
      }
    }

    res.json(lesson.toJSON());
  } catch (error) {
    logger.error('Get lesson error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Mark lesson as completed
router.post('/:id/complete', authenticateToken, authorizeRoles('student'), async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) return res.status(404).json({ error: 'Lesson not found' });

    const enrollment = await Enrollment.findOne({ student: req.user.id, course: lesson.course });
    if (!enrollment) return res.status(403).json({ error: 'Not enrolled in this course' });

    if (!enrollment.completedLessons.includes(lesson._id)) {
      enrollment.completedLessons.push(lesson._id);

      // Update progress
      const totalLessons = await Lesson.countDocuments({ course: lesson.course });
      enrollment.progress = Math.round((enrollment.completedLessons.length / totalLessons) * 100);
      enrollment.completed = enrollment.progress === 100;
      await enrollment.save();
    }

    logger.info('Lesson completed', { lessonId: req.params.id, userId: req.user.id, progress: enrollment.progress });
    res.json({ message: 'Lesson marked as completed', progress: enrollment.progress });
  } catch (error) {
    logger.error('Complete lesson error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
