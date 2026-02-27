import React, { useState, useContext } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './Auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user } = useContext(AuthContext);
  const navigate = useNavigate();

  if (user) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'teacher') return <Navigate to="/teacher" replace />;
    return <Navigate to="/student" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'teacher') navigate('/teacher');
      else navigate('/student');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-wrapper">
        <div className="auth-banner">
          <div className="auth-banner-logo">🎓</div>
          <h2>LearnHub-қа қайта қош келдіңіз</h2>
          <p>Оқу жолыңызды жалғастырыңыз. Сізді тамаша курстар күтіп тұр.</p>
          <div className="auth-banner-features">
            <div className="auth-banner-feature"><span>✓</span><span>Барлық курстарыңызға кіріңіз</span></div>
            <div className="auth-banner-feature"><span>✓</span><span>Прогресіңізді қадағалаңыз</span></div>
            <div className="auth-banner-feature"><span>✓</span><span>Аяқтаған соң сертификат алыңыз</span></div>
          </div>
        </div>

        <div className="auth-form-side">
          <h1 className="auth-title">Кіру</h1>
          <p className="auth-subtitle">Тіркелгіңізге кіру үшін деректеріңізді енгізіңіз</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Электрондық пошта</label>
              <input type="email" className="form-control" value={email}
                onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" />
            </div>
            <div className="form-group">
              <label>Құпия сөз</label>
              <input type="password" className="form-control" value={password}
                onChange={e => setPassword(e.target.value)} required placeholder="Құпия сөзіңізді енгізіңіз" />
            </div>
            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
              {loading ? 'Кіру...' : 'Кіру'}
            </button>
          </form>

          <div className="auth-footer">
            Тіркелгіңіз жоқ па? <Link to="/register">Тегін тіркелу</Link>
          </div>

          <div className="demo-credentials">
            <h4>Демо деректері</h4>
            <p><strong>Әкімші:</strong> admin@learning.com / admin123</p>
            <p><strong>Мұғалім:</strong> teacher@learning.com / teacher123</p>
            <p><strong>Студент:</strong> student@learning.com / student123</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
