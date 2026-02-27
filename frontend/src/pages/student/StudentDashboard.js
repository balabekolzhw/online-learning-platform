import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import './StudentDashboard.css';

const ProgressRing = ({ value, size = 88, strokeWidth = 8 }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  return (
    <svg width={size} height={size} style={{ display: 'block' }}>
      <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth={strokeWidth} />
      <circle
        cx={size/2} cy={size/2} r={radius}
        fill="none" stroke="white" strokeWidth={strokeWidth}
        strokeDasharray={circumference} strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${size/2} ${size/2})`}
        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
      />
      <text x="50%" y="50%" textAnchor="middle" dy="0.35em" fill="white" fontSize="16" fontWeight="bold">{value}%</text>
    </svg>
  );
};

const StudentDashboard = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [unenrolling, setUnenrolling] = useState(null);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [statsRes, coursesRes] = await Promise.all([
        api.get('/users/stats'),
        api.get('/enrollments/my-courses')
      ]);
      setStats(statsRes.data);
      setEnrolledCourses(coursesRes.data);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUnenroll = async (courseId, courseTitle) => {
    if (!window.confirm('"' + courseTitle + '" курсынан шығасыз ба? Прогресіңіз жоғалады.')) return;
    setUnenrolling(courseId);
    try {
      await api.delete('/enrollments/' + courseId);
      setEnrolledCourses(prev => prev.filter(c => c.id !== courseId));
      showToast('"' + courseTitle + '" курсынан шықтыңыз', 'info');
    } catch {
      showToast('Курстан шығу сәтсіз болды', 'error');
    } finally {
      setUnenrolling(null);
    }
  };

  if (loading) return (
    <div className="loading">
      <div className="loading-spinner"></div>
      Жүктелуде...
    </div>
  );

  const completedCourses = enrolledCourses.filter(c => c.completed);
  const inProgressCourses = enrolledCourses.filter(c => !c.completed && c.progress > 0);
  const notStartedCourses = enrolledCourses.filter(c => !c.completed && (!c.progress || c.progress === 0));

  const displayCourses = activeTab === 'all'
    ? enrolledCourses
    : activeTab === 'completed'
      ? completedCourses
      : activeTab === 'in-progress'
        ? inProgressCourses
        : notStartedCourses;

  const overallProgress = enrolledCourses.length
    ? Math.round(enrolledCourses.reduce((sum, c) => sum + (c.progress || 0), 0) / enrolledCourses.length)
    : 0;

  return (
    <div className="student-dashboard">
      <div className="dashboard-hero">
        <div className="container">
          <div className="sd-hero-inner">
            <div>
              <h1>Менің оқу панелім</h1>
              <p>Прогресіңізді бақылаңыз және курстарыңызды жалғастырыңыз</p>
            </div>
            {enrolledCourses.length > 0 && (
              <div className="sd-progress-ring">
                <ProgressRing value={overallProgress} />
                <span className="sd-ring-label">Жалпы прогресс</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="container">

        {stats && (
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📚</div>
              <div className="stat-info">
                <h3>Тіркелген</h3>
                <p className="stat-number">{stats.enrolled_courses || 0}</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">✅</div>
              <div className="stat-info">
                <h3>Аяқталған</h3>
                <p className="stat-number">{stats.completed_courses || 0}</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🔄</div>
              <div className="stat-info">
                <h3>Үдерісте</h3>
                <p className="stat-number">{inProgressCourses.length}</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">📝</div>
              <div className="stat-info">
                <h3>Тапсырылған тест</h3>
                <p className="stat-number">{stats.tests_taken || 0}</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🏆</div>
              <div className="stat-info">
                <h3>Өткен тест</h3>
                <p className="stat-number">{stats.passed_tests || 0}</p>
              </div>
            </div>
          </div>
        )}

        <div className="card">
          <div className="section-header">
            <h2>Менің курстарым</h2>
            <Link to="/courses" className="btn btn-primary btn-sm">+ Тіркелу</Link>
          </div>

          {/* Tab filter */}
          {enrolledCourses.length > 0 && (
            <div className="sd-tabs">
              {[
                { key: 'all', label: 'Барлығы', count: enrolledCourses.length },
                { key: 'in-progress', label: 'Үдерісте', count: inProgressCourses.length },
                { key: 'completed', label: 'Аяқталған', count: completedCourses.length },
                { key: 'not-started', label: 'Басталмаған', count: notStartedCourses.length },
              ].map(tab => (
                <button
                  key={tab.key}
                  className={'sd-tab' + (activeTab === tab.key ? ' sd-tab-active' : '')}
                  onClick={() => setActiveTab(tab.key)}
                >
                  {tab.label}
                  {tab.count > 0 && <span className="sd-tab-count">{tab.count}</span>}
                </button>
              ))}
            </div>
          )}

          {enrolledCourses.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon">🎓</span>
              <h3>Курстар жоқ</h3>
              <p>Курсқа тіркеліп, оқу жолыңызды бастаңыз</p>
              <Link to="/courses" className="btn btn-primary">Курстарды зерттеу</Link>
            </div>
          ) : displayCourses.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon">📭</span>
              <h3>Бұл санатта курстар жоқ</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setActiveTab('all')}>Барлығын көрсету</button>
            </div>
          ) : (
            <div className="enrolled-grid">
              {displayCourses.map(course => (
                <div key={course.id} className={'enrolled-card' + (course.completed ? ' enrolled-card-done' : '')}>
                  <div className="enrolled-card-header">
                    {course.thumbnail_url ? (
                      <img src={course.thumbnail_url} alt={course.title} className="enrolled-thumb" />
                    ) : (
                      <div className="enrolled-thumb-placeholder">📚</div>
                    )}
                    {course.completed && (
                      <span className="badge badge-success enrolled-badge">✓ Аяқталды</span>
                    )}
                    {!course.completed && course.progress > 0 && (
                      <span className="badge badge-primary enrolled-badge">Үдерісте</span>
                    )}
                  </div>
                  <div className="enrolled-card-body">
                    <h3>{course.title}</h3>
                    <p className="enrolled-teacher">👨‍🏫 {course.teacher_id
                        ? <Link to={'/teachers/' + course.teacher_id} className="enrolled-teacher-link">{course.teacher_name}</Link>
                        : course.teacher_name
                      }</p>

                    <div className="enrolled-progress">
                      <div className="enrolled-progress-header">
                        <span>Прогресс</span>
                        <span className="font-bold">{course.progress || 0}%</span>
                      </div>
                      <div className="progress-bar">
                        <div
                          className={'progress-fill' + (course.completed ? ' progress-fill-done' : '')}
                          style={{ width: (course.progress || 0) + '%' }}
                        ></div>
                      </div>
                    </div>

                    <div className="enrolled-meta">
                      <span className="text-sm text-muted">📖 {course.completed_lessons || 0} / {course.total_lessons || 0} сабақ</span>
                      {course.level && (
                        <span className={'badge level-' + course.level + ' badge-sm'}>{course.level}</span>
                      )}
                    </div>

                    <div className="enrolled-actions">
                      {course.completed ? (
                        <>
                          <Link to={'/courses/' + course.id + '/certificate'} className="btn btn-primary btn-block">
                            🏆 Сертификатты қарау
                          </Link>
                          <Link to={'/courses/' + course.id} className="btn btn-secondary btn-block btn-sm">
                            Курсты қайта қарау
                          </Link>
                        </>
                      ) : (
                        <Link to={'/courses/' + course.id} className="btn btn-primary btn-block">
                          {course.progress > 0 ? '▶ Жалғастыру' : '▶ Бастау'}
                        </Link>
                      )}
                      <button
                        className="btn-unenroll"
                        onClick={() => handleUnenroll(course.id, course.title)}
                        disabled={unenrolling === course.id}
                      >
                        {unenrolling === course.id ? 'Шығуда...' : 'Шығу'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
