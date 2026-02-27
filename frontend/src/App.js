import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import NotFound from './pages/NotFound';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import PrivateRoute from './components/PrivateRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import Courses from './pages/Courses';
import CourseDetail from './pages/CourseDetail';
import LessonView from './pages/LessonView';
import TestTaking from './pages/TestTaking';
import Certificate from './pages/Certificate';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import TeacherProfile from './pages/TeacherProfile';
import AdminDashboard from './pages/admin/AdminDashboard';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import ManageLessons from './pages/teacher/ManageLessons';
import CourseAnalytics from './pages/teacher/CourseAnalytics';
import StudentDashboard from './pages/student/StudentDashboard';
import './App.css';

const BackToTop = () => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 320);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (!visible) return null;
  return (
    <button
      className="back-to-top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
    >
      ↑
    </button>
  );
};

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <Router>
        <div className="App" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <Navbar />
          <main style={{ flex: 1 }}>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/courses/:id" element={<CourseDetail />} />
            <Route path="/teachers/:teacherId" element={<TeacherProfile />} />

            {/* Lesson view — enrolled students + teachers/admins */}
            <Route path="/courses/:courseId/lessons/:lessonId" element={
              <PrivateRoute><LessonView /></PrivateRoute>
            } />

            {/* Certificate — enrolled students who completed */}
            <Route path="/courses/:courseId/certificate" element={
              <PrivateRoute allowedRoles={['student']}><Certificate /></PrivateRoute>
            } />

            {/* Test taking — enrolled students */}
            <Route path="/tests/:testId" element={
              <PrivateRoute allowedRoles={['student']}><TestTaking /></PrivateRoute>
            } />

            {/* Profile */}
            <Route path="/profile" element={
              <PrivateRoute><Profile /></PrivateRoute>
            } />

            {/* Generic dashboard redirect */}
            <Route path="/dashboard" element={
              <PrivateRoute><Dashboard /></PrivateRoute>
            } />

            {/* Admin */}
            <Route path="/admin/*" element={
              <PrivateRoute allowedRoles={['admin']}><AdminDashboard /></PrivateRoute>
            } />

            {/* Teacher */}
            <Route path="/teacher" element={
              <PrivateRoute allowedRoles={['teacher']}><TeacherDashboard /></PrivateRoute>
            } />
            <Route path="/teacher/courses/:courseId/manage" element={
              <PrivateRoute allowedRoles={['teacher', 'admin']}><ManageLessons /></PrivateRoute>
            } />
            <Route path="/teacher/courses/:courseId/analytics" element={
              <PrivateRoute allowedRoles={['teacher', 'admin']}><CourseAnalytics /></PrivateRoute>
            } />

            {/* Student */}
            <Route path="/student/*" element={
              <PrivateRoute allowedRoles={['student']}><StudentDashboard /></PrivateRoute>
            } />

            <Route path="*" element={<NotFound />} />
          </Routes>
          </main>
          <Footer />
          <BackToTop />
        </div>
      </Router>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
