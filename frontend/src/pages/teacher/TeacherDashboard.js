import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import CreateCourseModal from './CreateCourseModal';
import EditCourseModal from './EditCourseModal';
import './TeacherDashboard.css';

const TeacherDashboard = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseFilter, setCourseFilter] = useState('all'); // 'all' | 'published' | 'draft'
  const [courseSearch, setCourseSearch] = useState('');

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [statsRes, coursesRes] = await Promise.all([
        api.get('/users/stats'),
        api.get('/courses/teacher/my-courses')
      ]);
      setStats(statsRes.data);
      setCourses(coursesRes.data);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCourse = async (courseData) => {
    try {
      const res = await api.post('/courses', courseData);
      setCourses(prev => [res.data, ...prev]);
      setShowCreateModal(false);
      showToast('Курс сәтті жасалды!');
    } catch (err) {
      showToast('Курсты жасау сәтсіз болды', 'error');
    }
  };

  const handleUpdateCourse = (updatedCourse) => {
    setCourses(prev => prev.map(c => c.id === updatedCourse.id ? { ...c, ...updatedCourse } : c));
    showToast('Курс сәтті жаңартылды!');
  };

  const handleDeleteCourse = async (courseId, courseTitle) => {
    if (!window.confirm('"' + courseTitle + '" курсын жою? Бұл әрекетті қайтару мүмкін емес.')) return;
    try {
      await api.delete('/courses/' + courseId);
      setCourses(prev => prev.filter(c => c.id !== courseId));
      showToast('Курс жойылды', 'info');
    } catch {
      showToast('Курсты жою сәтсіз болды', 'error');
    }
  };

  const handleTogglePublish = async (courseId) => {
    try {
      const res = await api.put('/courses/' + courseId + '/publish');
      setCourses(prev => prev.map(c => c.id === courseId ? { ...c, isPublished: res.data.isPublished } : c));
      showToast(res.data.message);
    } catch {
      showToast('Жариялау күйін жаңарту сәтсіз болды', 'error');
    }
  };

  if (loading) return (
    <div className="loading">
      <div className="loading-spinner"></div>
      Жүктелуде...
    </div>
  );

  return (
    <div className="teacher-dashboard">
      <div className="dashboard-hero">
        <div className="container">
          <div className="flex-between">
            <div>
              <h1>Мұғалім панелі</h1>
              <p>Курстарыңызды басқарып, студент прогресін бақылаңыз</p>
            </div>
            <button onClick={() => setShowCreateModal(true)} className="btn btn-hero-create">
              + Жаңа курс
            </button>
          </div>
        </div>
      </div>

      <div className="container">
        {stats && (
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📚</div>
              <div className="stat-info"><h3>Менің курстарым</h3><p className="stat-number">{stats.total_courses || 0}</p></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">👥</div>
              <div className="stat-info"><h3>Барлық студенттер</h3><p className="stat-number">{stats.total_students || 0}</p></div>
            </div>
          </div>
        )}

        <div className="card">
          <div className="section-header">
            <h2>Менің курстарым</h2>
            <button onClick={() => setShowCreateModal(true)} className="btn btn-primary btn-sm">+ Жаңа курс</button>
          </div>

          {courses.length > 0 && (
            <div className="td-controls">
              <div className="td-filter-tabs">
                {[
                  { key: 'all', label: 'Барлығы', count: courses.length },
                  { key: 'published', label: 'Жарияланған', count: courses.filter(c => c.isPublished).length },
                  { key: 'draft', label: 'Жоба', count: courses.filter(c => !c.isPublished).length },
                ].map(tab => (
                  <button
                    key={tab.key}
                    className={'td-ftab' + (courseFilter === tab.key ? ' td-ftab-active' : '')}
                    onClick={() => setCourseFilter(tab.key)}
                  >
                    {tab.label}
                    {tab.count > 0 && <span className="td-ftab-count">{tab.count}</span>}
                  </button>
                ))}
              </div>
              <input
                type="text"
                className="td-search"
                placeholder="Курстарды іздеу..."
                value={courseSearch}
                onChange={e => setCourseSearch(e.target.value)}
              />
            </div>
          )}

          {(() => {
            let displayCourses = courses;
            if (courseFilter === 'published') displayCourses = courses.filter(c => c.isPublished);
            if (courseFilter === 'draft') displayCourses = courses.filter(c => !c.isPublished);
            if (courseSearch) displayCourses = displayCourses.filter(c =>
              c.title.toLowerCase().includes(courseSearch.toLowerCase()) ||
              (c.category || '').toLowerCase().includes(courseSearch.toLowerCase())
            );
            return displayCourses.length === 0 ? (
              courses.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-state-icon">🎓</span>
                  <h3>Курстар жоқ</h3>
                  <p>Бірінші курсыңызды жасап, студенттерді үйрете бастаңыз</p>
                  <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
                    Бірінші курс жасау
                  </button>
                </div>
              ) : (
                <div className="empty-state" style={{ padding: '1.5rem 0' }}>
                  <span className="empty-state-icon">📭</span>
                  <p>Бұл сүзгіге сәйкес курстар жоқ</p>
                  <button className="btn btn-secondary btn-sm" onClick={() => { setCourseFilter('all'); setCourseSearch(''); }}>
                    Барлығын көрсету
                  </button>
                </div>
              )
            ) : (
            <div className="teacher-courses-grid">
              {displayCourses.map(course => (
                <div key={course.id} className="teacher-course-card">
                  {course.thumbnail_url ? (
                    <div className="tcc-thumbnail">
                      <img src={course.thumbnail_url} alt={course.title} />
                    </div>
                  ) : (
                    <div className="tcc-header">
                      <div className="tcc-icon">📚</div>
                    </div>
                  )}
                  <div className="tcc-badges">
                    <span className={'badge level-' + (course.level || 'beginner')}>{course.level || 'Beginner'}</span>
                    {course.category && <span className="badge badge-gray">{course.category}</span>}
                    <span className={'badge ' + (course.isPublished ? 'badge-published' : 'badge-draft')}>
                      {course.isPublished ? '● Жарияланған' : '○ Жоба'}
                    </span>
                  </div>
                  <h3 className="tcc-title">{course.title}</h3>
                  <p className="tcc-desc">{course.description}</p>
                  <div className="tcc-stats">
                    <span>👥 {course.student_count || 0} студент</span>
                    <span>📖 {course.lesson_count || 0} сабақ</span>
                  </div>
                  <div className="tcc-actions">
                    <Link to={'/courses/' + course.id} className="btn btn-secondary btn-sm">Қарау</Link>
                    <button onClick={() => setEditingCourse(course)} className="btn btn-secondary btn-sm">Өңдеу</button>
                    <Link to={'/teacher/courses/' + course.id + '/manage'} className="btn btn-primary btn-sm">Басқару</Link>
                    <Link to={'/teacher/courses/' + course.id + '/analytics'} className="btn btn-secondary btn-sm">Аналитика</Link>
                    <button
                      onClick={() => handleTogglePublish(course.id)}
                      className={'btn btn-sm ' + (course.isPublished ? 'btn-warning' : 'btn-success')}
                    >
                      {course.isPublished ? 'Жарияланымды алу' : 'Жариялау'}
                    </button>
                    <button onClick={() => handleDeleteCourse(course.id, course.title)} className="btn btn-danger btn-sm">Жою</button>
                  </div>
                </div>
              ))}
            </div>
            );
          })()}
        </div>
      </div>

      {showCreateModal && (
        <CreateCourseModal onClose={() => setShowCreateModal(false)} onCreate={handleCreateCourse} />
      )}
      {editingCourse && (
        <EditCourseModal
          course={editingCourse}
          onClose={() => setEditingCourse(null)}
          onUpdate={handleUpdateCourse}
        />
      )}
    </div>
  );
};

export default TeacherDashboard;
