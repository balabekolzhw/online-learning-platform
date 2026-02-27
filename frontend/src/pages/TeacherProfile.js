import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import './TeacherProfile.css';

const StarRating = ({ rating }) => (
  <span className="tp-stars">
    {[1,2,3,4,5].map(s => (
      <span key={s} style={{ color: s <= Math.round(rating) ? '#f59e0b' : '#e2e8f0' }}>★</span>
    ))}
    <span className="tp-rating-val">{rating ? Number(rating).toFixed(1) : '0.0'}</span>
  </span>
);

const TeacherProfile = () => {
  const { teacherId } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/users/' + teacherId + '/public')
      .then(r => setProfile(r.data))
      .catch(err => setError(err.response?.data?.error || 'Teacher not found'))
      .finally(() => setLoading(false));
  }, [teacherId]);

  if (loading) return (
    <div className="loading">
      <div className="loading-spinner"></div>
      Жүктелуде...
    </div>
  );

  if (error) return (
    <div className="container mt-3">
      <div className="alert alert-error">{error}</div>
      <Link to="/courses" className="btn btn-secondary mt-2">← Курстарға оралу</Link>
    </div>
  );

  const joinYear = profile.createdAt ? new Date(profile.createdAt).getFullYear() : null;

  return (
    <div className="teacher-profile-page">
      <div className="tp-hero">
        <div className="container">
          <div className="tp-hero-inner">
            <div className="tp-avatar">
              {profile.avatar
                ? <img src={profile.avatar} alt={profile.full_name} />
                : <span>{profile.full_name ? profile.full_name.charAt(0).toUpperCase() : 'T'}</span>
              }
            </div>
            <div className="tp-hero-info">
              <div className="tp-role-badge">Мұғалім</div>
              <h1 className="tp-name">{profile.full_name}</h1>
              {profile.bio && <p className="tp-bio">{profile.bio}</p>}
              <div className="tp-meta">
                {joinYear && <span>📅 {joinYear} жылдан бері оқытады</span>}
                <span>📚 {profile.courseCount || 0} курс</span>
                <span>👥 {profile.studentCount || 0} студент</span>
                {profile.avgRating > 0 && (
                  <span>⭐ {Number(profile.avgRating).toFixed(1)} орт. баға</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container tp-body">
        <h2 className="tp-section-title">{profile.full_name} авторының курстары</h2>

        {profile.courses.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon">📚</span>
            <h3>Жарияланған курстар жоқ</h3>
          </div>
        ) : (
          <div className="tp-courses-grid">
            {profile.courses.map(course => (
              <Link to={'/courses/' + course.id} key={course.id} className="tp-course-card">
                <div className="tp-card-image">
                  {course.thumbnail_url
                    ? <img src={course.thumbnail_url} alt={course.title} />
                    : <div className="tp-card-placeholder">📚</div>
                  }
                  {course.level && (
                    <span className={'course-level badge level-' + course.level}>{course.level}</span>
                  )}
                </div>
                <div className="tp-card-body">
                  {course.category && <p className="tp-card-cat">{course.category}</p>}
                  <h3 className="tp-card-title">{course.title}</h3>
                  {course.description && <p className="tp-card-desc">{course.description}</p>}
                  {course.tags && course.tags.length > 0 && (
                    <div className="tp-card-tags">
                      {course.tags.slice(0, 4).map(tag => (
                        <span key={tag} className="tag-chip">{tag}</span>
                      ))}
                    </div>
                  )}
                  <div className="tp-card-footer">
                    <StarRating rating={course.averageRating} />
                    <div className="tp-card-counts">
                      {(course.student_count > 0 || course.studentCount > 0) && (
                        <span>👥 {course.student_count || course.studentCount}</span>
                      )}
                      {(course.lesson_count > 0 || course.lessonCount > 0) && (
                        <span>📖 {course.lesson_count || course.lessonCount}</span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherProfile;
