const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const TestResult = require('../models/TestResult');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const logger = require('../config/logger');

// Get all users (admin only)
router.get('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users.map(u => u.toJSON()));
  } catch (error) {
    logger.error('Get users error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user.toJSON());
  } catch (error) {
    logger.error('Get profile error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Update profile
router.put('/profile', authenticateToken, async (req, res) => {
  const { full_name, bio, avatar, current_password, new_password } = req.body;

  try {
    const user = await User.findById(req.user.id).select('+password');
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (full_name) user.full_name = full_name;
    if (bio !== undefined) user.bio = bio;
    if (avatar !== undefined) user.avatar = avatar;

    if (new_password) {
      if (!current_password) {
        return res.status(400).json({ error: 'Current password required to change password' });
      }
      const isMatch = await bcrypt.compare(current_password, user.password);
      if (!isMatch) {
        return res.status(400).json({ error: 'Current password is incorrect' });
      }
      user.password = await bcrypt.hash(new_password, 10);
    }

    await user.save();
    logger.info('Profile updated', { userId: req.user.id });
    res.json(user.toJSON());
  } catch (error) {
    logger.error('Update profile error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    let stats = {};

    if (req.user.role === 'teacher') {
      const courseCount = await Course.countDocuments({ teacher: req.user.id });
      const teacherCourses = await Course.find({ teacher: req.user.id }).select('_id');
      const courseIds = teacherCourses.map(c => c._id);
      const studentCount = await Enrollment.distinct('student', { course: { $in: courseIds } });

      stats = {
        total_courses: courseCount,
        total_students: studentCount.length
      };
    } else if (req.user.role === 'student') {
      const enrolled = await Enrollment.countDocuments({ student: req.user.id });
      const completed = await Enrollment.countDocuments({ student: req.user.id, completed: true });
      const testsTaken = await TestResult.countDocuments({ student: req.user.id });
      const passedTests = await TestResult.countDocuments({ student: req.user.id, passed: true });

      stats = {
        enrolled_courses: enrolled,
        completed_courses: completed,
        tests_taken: testsTaken,
        passed_tests: passedTests
      };
    } else if (req.user.role === 'admin') {
      const totalUsers = await User.countDocuments();
      const totalCourses = await Course.countDocuments();
      const totalStudents = await User.countDocuments({ role: 'student' });
      const totalTeachers = await User.countDocuments({ role: 'teacher' });
      const totalEnrollments = await Enrollment.countDocuments();

      stats = {
        total_users: totalUsers,
        total_courses: totalCourses,
        total_students: totalStudents,
        total_teachers: totalTeachers,
        total_enrollments: totalEnrollments
      };
    }

    res.json(stats);
  } catch (error) {
    logger.error('Get stats error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Public teacher profile (no auth required)
router.get('/:id/public', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('full_name bio avatar role createdAt');
    if (!user || user.role !== 'teacher') {
      return res.status(404).json({ error: 'Teacher not found' });
    }

    const courses = await Course.find({ teacher: req.params.id, isPublished: true })
      .select('title description category level thumbnail_url averageRating tags createdAt')
      .sort({ createdAt: -1 })
      .lean();

    const courseIds = courses.map(c => c._id);
    const studentList = await Enrollment.distinct('student', { course: { $in: courseIds } });

    res.json({
      ...user.toJSON(),
      courses: courses.map(c => ({ ...c, id: c._id })),
      courseCount: courses.length,
      studentCount: studentList.length
    });
  } catch (error) {
    logger.error('Public profile error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete user (admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    logger.info('User deleted', { deletedUserId: req.params.id, adminId: req.user.id });
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    logger.error('Delete user error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Change user role (admin only)
router.put('/:id/role', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  const { role } = req.body;
  if (!['admin', 'teacher', 'student'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }

  try {
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found' });
    logger.info('User role changed', { userId: req.params.id, newRole: role, adminId: req.user.id });
    res.json(user.toJSON());
  } catch (error) {
    logger.error('Change role error', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
