import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axios';
import './Home.css';

const StarRating = ({ rating }) => {
  return (
    <span className="stars">
      {[1,2,3,4,5].map(s => (
        <span key={s} style={{ color: s <= Math.round(rating) ? '#f59e0b' : '#e2e8f0' }}>★</span>
      ))}
      <span className="rating-val">{rating ? rating.toFixed(1) : '0.0'}</span>
    </span>
  );
};

const useCountUp = (target, duration = 1200) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (target === null || target === undefined) return;
    const start = Date.now();
    const tick = () => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      setCount(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [target, duration]);
  return count;
};

const Home = () => {
  const { user } = useContext(AuthContext);
  const [featuredCourses, setFeaturedCourses] = useState([]);
  const [stats, setStats] = useState({ courses: null, students: null, teachers: null });
  const [inProgressCourses, setInProgressCourses] = useState([]);

  const coursesCount = useCountUp(stats.courses);
  const studentsCount = useCountUp(stats.students);
  const teachersCount = useCountUp(stats.teachers);

  useEffect(() => {
    api.get('/courses?sort=rating').then(r => {
      setFeaturedCourses(r.data.slice(0, 6));
    }).catch(() => {});

    api.get('/courses/meta/stats').then(r => {
      setStats({
        courses: r.data.courses,
        students: r.data.enrollments,
        teachers: r.data.teachers,
      });
    }).catch(() => {});

    if (user && user.role === 'student') {
      api.get('/enrollments/my-courses').then(r => {
        const inProgress = r.data
          .filter(c => !c.completed && c.progress > 0)
          .sort((a, b) => b.progress - a.progress)
          .slice(0, 3);
        setInProgressCourses(inProgress);
      }).catch(() => {});
    }
  }, [user]);

  const features = [
    { icon: '📚', title: 'Сапалы мазмұн', desc: 'Кәсіби педагогтар жасаған сарапшылық курстар' },
    { icon: '🎯', title: 'Интерактивті оқыту', desc: 'Сабақтар, тесттер арқылы жұмыс жасаңыз және нақты прогресіңізді бақылаңыз' },
    { icon: '👨‍🏫', title: 'Сарапшы мұғалімдер', desc: 'Оқытуға құмар тәжірибелі педагогтардан үйреніңіз' },
    { icon: '📊', title: 'Прогресті бақылау', desc: 'Ынталандыру үшін толыққанды аналитика және жетістік белгілері' },
    { icon: '🏆', title: 'Сертификаттар', desc: 'Курсты аяқтаған соң мансапқа пайдалы сертификат алыңыз' },
    { icon: '📱', title: 'Кез жерде оқыңыз', desc: 'Толық адаптивті — кез келген құрылғыда, кез келген уақытта оқыңыз' },
  ];

  return (
    <div className="home-container">
      <section className="hero-section">
        <div className="hero-bg"></div>
        <div className="hero-content animate-fade-in">
          <div className="hero-badge">🚀 Онлайн оқыту платформасы</div>
          <h1 className="hero-title">
            Болашағыңызды<br /><span className="hero-highlight">Қалыптастыратын Дағдылар</span>
          </h1>
          <p className="hero-subtitle">
            Сарапшы мұғалімдер жүргізетін жүздеген курстарды ашыңыз. Өз қарқыныңызбен оқып, мансабыңызды дамытыңыз.
          </p>
          <div className="hero-buttons">
            <Link to="/register" className="btn btn-hero-primary">Тегін бастау</Link>
            <Link to="/courses" className="btn btn-hero-secondary">Курстарды шолу</Link>
          </div>
          <div className="hero-stats">
            <div className="hero-stat">
              <strong>{stats.courses !== null ? coursesCount : '...'}</strong>
              <span>Курстар</span>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat">
              <strong>{stats.students !== null ? studentsCount : '...'}</strong>
              <span>Тіркелулер</span>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat">
              <strong>{stats.teachers !== null ? teachersCount : '...'}</strong>
              <span>Мұғалімдер</span>
            </div>
          </div>
        </div>
      </section>

      {inProgressCourses.length > 0 && (
        <section className="continue-section">
          <div className="container">
            <div className="section-label">Тоқтаған жерден жалғастырыңыз</div>
            <h2 className="section-title">Оқуды жалғастыру</h2>
            <div className="continue-grid">
              {inProgressCourses.map(course => (
                <Link to={'/courses/' + course.id} key={course.id} className="continue-card">
                  <div className="continue-thumb">
                    {course.thumbnail_url
                      ? <img src={course.thumbnail_url} alt={course.title} />
                      : <div className="continue-thumb-placeholder">📚</div>
                    }
                  </div>
                  <div className="continue-body">
                    <h3 className="continue-title">{course.title}</h3>
                    <p className="continue-teacher">👨‍🏫 {course.teacher_name}</p>
                    <div className="continue-progress">
                      <div className="continue-bar">
                        <div className="continue-fill" style={{ width: (course.progress || 0) + '%' }}></div>
                      </div>
                      <span className="continue-pct">{course.progress || 0}%</span>
                    </div>
                    <span className="continue-meta">{course.completed_lessons || 0} / {course.total_lessons || 0} lessons</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="features-section">
        <div className="container">
          <div className="section-label">Неліктен LearnHub?</div>
          <h2 className="section-title">Табысқа жету үшін қажеттінің бәрі</h2>
          <p className="section-subtitle">Заманауи оқушылар үшін жасалған толыққанды оқу жүйесі</p>
          <div className="features-grid">
            {features.map((f, i) => (
              <div className="feature-card" key={i} style={{ animationDelay: i * 0.1 + 's' }}>
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {featuredCourses.length > 0 && (
        <section className="featured-section">
          <div className="container">
            <div className="section-label">Үздік бағаланған</div>
            <h2 className="section-title">Таңдаулы курстар</h2>
            <div className="featured-grid">
              {featuredCourses.map(course => (
                <Link to={"/courses/" + course.id} key={course.id} className="featured-card">
                  <div className="featured-img">
                    {course.thumbnail_url ? (
                      <img src={course.thumbnail_url} alt={course.title} />
                    ) : (
                      <div className="featured-placeholder">📚</div>
                    )}
                    <span className={"badge level-" + (course.level || 'beginner')}>{course.level || 'Beginner'}</span>
                  </div>
                  <div className="featured-body">
                    <p className="featured-category">{course.category || 'General'}</p>
                    <h3>{course.title}</h3>
                    <p className="featured-teacher">by {course.teacher_id
                        ? <Link to={'/teachers/' + course.teacher_id} onClick={e => e.stopPropagation()} className="featured-teacher-link">{course.teacher_name}</Link>
                        : course.teacher_name
                      }</p>
                    <div className="featured-meta">
                      <StarRating rating={course.averageRating} />
                      <div className="featured-counts">
                        <span>👥 {course.student_count || 0}</span>
                        {course.lesson_count > 0 && <span>📖 {course.lesson_count}</span>}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <div className="text-center mt-4">
              <Link to="/courses" className="btn btn-outline btn-lg">Барлық курстарды қарау</Link>
            </div>
          </div>
        </section>
      )}

      <section className="cta-section">
        <div className="cta-inner">
          <h2>Оқу жолыңызды бастауға дайынсыз ба?</h2>
          <p>LearnHub-та дағдыларын дамытып жатқан мыңдаған студенттерге қосылыңыз</p>
          <div className="cta-buttons">
            <Link to="/register" className="btn btn-cta-primary">Тегін тіркелу</Link>
            <Link to="/courses" className="btn btn-cta-secondary">Курстарды зерттеу</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
