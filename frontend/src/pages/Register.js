import React, { useState, useContext } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './Auth.css';

const Register = () => {
  const [formData, setFormData] = useState({ email: '', password: '', full_name: '', role: 'student' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, user } = useContext(AuthContext);
  const navigate = useNavigate();

  if (user) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'teacher') return <Navigate to="/teacher" replace />;
    return <Navigate to="/student" replace />;
  }

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register(formData);
      if (user.role === 'teacher') navigate('/teacher');
      else navigate('/student');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-wrapper">
        <div className="auth-banner">
          <div className="auth-banner-logo">🚀</div>
          <h2>Бүгін оқу жолыңызды бастаңыз</h2>
          <p>Ең жылдам дамып келе жатқан онлайн оқыту платформасында мыңдаған студенттер мен мұғалімдерге қосылыңыз.</p>
          <div className="auth-banner-features">
            <div className="auth-banner-feature"><span>✓</span><span>Жүздеген курстарға қол жеткізу</span></div>
            <div className="auth-banner-feature"><span>✓</span><span>Өз қарқыныңызбен оқыңыз</span></div>
            <div className="auth-banner-feature"><span>✓</span><span>Сертификат алыңыз</span></div>
            <div className="auth-banner-feature"><span>✓</span><span>Бастау 100% тегін</span></div>
          </div>
        </div>

        <div className="auth-form-side">
          <h1 className="auth-title">Тіркелу</h1>
          <p className="auth-subtitle">LearnHub-қа қосылып, бүгін оқуды бастаңыз</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Толық аты-жөні</label>
              <input type="text" name="full_name" className="form-control"
                value={formData.full_name} onChange={handleChange} required placeholder="Аты-жөніңіз" />
            </div>
            <div className="form-group">
              <label>Электрондық пошта</label>
              <input type="email" name="email" className="form-control"
                value={formData.email} onChange={handleChange} required placeholder="you@example.com" />
            </div>
            <div className="form-group">
              <label>Құпия сөз</label>
              <input type="password" name="password" className="form-control"
                value={formData.password} onChange={handleChange} required minLength="6"
                placeholder="Кемінде 6 таңба" />
            </div>
            <div className="form-group">
              <label>Рөлді таңдаңыз:</label>
              <select name="role" className="form-control" value={formData.role} onChange={handleChange}>
                <option value="student">Студент — оқығым келеді</option>
                <option value="teacher">Мұғалім — үйреткім келеді</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
              {loading ? 'Тіркелу...' : 'Тегін тіркелу'}
            </button>
          </form>

          <div className="auth-footer">
            Тіркелгіңіз бар ма? <Link to="/login">Кіру</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
