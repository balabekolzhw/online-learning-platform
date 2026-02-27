import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';
import './CourseDetail.css';

const StarRating = ({ rating, interactive, onRate }) => {
  const [hover, setHover] = useState(0);
  return (
    <span className="stars-interactive">
      {[1,2,3,4,5].map(s => (
        <span key={s}
          style={{ color: s <= (hover || Math.round(rating)) ? '#f59e0b' : '#e2e8f0', cursor: interactive ? 'pointer' : 'default', fontSize: 20 }}
          onMouseEnter={() => interactive && setHover(s)}
          onMouseLeave={() => interactive && setHover(0)}
          onClick={() => interactive && onRate && onRate(s)}
        >★</span>
      ))}
    </span>
  );
};

const CourseDetail = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const { showToast } = useToast();
  const [course, setCourse] = useState(null);
  const [enrolled, setEnrolled] = useState(false);
  const [enrollment, setEnrollment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [activeTab, setActiveTab] = useState('content');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    fetchCourse();
    if (user) checkEnrollment();
  }, [id, user]);

  const fetchCourse = async () => {
    try {
      const res = await api.get("/courses/" + id);
      setCourse(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const checkEnrollment = async () => {
    try {
      const res = await api.get("/enrollments/check/" + id);
      setEnrolled(res.data.enrolled);
      setEnrollment(res.data.enrollment);
    } catch {}
  };

  const handleEnroll = async () => {
    setEnrolling(true);
    try {
      await api.post('/enrollments', { course_id: id });
      setEnrolled(true);
      showToast('Курсқа сәтті тіркелдіңіз!', 'success');
      checkEnrollment();
    } catch (err) {
      showToast(err.response?.data?.error || 'Тіркелу сәтсіз болды', 'error');
    } finally {
      setEnrolling(false);
    }
  };

  const handleSubmitReview = async () => {
    setSubmittingReview(true);
    try {
      await api.post("/courses/" + id + "/rate", { rating: reviewRating, review: reviewText });
      showToast('Пікір сәтті жіберілді!', 'success');
      fetchCourse();
      setReviewText('');
    } catch (err) {
      showToast(err.response?.data?.error || 'Пікірді жіберу сәтсіз болды', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const isOwnCourse = user && (
    user.role === 'admin' ||
    (user.role === 'teacher' && course && course.teacher_email === user.email)
  );

  if (loading) return <div className="loading"><div className="loading-spinner"></div>Жүктелуде...</div>;
  if (!course) return <div className="container mt-3"><div className="alert alert-error">Курс табылмады</div></div>;

  const avgRating = course.averageRating || 0;
  const ratingCount = course.ratings ? course.ratings.length : 0;

  return (
    <div className="course-detail-page">
      <div className="cd-hero">
        <div className="container">
          <div className="cd-hero-content">
            <div className="cd-hero-left">
              {course.category && <span className="cd-category">{course.category}</span>}
              <h1>{course.title}</h1>
              <p className="cd-description">{course.description}</p>

              {course.tags && course.tags.length > 0 && (
                <div className="cd-tags">
                  {course.tags.map(t => (
                    <span key={t} className="cd-tag-chip">{t}</span>
                  ))}
                </div>
              )}

              <div className="cd-meta-row">
                <div className="cd-rating-display">
                  <span className="cd-rating-num">{avgRating.toFixed(1)}</span>
                  <StarRating rating={avgRating} />
                  <span className="cd-rating-count">({ratingCount} пікір)</span>
                </div>
                <span className="cd-divider">•</span>
                <span>👥 {course.student_count || 0} студент</span>
                <span className="cd-divider">•</span>
                <span>📖 {course.lessons ? course.lessons.length : 0} сабақ</span>
              </div>

              <div className="cd-teacher-info">
                <div className="cd-teacher-avatar">
                  {course.teacher_avatar ? (
                    <img src={course.teacher_avatar} alt={course.teacher_name} />
                  ) : (
                    <span>{course.teacher_name ? course.teacher_name.charAt(0) : 'T'}</span>
                  )}
                </div>
                <div>
                  <p className="cd-teacher-label">Мұғалім</p>
                  <p className="cd-teacher-name">
                    {course.teacher_id
                      ? <Link to={'/teachers/' + course.teacher_id} className="cd-teacher-link">{course.teacher_name}</Link>
                      : course.teacher_name
                    }
                  </p>
                </div>
              </div>
            </div>

            <div className="cd-hero-card">
              {course.thumbnail_url ? (
                <img src={course.thumbnail_url} alt={course.title} className="cd-thumbnail" />
              ) : (
                <div className="cd-thumbnail-placeholder">📚</div>
              )}
              <div className="cd-card-body">
                {user?.role === 'student' ? (
                  enrolled ? (
                    <>
                      <div className="alert alert-success">Сіз бұл курсқа тіркелдіңіз!</div>
                      {enrollment && (
                        <div className="cd-progress">
                          <div className="cd-progress-label">
                            <span>Сіздің прогресіңіз</span>
                            <span className="font-bold">{enrollment.progress || 0}%</span>
                          </div>
                          <div className="progress-bar">
                            <div className="progress-fill" style={{ width: (enrollment.progress || 0) + "%" }}></div>
                          </div>
                        </div>
                      )}
                      {course.lessons && course.lessons.length > 0 && (
                        <Link
                          to={'/courses/' + id + '/lessons/' + (course.lessons[0].id || course.lessons[0]._id)}
                          className="btn btn-primary btn-block mt-2"
                        >
                          {enrollment && enrollment.progress > 0 ? '▶ Жалғастыру' : '▶ Бастау'}
                        </Link>
                      )}
                      {enrollment && enrollment.completed && (
                        <Link to={'/courses/' + id + '/certificate'} className="cd-cert-link">
                          🏆 Сертификатыңызды қарау
                        </Link>
                      )}
                    </>
                  ) : (
                    <button onClick={handleEnroll} className="btn btn-primary btn-block btn-lg" disabled={enrolling}>
                      {enrolling ? 'Тіркелуде...' : 'Тегін тіркелу'}
                    </button>
                  )
                ) : !user ? (
                  <a href="/register" className="btn btn-primary btn-block btn-lg">Тіркелу үшін кіріңіз</a>
                ) : isOwnCourse ? (
                  <div className="cd-owner-actions">
                    <div className="cd-owner-label">Бұл курсты сіз жасадыңыз</div>
                    <Link to={'/teacher/courses/' + id + '/manage'} className="btn btn-primary btn-block">
                      Мазмұнды басқару
                    </Link>
                    <Link to={'/teacher/courses/' + id + '/analytics'} className="btn btn-secondary btn-block btn-sm">
                      Аналитиканы қарау
                    </Link>
                    <Link to="/teacher" className="btn btn-secondary btn-block btn-sm">
                      ← Панель
                    </Link>
                  </div>
                ) : null}

                <div className="cd-course-details">
                  <div className="cd-detail-item"><span>📊</span><span>Деңгей: <strong>{course.level === 'beginner' ? 'Бастауыш' : course.level === 'intermediate' ? 'Орта' : course.level === 'advanced' ? 'Жоғары' : course.level || 'Бастауыш'}</strong></span></div>
                  <div className="cd-detail-item"><span>📖</span><span>{course.lessons ? course.lessons.length : 0} сабақ</span></div>
                  <div className="cd-detail-item"><span>📝</span><span>{course.tests ? course.tests.length : 0} тест</span></div>
                  <div className="cd-detail-item"><span>♾️</span><span>Толық мәңгілік қол жеткізу</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isOwnCourse && course && !course.isPublished && (
        <div className="container mt-2">
          <div className="alert alert-warning">
            ⚠ Бұл курс қазіргі уақытта <strong>Жоба</strong> күйінде және студенттерге көрінбейді.
            Жариялау үшін <Link to="/teacher">Мұғалім панеліне</Link> өтіңіз.
          </div>
        </div>
      )}

      <div className="container cd-body">
        <div className="cd-tabs">
          {['content', 'reviews'].map(tab => (
            <button key={tab} className={"cd-tab " + (activeTab === tab ? 'cd-tab-active' : '')} onClick={() => setActiveTab(tab)}>
              {tab === 'content' ? 'Курс мазмұны' : 'Пікірлер'}
              {tab === 'reviews' && ratingCount > 0 && <span className="cd-tab-badge">{ratingCount}</span>}
            </button>
          ))}
        </div>

        {activeTab === 'content' && (
          <div className="cd-content animate-fade-in">
            <div className="card">
              <h2>Сабақтар</h2>
              {course.lessons && course.lessons.length > 0 ? (
                <div className="lessons-list">
                  {course.lessons.map((lesson, i) => {
                    const lid = lesson.id || lesson._id;
                    const lessonContent = (
                      <>
                        <div className="lesson-num">{i + 1}</div>
                        <div className="lesson-info">
                          <h4>{lesson.title}</h4>
                          {lesson.duration > 0 && <span className="lesson-duration">⏱ {lesson.duration} мин</span>}
                        </div>
                        <div className="lesson-badges">
                          {lesson.video_url && <span className="badge badge-info">Видео</span>}
                          {lesson.content && <span className="badge badge-gray">Мақала</span>}
                          {enrolled && <span className="badge badge-success">→</span>}
                        </div>
                      </>
                    );
                    return enrolled ? (
                      <Link key={lid} to={'/courses/' + id + '/lessons/' + lid} className="lesson-item lesson-item-link">
                        {lessonContent}
                      </Link>
                    ) : (
                      <div key={lid} className="lesson-item">
                        {lessonContent}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-muted">Сабақтар әлі жоқ.</p>
              )}
            </div>

            <div className="card cd-instructor-card">
              <h2>Мұғалім туралы</h2>
              <div className="cd-instructor-info">
                <div className="cd-instructor-avatar">
                  {course.teacher_avatar
                    ? <img src={course.teacher_avatar} alt={course.teacher_name} />
                    : <span>{course.teacher_name ? course.teacher_name.charAt(0) : 'T'}</span>
                  }
                </div>
                <div className="cd-instructor-details">
                  {course.teacher_id
                    ? <Link to={'/teachers/' + course.teacher_id} className="cd-instructor-name">{course.teacher_name}</Link>
                    : <p className="cd-instructor-name">{course.teacher_name}</p>
                  }
                  {course.teacher_bio
                    ? <p className="cd-instructor-bio">{course.teacher_bio}</p>
                    : <p className="cd-instructor-bio text-muted">Өмірбаян жоқ.</p>
                  }
                  {course.teacher_id && (
                    <Link to={'/teachers/' + course.teacher_id} className="btn btn-secondary btn-sm cd-instructor-btn">
                      Толық профильді қарау →
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {course.tests && course.tests.length > 0 && (
              <div className="card">
                <h2>Тесттер</h2>
                <div className="tests-list">
                  {course.tests.map(test => {
                    const tid = test.id || test._id;
                    const testContent = (
                      <>
                        <div className="test-icon">📝</div>
                        <div>
                          <h4>{test.title}</h4>
                          {test.description && <p>{test.description}</p>}
                        </div>
                        <span className="badge badge-warning">Өту: {test.passing_score}%</span>
                        {enrolled && <span className="badge badge-success">Тестті тапсыру →</span>}
                      </>
                    );
                    return enrolled ? (
                      <Link key={tid} to={'/tests/' + tid} className="test-item test-item-link">
                        {testContent}
                      </Link>
                    ) : (
                      <div key={tid} className="test-item">
                        {testContent}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="cd-reviews animate-fade-in">
            {enrolled && user?.role === 'student' && (
              <div className="card">
                <h3>Пікір қалдыру</h3>
                <div className="review-form">
                  <div className="review-rating-picker">
                    <label>Бағаңыз:</label>
                    <StarRating rating={reviewRating} interactive onRate={setReviewRating} />
                    <span className="review-rating-label">
                      {['', 'Нашар', 'Қанағаттанарлық', 'Жақсы', 'Өте жақсы', 'Тамаша'][reviewRating]}
                    </span>
                  </div>
                  <textarea className="form-control" placeholder="Курс туралы тәжірибеңізбен бөлісіңіз..." rows="4"
                    value={reviewText} onChange={e => setReviewText(e.target.value)} />
                  <button className="btn btn-primary mt-2" onClick={handleSubmitReview} disabled={submittingReview || !reviewText.trim()}>
                    {submittingReview ? 'Жіберілуде...' : 'Пікірді жіберу'}
                  </button>
                </div>
              </div>
            )}

            {ratingCount > 0 && (
              <div className="card cd-rating-summary">
                <div className="cd-rating-overall">
                  <span className="cd-rating-big">{avgRating.toFixed(1)}</span>
                  <StarRating rating={avgRating} />
                  <span className="cd-rating-total">{ratingCount} пікір</span>
                </div>
                <div className="cd-rating-bars">
                  {[5,4,3,2,1].map(star => {
                    const count = (course.ratings || []).filter(r => r.rating === star).length;
                    const pct = ratingCount > 0 ? (count / ratingCount * 100) : 0;
                    return (
                      <div key={star} className="cd-bar-row">
                        <span className="cd-bar-label">{star} ★</span>
                        <div className="cd-bar-track">
                          <div className="cd-bar-fill" style={{ width: pct + '%' }}></div>
                        </div>
                        <span className="cd-bar-count">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="card">
              <h3>Студент пікірлері ({ratingCount})</h3>
              {course.ratings && course.ratings.length > 0 ? (
                <div className="reviews-list">
                  {course.ratings.map((r, i) => (
                    <div key={i} className="review-item">
                      <div className="review-header">
                        <div className="review-avatar">
                          {r.student?.avatar
                            ? <img src={r.student.avatar} alt={r.student.full_name} />
                            : (r.student?.full_name ? r.student.full_name.charAt(0).toUpperCase() : '?')
                          }
                        </div>
                        <div className="review-header-info">
                          <p className="review-name">{r.student?.full_name || 'Аноним'}</p>
                          <StarRating rating={r.rating} />
                        </div>
                        <span className="review-date">{new Date(r.createdAt).toLocaleDateString('kk-KZ', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                      </div>
                      {r.review && <p className="review-text">{r.review}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state" style={{ padding: '2rem 0' }}>
                  <span className="empty-state-icon">⭐</span>
                  <p>Пікірлер жоқ. Тәжірибеңізбен бірінші болып бөлісіңіз!</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CourseDetail;
