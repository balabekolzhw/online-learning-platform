import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div style={{
      minHeight: 'calc(100vh - 64px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#f8fafc',
      padding: '2rem'
    }}>
      <div style={{ textAlign: 'center', maxWidth: 480 }}>
        <div style={{ fontSize: 80, marginBottom: '1rem', lineHeight: 1 }}>404</div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1e293b', marginBottom: '0.75rem' }}>
          Бет табылмады
        </h1>
        <p style={{ color: '#64748b', fontSize: '1rem', lineHeight: 1.6, marginBottom: '2rem' }}>
          Іздеген бетіңіз жоқ немесе жылжытылған. Дұрыс жолға оралайық.
        </p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => navigate(-1)}
            className="btn btn-secondary"
          >
            ← Артқа
          </button>
          <Link to="/" className="btn btn-primary">
            Басты бетке
          </Link>
          <Link to="/courses" className="btn btn-secondary">
            Курстарды шолу
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
