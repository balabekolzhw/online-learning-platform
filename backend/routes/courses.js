const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Lesson = require('../models/Lesson');
const User = require('../models/User');
const Test = require('../models/Test');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const logger = require('../config/logger');

// Get all courses with search/filter (public; admins see all incl. drafts)
router.get('/', async (req, res) => {
  try {
    const { search, category, level, sort } = req.query;

    // Optionally decode token to check admin role without requiring auth
    let isAdmin = false;
    const authHeader = req.headers['authorization'];
    if (authHeader) {
      try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
        if (decoded.role === 'admin') isAdmin = true;
      } catch {}
    }

    const filter = isAdmin ? {} : { isPublished: true };

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    if (category) filter.category = { $regex: category, $options: 'i' };
    if (level) filter.level = level;

    let sortOption = { createdAt: -1 };
    if (sort === 'rating') sortOption = { averageRating: -1 };
    if (sort === 'popular') sortOption = { createdAt: -1 };

    const courses = await Course.find(filter)
      .populate('teacher', 'full_name email avatar')
      .sort(sortOption)
      .lean();

    const enriched = await Promise.all(courses.map(async (course) => {
      const studentCount = await Enrollment.countDocuments({ course: course._id });
      const lessonCount = await Lesson.countDocuments({ course: course._id });
      return {
        ...course,
        id: course._id,
        teacher_name: course.teacher?.full_name,
        teacher_id: course.teacher?._id,
        student_count: studentCount,
        lesson_count: lessonCount
      };
    }));

    res.json(enriched);
  } catch (error) {
    logger.error('Get courses error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get teacher's courses — must be before /:id
router.get('/teacher/my-courses', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  try {
    const courses = await Course.find({ teacher: req.user.id }).lean();

    const enriched = await Promise.all(courses.map(async (course) => {
      const studentCount = await Enrollment.countDocuments({ course: course._id });
      const lessonCount = await Lesson.countDocuments({ course: course._id });
      return {
        ...course,
        id: course._id,
        student_count: studentCount,
        lesson_count: lessonCount
      };
    }));

    res.json(enriched);
  } catch (error) {
    logger.error('Get teacher courses error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get course by ID
router.get('/:id', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('teacher', 'full_name email avatar bio')
      .populate('ratings.student', 'full_name avatar')
      .lean();

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const lessons = await Lesson.find({ course: req.params.id }).sort({ order_number: 1 }).lean();
    const tests = await Test.find({ course: req.params.id }).lean();
    const studentCount = await Enrollment.countDocuments({ course: req.params.id });

    res.json({
      ...course,
      id: course._id,
      teacher_id: course.teacher?._id,
      teacher_name: course.teacher?.full_name,
      teacher_email: course.teacher?.email,
      teacher_bio: course.teacher?.bio,
      teacher_avatar: course.teacher?.avatar,
      student_count: studentCount,
      lessons: lessons.map(l => ({ ...l, id: l._id })),
      tests: tests.map(t => ({ ...t, id: t._id }))
    });
  } catch (error) {
    logger.error('Get course error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Create course
router.post('/', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  const { title, description, category, thumbnail_url, level, tags } = req.body;

  try {
    const course = await Course.create({
      title,
      description,
      category,
      thumbnail_url,
      level: level || 'beginner',
      tags: tags || [],
      teacher: req.user.id
    });

    await course.populate('teacher', 'full_name email');
    logger.info('Course created', { courseId: course._id, title, teacherId: req.user.id });
    res.status(201).json(course.toJSON());
  } catch (error) {
    logger.error('Create course error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Update course
router.put('/:id', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  const { title, description, category, thumbnail_url, level, tags } = req.body;

  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (req.user.role !== 'admin' && course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this course' });
    }

    course.title = title || course.title;
    course.description = description !== undefined ? description : course.description;
    course.category = category || course.category;
    course.thumbnail_url = thumbnail_url !== undefined ? thumbnail_url : course.thumbnail_url;
    course.level = level || course.level;
    course.tags = tags || course.tags;
    await course.save();

    res.json(course.toJSON());
  } catch (error) {
    logger.error('Update course error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Toggle publish/unpublish
router.put('/:id/publish', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (req.user.role !== 'admin' && course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    course.isPublished = !course.isPublished;
    await course.save();
    res.json({
      isPublished: course.isPublished,
      message: course.isPublished ? 'Course published' : 'Course moved to draft'
    });
  } catch (error) {
    logger.error('Toggle publish error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete course
router.delete('/:id', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (req.user.role !== 'admin' && course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this course' });
    }

    await Course.findByIdAndDelete(req.params.id);
    await Lesson.deleteMany({ course: req.params.id });
    await Test.deleteMany({ course: req.params.id });
    await Enrollment.deleteMany({ course: req.params.id });

    logger.info('Course deleted', { courseId: req.params.id, userId: req.user.id });
    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    logger.error('Delete course error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Add/update rating (enrolled students only)
router.post('/:id/rate', authenticateToken, authorizeRoles('student'), async (req, res) => {
  const { rating, review } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }

  try {
    const enrollment = await Enrollment.findOne({ student: req.user.id, course: req.params.id });
    if (!enrollment) {
      return res.status(403).json({ error: 'You must be enrolled to rate this course' });
    }

    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const existingRating = course.ratings.find(r => r.student.toString() === req.user.id);
    if (existingRating) {
      existingRating.rating = rating;
      existingRating.review = review || '';
    } else {
      course.ratings.push({ student: req.user.id, rating, review: review || '' });
    }

    course.updateAverageRating();
    await course.save();

    logger.info('Course rated', { courseId: req.params.id, rating, userId: req.user.id, avgRating: course.averageRating });
    res.json({ message: 'Rating submitted', averageRating: course.averageRating });
  } catch (error) {
    logger.error('Rate course error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get categories list
router.get('/meta/categories', async (req, res) => {
  try {
    const categories = await Course.distinct('category', { isPublished: true, category: { $ne: '' } });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get enrolled students for a course (teacher analytics)
router.get('/:id/students', authenticateToken, authorizeRoles('teacher', 'admin'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (req.user.role !== 'admin' && course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const totalLessons = await Lesson.countDocuments({ course: req.params.id });
    const enrollments = await Enrollment.find({ course: req.params.id })
      .populate('student', 'full_name email avatar')
      .sort({ createdAt: -1 })
      .lean();

    const result = enrollments.map(e => ({
      student_id: e.student?._id,
      student_name: e.student?.full_name,
      student_email: e.student?.email,
      student_avatar: e.student?.avatar,
      progress: e.progress || 0,
      completed: e.completed || false,
      completed_lessons: e.completedLessons?.length || 0,
      total_lessons: totalLessons,
      enrolled_at: e.createdAt
    }));

    res.json({ students: result, total: result.length, totalLessons });
  } catch (error) {
    logger.error('Get course students error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get platform-wide public stats
router.get('/meta/stats', async (req, res) => {
  try {
    const [courseCount, enrollmentCount, teacherCount] = await Promise.all([
      Course.countDocuments({ isPublished: true }),
      Enrollment.countDocuments(),
      User.countDocuments({ role: 'teacher' })
    ]);
    res.json({ courses: courseCount, enrollments: enrollmentCount, teachers: teacherCount });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
