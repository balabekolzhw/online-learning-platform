import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/axios';
import './CourseAnalytics.css';

const ProgressBar = ({ value }) => (
  <div className="ca-pb-wrap">
    <div className="ca-pb-track">
      <div className="ca-pb-fill" style={{ width: Math.min(value, 100) + '%' }}></div>
    </div>
    <span className="ca-pb-text">{Math.round(value)}%</span>
  </div>
);

const CourseAnalytics = () => {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('enrolled_at');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [courseRes, studentsRes] = await Promise.all([
          api.get('/courses/' + courseId),
          api.get('/courses/' + courseId + '/students')
        ]);
        setCourse(courseRes.data);
        setStudents(studentsRes.data.students || []);
      } catch (err) {
        setError('Аналитика деректерін жүктеу сәтсіз болды');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [courseId]);

  const filtered = students
    .filter(s =>
      !search ||
      (s.student_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.student_email || '').toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'progress') return (b.progress || 0) - (a.progress || 0);
      if (sortBy === 'name') return (a.student_name || '').localeCompare(b.student_name || '');
      if (sortBy === 'completed') return (b.completed ? 1 : 0) - (a.completed ? 1 : 0);
      return new Date(b.enrolled_at) - new Date(a.enrolled_at);
    });

  const avgProgress = students.length
    ? Math.round(students.reduce((sum, s) => sum + (s.progress || 0), 0) / students.length)
    : 0;

  const exportCSV = () => {
    const headers = ['Name', 'Email', 'Progress (%)', 'Lessons Completed', 'Total Lessons', 'Status', 'Enrolled Date'];
    const rows = filtered.map(s => [
      s.student_name || 'Unknown',
      s.student_email || '',
      Math.round(s.progress || 0),
      s.completed_lessons || 0,
      s.total_lessons || 0,
      s.completed ? 'Аяқталды' : (s.progress || 0) > 0 ? 'Үдерісте' : 'Басталмаған',
      s.enrolled_at ? new Date(s.enrolled_at).toLocaleDateString() : ''
    ]);
    const csv = [headers, ...rows]
      .map(row => row.map(cell => '"' + String(cell).replace(/"/g, '""') + '"').join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (course?.title || 'course').replace(/[^a-z0-9]/gi, '-') + '-students.csv';
    a.click();
    URL.revokeObjectURL(url);
  };
  const completedCount = students.filter(s => s.completed).length;
  const inProgressCount = students.filter(s => !s.completed && (s.progress || 0) > 0).length;
  const notStartedCount = students.filter(s => (s.progress || 0) === 0).length;

  if (loading) return (
    <div className="loading">
      <div className="loading-spinner"></div>
      Жүктелуде...
    </div>
  );

  return (
    <div className="course-analytics">
      <div className="ca-hero">
        <div className="container">
          <div className="ca-breadcrumb">
            <Link to="/teacher">Мұғалім панелі</Link>
            <span>/</span>
            <span>{course?.title || 'Курс'}</span>
            <span>/</span>
            <span>Аналитика</span>
          </div>
          <h1>Курс аналитикасы</h1>
          {course && <p className="ca-course-name">{course.title}</p>}
        </div>
      </div>

      <div className="container">
        {error && <div className="alert alert-error">{error}</div>}

        <div className="ca-stats-grid">
          <div className="ca-stat-card">
            <div className="ca-stat-icon" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>👥</div>
            <div className="ca-stat-info">
              <p className="ca-stat-label">Барлық студенттер</p>
              <p className="ca-stat-value">{students.length}</p>
            </div>
          </div>
          <div className="ca-stat-card">
            <div className="ca-stat-icon" style={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }}>📊</div>
            <div className="ca-stat-info">
              <p className="ca-stat-label">Орт. прогресс</p>
              <p className="ca-stat-value">{avgProgress}%</p>
            </div>
          </div>
          <div className="ca-stat-card">
            <div className="ca-stat-icon" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>🏆</div>
            <div className="ca-stat-info">
              <p className="ca-stat-label">Аяқталған</p>
              <p className="ca-stat-value">{completedCount}</p>
            </div>
          </div>
          <div className="ca-stat-card">
            <div className="ca-stat-icon" style={{ background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)' }}>⏳</div>
            <div className="ca-stat-info">
              <p className="ca-stat-label">Үдерісте</p>
              <p className="ca-stat-value">{inProgressCount}</p>
            </div>
          </div>
        </div>

        {students.length > 0 && (
          <div className="ca-distribution card">
            <h3>Прогресс үлестірімі</h3>
            <div className="ca-dist-bars">
              <div className="ca-dist-item">
                <span className="ca-dist-label">Аяқталған</span>
                <div className="ca-dist-bar-wrap">
                  <div className="ca-dist-bar" style={{
                    width: students.length ? (completedCount / students.length * 100) + '%' : '0%',
                    background: '#10b981'
                  }}></div>
                </div>
                <span className="ca-dist-count">{completedCount}</span>
              </div>
              <div className="ca-dist-item">
                <span className="ca-dist-label">Үдерісте</span>
                <div className="ca-dist-bar-wrap">
                  <div className="ca-dist-bar" style={{
                    width: students.length ? (inProgressCount / students.length * 100) + '%' : '0%',
                    background: '#f59e0b'
                  }}></div>
                </div>
                <span className="ca-dist-count">{inProgressCount}</span>
              </div>
              <div className="ca-dist-item">
                <span className="ca-dist-label">Басталмаған</span>
                <div className="ca-dist-bar-wrap">
                  <div className="ca-dist-bar" style={{
                    width: students.length ? (notStartedCount / students.length * 100) + '%' : '0%',
                    background: '#94a3b8'
                  }}></div>
                </div>
                <span className="ca-dist-count">{notStartedCount}</span>
              </div>
            </div>
          </div>
        )}

        <div className="card">
          <div className="ca-table-header">
            <h3>Тіркелген студенттер</h3>
            <div className="ca-table-controls">
              <input
                type="text"
                className="ca-search"
                placeholder="Студенттерді іздеу..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <select className="ca-sort" value={sortBy} onChange={e => setSortBy(e.target.value)}>
                <option value="enrolled_at">Сұрыптау: Жаңасы</option>
                <option value="progress">Сұрыптау: Прогресс</option>
                <option value="name">Сұрыптау: Аты</option>
                <option value="completed">Сұрыптау: Аяқталған</option>
              </select>
              {students.length > 0 && (
                <button className="btn btn-secondary btn-sm ca-export-btn" onClick={exportCSV} title="Export as CSV">
                  ↓ CSV
                </button>
              )}
            </div>
          </div>

          {students.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon">👥</span>
              <h3>Тіркелген студенттер жоқ</h3>
              <p>Студенттерді тарту үшін курсыңызбен бөлісіңіз</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon">🔍</span>
              <h3>Іздеуге сәйкес студенттер жоқ</h3>
            </div>
          ) : (
            <div className="ca-table-wrap">
              <table className="ca-table">
                <thead>
                  <tr>
                    <th>Студент</th>
                    <th>Прогресс</th>
                    <th>Сабақтар</th>
                    <th>Күй</th>
                    <th>Тіркелді</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s, i) => (
                    <tr key={i}>
                      <td>
                        <div className="ca-student-info">
                          <div className="ca-avatar">
                            {s.student_avatar
                              ? <img src={s.student_avatar} alt={s.student_name} />
                              : <span>{(s.student_name || '?').charAt(0).toUpperCase()}</span>
                            }
                          </div>
                          <div>
                            <p className="ca-student-name">{s.student_name || 'Белгісіз'}</p>
                            <p className="ca-student-email">{s.student_email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="ca-progress-cell">
                        <ProgressBar value={s.progress || 0} />
                      </td>
                      <td className="ca-lessons-cell">
                        {s.completed_lessons} / {s.total_lessons}
                      </td>
                      <td>
                        <span className={'ca-status-badge ' + (
                          s.completed ? 'ca-status-done' :
                          (s.progress || 0) > 0 ? 'ca-status-active' : 'ca-status-idle'
                        )}>
                          {s.completed ? '✓ Аяқталды' : (s.progress || 0) > 0 ? 'Үдерісте' : 'Басталмаған'}
                        </span>
                      </td>
                      <td className="ca-date-cell">
                        {s.enrolled_at ? new Date(s.enrolled_at).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="ca-back-row">
          <Link to="/teacher" className="btn btn-secondary">← Панельге оралу</Link>
          <Link to={'/teacher/courses/' + courseId + '/manage'} className="btn btn-primary">Мазмұнды басқару</Link>
        </div>
      </div>
    </div>
  );
};

export default CourseAnalytics;
