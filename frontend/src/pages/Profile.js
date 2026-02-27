import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';
import './Profile.css';

const BIO_MAX = 300;

const Profile = () => {
  const { user, updateUser } = useContext(AuthContext);
  const { showToast } = useToast();
  const [formData, setFormData] = useState({ full_name: '', bio: '', avatar: '', current_password: '', new_password: '' });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData(prev => ({ ...prev, full_name: user.full_name || '', bio: user.bio || '', avatar: user.avatar || '' }));
      api.get('/users/stats').then(r => setStats(r.data)).catch(() => {});
    }
  }, [user]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = { full_name: formData.full_name, bio: formData.bio, avatar: formData.avatar };
      if (formData.new_password) {
        payload.current_password = formData.current_password;
        payload.new_password = formData.new_password;
      }
      const res = await api.put('/users/profile', payload);
      updateUser(res.data);
      showToast('Профиль сәтті жаңартылды!');
      setFormData(prev => ({ ...prev, current_password: '', new_password: '' }));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  const roleColors = { admin: '#ef4444', teacher: '#8b5cf6', student: '#10b981' };

  return (
    <div className="profile-page">
      <div className="container">
        <div className="profile-grid">
          <div className="profile-sidebar">
            <div className="card profile-card">
              <div className="profile-avatar-large">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.full_name} />
                ) : (
                  <span>{user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}</span>
                )}
              </div>
              <h2 className="profile-name">{user.full_name}</h2>
              <span className="profile-role-badge" style={{ background: roleColors[user.role] + '20', color: roleColors[user.role] }}>
                {user.role}
              </span>
              <p className="profile-email">{user.email}</p>
              {user.bio && <p className="profile-bio">{user.bio}</p>}
            </div>

            {stats && (
              <div className="card">
                <h3 className="profile-stats-title">Статистикам</h3>
                {user.role === 'student' ? (
                  <div className="profile-stats">
                    <div className="profile-stat"><span>{stats.enrolled_courses || 0}</span><label>Тіркелген</label></div>
                    <div className="profile-stat"><span>{stats.completed_courses || 0}</span><label>Аяқталған</label></div>
                    <div className="profile-stat"><span>{stats.tests_taken || 0}</span><label>Тесттер</label></div>
                  </div>
                ) : user.role === 'teacher' ? (
                  <div className="profile-stats">
                    <div className="profile-stat"><span>{stats.total_courses || 0}</span><label>Курстар</label></div>
                    <div className="profile-stat"><span>{stats.total_students || 0}</span><label>Студенттер</label></div>
                  </div>
                ) : (
                  <div className="profile-stats">
                    <div className="profile-stat"><span>{stats.total_users || 0}</span><label>Пайдаланушылар</label></div>
                    <div className="profile-stat"><span>{stats.total_courses || 0}</span><label>Курстар</label></div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="profile-main">
            <div className="card">
              <h2 className="mb-3">Профильді өңдеу</h2>
              {error && <div className="alert alert-error">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Толық аты-жөні</label>
                  <input type="text" name="full_name" className="form-control"
                    value={formData.full_name} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Өзіңіз туралы</label>
                  <textarea name="bio" className="form-control" rows="3"
                    placeholder="Өзіңіз туралы айтып беріңіз..."
                    value={formData.bio} onChange={handleChange}
                    maxLength={BIO_MAX} />
                  <div className={'bio-counter' + (formData.bio.length >= BIO_MAX ? ' bio-counter-max' : '')}>
                    {formData.bio.length} / {BIO_MAX}
                  </div>
                </div>
                <div className="form-group">
                  <label>Аватар URL</label>
                  <input type="url" name="avatar" className="form-control"
                    placeholder="https://example.com/avatar.jpg"
                    value={formData.avatar} onChange={handleChange} />
                  {formData.avatar && (
                    <div className="avatar-preview-box">
                      <img
                        src={formData.avatar}
                        alt="Аватар алдын ала қарау"
                        className="avatar-preview-img"
                        onError={e => { e.target.style.display = 'none'; }}
                      />
                      <span className="avatar-preview-label">Алдын ала қарау</span>
                    </div>
                  )}
                </div>

                <div className="profile-section-divider">
                  <span>Құпия сөзді өзгерту (міндетті емес)</span>
                </div>

                <div className="form-group">
                  <label>Ағымдағы құпия сөз</label>
                  <div className="pwd-field-wrap">
                    <input type={showCurrentPwd ? 'text' : 'password'} name="current_password" className="form-control"
                      placeholder="Өзгерту үшін ағымдағы құпия сөзді енгізіңіз"
                      value={formData.current_password} onChange={handleChange} />
                    <button type="button" className="pwd-toggle" onClick={() => setShowCurrentPwd(v => !v)} tabIndex={-1}>
                      {showCurrentPwd ? '🙈' : '👁'}
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label>Жаңа құпия сөз</label>
                  <div className="pwd-field-wrap">
                    <input type={showNewPwd ? 'text' : 'password'} name="new_password" className="form-control"
                      placeholder="Жаңа құпия сөз (кемінде 6 таңба)"
                      value={formData.new_password} onChange={handleChange} minLength={formData.new_password ? 6 : undefined} />
                    <button type="button" className="pwd-toggle" onClick={() => setShowNewPwd(v => !v)} tabIndex={-1}>
                      {showNewPwd ? '🙈' : '👁'}
                    </button>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Сақталуда...' : 'Өзгерістерді сақтау'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
