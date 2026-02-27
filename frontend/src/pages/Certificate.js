import React, { useEffect, useState, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axios';
import './Certificate.css';

const Certificate = () => {
  const { courseId } = useParams();
  const { user } = useContext(AuthContext);
  const [course, setCourse] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [courseRes, enrollRes] = await Promise.all([
          api.get('/courses/' + courseId),
          api.get('/enrollments/check/' + courseId)
        ]);
        setCourse(courseRes.data);
        setEnrollment(enrollRes.data.enrollment);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [courseId]);

  if (loading) return (
    <div className="loading">
      <div className="loading-spinner"></div>
    </div>
  );

  if (!course || !enrollment || !enrollment.completed) {
    return (
      <div className="container mt-3">
        <div className="alert alert-error">
          Сертификат қол жетімді емес. Сертификат алу үшін алдымен курсты аяқтаңыз.
        </div>
        <Link to={'/courses/' + courseId} className="btn btn-primary mt-2">
          Курсқа оралу
        </Link>
      </div>
    );
  }

  const completionDate = new Date(enrollment.updatedAt || enrollment.createdAt || Date.now())
    .toLocaleDateString('kk-KZ', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="certificate-page">
      <div className="cert-actions">
        <Link to="/student" className="btn btn-secondary btn-sm">← Менің панелім</Link>
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
          🖨 Сертификатты басып шығару
        </button>
      </div>

      <div className="certificate-wrapper" id="certificate">
        <div className="certificate">
          <div className="cert-border">
            <div className="cert-inner">
              <div className="cert-top">
                <div className="cert-logo">🎓</div>
                <h1 className="cert-platform">LearnHub</h1>
                <p className="cert-subtitle-text">Аяқтау сертификаты</p>
              </div>

              <div className="cert-body">
                <p className="cert-presents">Осымен куәландырамыз</p>
                <h2 className="cert-student-name">{user && user.full_name}</h2>
                <p className="cert-presents">курсын сәтті аяқтады</p>
                <h3 className="cert-course-title">"{course.title}"</h3>
                {(course.category || course.level) && (
                  <p className="cert-category">
                    {course.category && course.category}
                    {course.category && course.level && ' · '}
                    {course.level && course.level.charAt(0).toUpperCase() + course.level.slice(1)}
                  </p>
                )}
              </div>

              <div className="cert-footer">
                <div className="cert-signature">
                  <div className="cert-sig-line"></div>
                  <p>{course.teacher_name || 'Мұғалім'}</p>
                  <p className="cert-sig-role">Курс мұғалімі</p>
                </div>
                <div className="cert-date">
                  <div className="cert-sig-line"></div>
                  <p>{completionDate}</p>
                  <p className="cert-sig-role">Аяқталған күні</p>
                </div>
              </div>

              <div className="cert-stamp">АЯҚТАЛДЫ</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Certificate;
