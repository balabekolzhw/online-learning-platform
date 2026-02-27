import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('users');

  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [courseSearch, setCourseSearch] = useState('');

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [statsRes, usersRes, coursesRes] = await Promise.all([
        api.get('/users/stats'),
        api.get('/users'),
        api.get('/courses')
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
      setCourses(coursesRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Пайдаланушыны біржола жоясыз ба?')) return;
    try {
      await api.delete('/users/' + userId);
      setUsers(prev => prev.filter(u => u.id !== userId));
      showToast('Пайдаланушы жойылды', 'info');
    } catch {
      showToast('Пайдаланушыны жою сәтсіз болды', 'error');
    }
  };

  const handleChangeRole = async (userId, newRole) => {
    try {
      await api.put('/users/' + userId + '/role', { role: newRole });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
      showToast('Рөл ' + newRole + ' деп жаңартылды');
    } catch {
      showToast('Рөлді жаңарту сәтсіз болды', 'error');
    }
  };

  const handleDeleteCourse = async (courseId, courseTitle) => {
    if (!window.confirm('"' + courseTitle + '" курсын жоясыз ба? Барлық сабақтар мен тіркелулер жойылады.')) return;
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
      showToast('Курс күйін жаңарту сәтсіз болды', 'error');
    }
  };

  const filteredUsers = users.filter(u => {
    const matchSearch = !userSearch ||
      (u.full_name && u.full_name.toLowerCase().includes(userSearch.toLowerCase())) ||
      (u.email && u.email.toLowerCase().includes(userSearch.toLowerCase()));
    const matchRole = !roleFilter || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const filteredCourses = courses.filter(c =>
    !courseSearch ||
    c.title.toLowerCase().includes(courseSearch.toLowerCase()) ||
    (c.teacher_name && c.teacher_name.toLowerCase().includes(courseSearch.toLowerCase())) ||
    (c.category && c.category.toLowerCase().includes(courseSearch.toLowerCase()))
  );

  if (loading) return (
    <div className="loading">
      <div className="loading-spinner"></div>
      Жүктелуде...
    </div>
  );

  return (
    <div className="admin-dashboard">
      <div className="dashboard-hero">
        <div className="container">
          <h1>Әкімші панелі</h1>
          <p>Пайдаланушылар, курстар мен платформа параметрлерін басқарыңыз</p>
        </div>
      </div>

      <div className="container">
        {stats && (
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-icon">👥</div><div className="stat-info"><h3>Пайдаланушылар</h3><p className="stat-number">{stats.total_users}</p></div></div>
            <div className="stat-card"><div className="stat-icon">📚</div><div className="stat-info"><h3>Курстар</h3><p className="stat-number">{stats.total_courses}</p></div></div>
            <div className="stat-card"><div className="stat-icon">🎓</div><div className="stat-info"><h3>Студенттер</h3><p className="stat-number">{stats.total_students}</p></div></div>
            <div className="stat-card"><div className="stat-icon">👨‍🏫</div><div className="stat-info"><h3>Мұғалімдер</h3><p className="stat-number">{stats.total_teachers || 0}</p></div></div>
            <div className="stat-card"><div className="stat-icon">📈</div><div className="stat-info"><h3>Тіркелулер</h3><p className="stat-number">{stats.total_enrollments || 0}</p></div></div>
          </div>
        )}

        {/* Main tabs */}
        <div className="admin-tabs">
          <button className={'admin-tab' + (activeTab === 'users' ? ' admin-tab-active' : '')} onClick={() => setActiveTab('users')}>
            👥 Пайдаланушылар ({users.length})
          </button>
          <button className={'admin-tab' + (activeTab === 'courses' ? ' admin-tab-active' : '')} onClick={() => setActiveTab('courses')}>
            📚 Курстар ({courses.length})
          </button>
        </div>

        {/* ── USERS TAB ── */}
        {activeTab === 'users' && (
          <div className="card mt-0">
            <div className="section-header">
              <h2>Пайдаланушыларды басқару</h2>
              <span className="text-muted text-sm">{filteredUsers.length} / {users.length} пайдаланушы</span>
            </div>

            <div className="admin-filters">
              <div className="search-box" style={{ flex: 1, maxWidth: 360 }}>
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  className="search-input"
                  placeholder="Аты немесе поштасы бойынша іздеу..."
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                />
              </div>
              <select className="filter-select" value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
                <option value="">Барлық рөлдер</option>
                <option value="admin">Әкімші</option>
                <option value="teacher">Мұғалім</option>
                <option value="student">Студент</option>
              </select>
            </div>

            <div className="table-responsive mt-2">
              <table>
                <thead>
                  <tr>
                    <th>Пайдаланушы</th>
                    <th>Пошта</th>
                    <th>Рөл</th>
                    <th>Қосылған күні</th>
                    <th>Әрекеттер</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map(user => (
                    <tr key={user.id}>
                      <td>
                        <div className="user-cell">
                          <div className="user-avatar-sm">
                            {user.avatar
                              ? <img src={user.avatar} alt="" />
                              : <span>{user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}</span>
                            }
                          </div>
                          <span className="font-semibold">{user.full_name}</span>
                        </div>
                      </td>
                      <td className="text-muted text-sm">{user.email}</td>
                      <td>
                        <span className={'badge badge-' + (user.role === 'admin' ? 'danger' : user.role === 'teacher' ? 'primary' : 'success')}>
                          {user.role}
                        </span>
                      </td>
                      <td className="text-sm text-muted">{new Date(user.createdAt).toLocaleDateString('kk-KZ')}</td>
                      <td>
                        {user.role !== 'admin' && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <select
                              className="role-select"
                              value={user.role}
                              onChange={e => handleChangeRole(user.id, e.target.value)}
                            >
                              <option value="student">Студент</option>
                              <option value="teacher">Мұғалім</option>
                              <option value="admin">Әкімші</option>
                            </select>
                            <button onClick={() => handleDeleteUser(user.id)} className="btn btn-danger btn-sm">
                              Жою
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── COURSES TAB ── */}
        {activeTab === 'courses' && (
          <div className="card mt-0">
            <div className="section-header">
              <h2>Курстарды басқару</h2>
              <span className="text-muted text-sm">{filteredCourses.length} / {courses.length} курс</span>
            </div>

            <div className="admin-filters">
              <div className="search-box" style={{ flex: 1, maxWidth: 400 }}>
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  className="search-input"
                  placeholder="Атауы, мұғалімі немесе санаты бойынша іздеу..."
                  value={courseSearch}
                  onChange={e => setCourseSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="table-responsive mt-2">
              <table>
                <thead>
                  <tr>
                    <th>Курс</th>
                    <th>Мұғалім</th>
                    <th>Санат</th>
                    <th>Күй</th>
                    <th>Студенттер</th>
                    <th>Баға</th>
                    <th>Әрекеттер</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.map(course => (
                    <tr key={course.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 40, height: 40, borderRadius: 6,
                            background: course.thumbnail_url ? 'none' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'
                          }}>
                            {course.thumbnail_url
                              ? <img src={course.thumbnail_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              : <span style={{ fontSize: 18 }}>📚</span>
                            }
                          </div>
                          <span className="font-semibold text-sm">{course.title}</span>
                        </div>
                      </td>
                      <td className="text-sm text-muted">{course.teacher_name}</td>
                      <td className="text-sm">{course.category || '—'}</td>
                      <td>
                        <span className={course.isPublished ? 'badge badge-success' : 'badge badge-gray'}>
                          {course.isPublished ? 'Жарияланған' : 'Жоба'}
                        </span>
                      </td>
                      <td className="text-sm">{course.student_count || 0}</td>
                      <td className="text-sm">
                        {course.averageRating > 0 ? (
                          <span>⭐ {Number(course.averageRating).toFixed(1)}</span>
                        ) : '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <Link to={'/courses/' + course.id} className="btn btn-secondary btn-sm">Қарау</Link>
                          <button
                            onClick={() => handleTogglePublish(course.id)}
                            className={'btn btn-sm ' + (course.isPublished ? 'btn-warning' : 'btn-success')}
                          >
                            {course.isPublished ? 'Жарияланымды алу' : 'Жариялау'}
                          </button>
                          <button
                            onClick={() => handleDeleteCourse(course.id, course.title)}
                            className="btn btn-danger btn-sm"
                          >
                            Жою
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredCourses.length === 0 && (
                <div className="empty-state">
                  <span className="empty-state-icon">📭</span>
                  <p>Курстар табылмады</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
