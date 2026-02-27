import React, { useState, useEffect, useContext } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axios';
import './Courses.css';

const StarRating = ({ rating }) => (
  <span className="stars">
    {[1,2,3,4,5].map(s => (
      <span key={s} style={{ color: s <= Math.round(rating) ? '#f59e0b' : '#e2e8f0' }}>★</span>
    ))}
    <span className="rating-val">{rating ? Number(rating).toFixed(1) : '0.0'}</span>
  </span>
);

const SkeletonCard = () => (
  <div className="skeleton-card">
    <div className="skeleton skeleton-img"></div>
    <div className="skeleton-body">
      <div className="skeleton skeleton-line" style={{ width: '50%' }}></div>
      <div className="skeleton skeleton-line" style={{ width: '90%', height: 18 }}></div>
      <div className="skeleton skeleton-line" style={{ width: '75%', height: 18 }}></div>
      <div className="skeleton skeleton-line" style={{ width: '80%' }}></div>
      <div className="skeleton skeleton-line" style={{ width: '45%' }}></div>
    </div>
  </div>
);

const Courses = () => {
  const { user } = useContext(AuthContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [level, setLevel] = useState(searchParams.get('level') || '');
  const [tag, setTag] = useState(searchParams.get('tag') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [categories, setCategories] = useState([]);
  const [enrolledIds, setEnrolledIds] = useState(new Set());

  useEffect(() => {
    fetchCourses();
    api.get('/courses/meta/categories').then(r => setCategories(r.data)).catch(() => {});
    if (user && user.role === 'student') {
      api.get('/enrollments/my-courses')
        .then(r => setEnrolledIds(new Set(r.data.map(c => String(c.id)))))
        .catch(() => {});
    }
  }, [user]);

  // Sync filters → URL params
  useEffect(() => {
    const params = {};
    if (search) params.search = search;
    if (category) params.category = category;
    if (level) params.level = level;
    if (tag) params.tag = tag;
    if (sort && sort !== 'newest') params.sort = sort;
    setSearchParams(params, { replace: true });
  }, [search, category, level, tag, sort]);

  useEffect(() => {
    let result = [...courses];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(c =>
        c.title.toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q) ||
        (c.teacher_name || '').toLowerCase().includes(q) ||
        (c.tags && c.tags.some(t => t.toLowerCase().includes(q)))
      );
    }
    if (category) result = result.filter(c => c.category === category);
    if (level) result = result.filter(c => c.level === level);
    if (tag) result = result.filter(c => c.tags && c.tags.includes(tag));
    if (sort === 'rating') result.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));
    if (sort === 'popular') result.sort((a, b) => (b.student_count || 0) - (a.student_count || 0));
    setFiltered(result);
  }, [courses, search, category, level, tag, sort]);

  const fetchCourses = async () => {
    try {
      const response = await api.get('/courses');
      setCourses(response.data);
    } catch (err) {
      setError('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  const allTags = [...new Set(courses.flatMap(c => c.tags || []))].sort();

  const levelLabel = (lv) => {
    if (lv === 'beginner') return 'Бастауыш';
    if (lv === 'intermediate') return 'Орта';
    if (lv === 'advanced') return 'Жоғары';
    return lv || 'Бастауыш';
  };

  if (loading) return (
    <div className="courses-page">
      <div className="courses-header">
        <div className="container">
          <h1>Курстарды зерттеу</h1>
          <p>Курстар жүктелуде...</p>
        </div>
      </div>
      <div className="container">
        <div className="courses-grid">
          {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    </div>
  );

  return (
    <div className="courses-page">
      <div className="courses-header">
        <div className="container">
          <h1>Курстарды зерттеу</h1>
          <p>
            {(search || category || level || tag)
              ? <><strong>{filtered.length}</strong> курс табылды ({courses.length} ішінен)</>
              : <>Дағдыларыңызды арттыратын {courses.length} курсты ашыңыз</>
            }
          </p>
        </div>
      </div>

      <div className="container">
        <div className="courses-controls">
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Курстар, тақырыптар, мұғалімдер..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="search-input"
            />
            {search && (
              <button className="search-clear" onClick={() => setSearch('')}>✕</button>
            )}
          </div>

          <div className="filters">
            <select className="filter-select" value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">Барлық санаттар</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>

            <select className="filter-select" value={level} onChange={e => setLevel(e.target.value)}>
              <option value="">Барлық деңгейлер</option>
              <option value="beginner">Бастауыш</option>
              <option value="intermediate">Орта</option>
              <option value="advanced">Жоғары</option>
            </select>

            <select className="filter-select" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="newest">Жаңасы</option>
              <option value="rating">Үздік бағаланған</option>
              <option value="popular">Танымалы</option>
            </select>
          </div>
        </div>

        {allTags.length > 0 && (
          <div className="tag-filter-bar">
            <span className="tag-filter-label">Тегтер:</span>
            {allTags.map(t => (
              <button
                key={t}
                className={'tag-chip' + (tag === t ? ' tag-chip-active' : '')}
                onClick={() => setTag(tag === t ? '' : t)}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        {(search || category || level || tag) && (
          <div className="results-info">
            <span><strong>{filtered.length}</strong> курс көрсетілуде ({courses.length} ішінен)</span>
            <button className="clear-filters" onClick={() => { setSearch(''); setCategory(''); setLevel(''); setTag(''); }}>
              Сүзгілерді тазалау
            </button>
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        {filtered.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon">🔍</span>
            <h3>Курстар табылмады</h3>
            <p>Іздеу немесе сүзгілерді өзгертіп көріңіз</p>
            <button className="btn btn-primary" onClick={() => { setSearch(''); setCategory(''); setLevel(''); }}>
              Сүзгілерді тазалау
            </button>
          </div>
        ) : (
          <div className="courses-grid">
            {filtered.map(course => {
              const isEnrolled = enrolledIds.has(String(course.id));
              return (
                <Link to={"/courses/" + course.id} key={course.id} className="course-card">
                  <div className="course-image">
                    {course.thumbnail_url ? (
                      <img src={course.thumbnail_url} alt={course.title} />
                    ) : (
                      <div className="course-placeholder">📚</div>
                    )}
                    <span className={"course-level badge level-" + (course.level || 'beginner')}>
                      {levelLabel(course.level)}
                    </span>
                    {isEnrolled && (
                      <span className="course-enrolled-badge">✓ Тіркелген</span>
                    )}
                  </div>
                  <div className="course-body">
                    {course.category && <p className="course-category">{course.category}</p>}
                    <h3 className="course-title">{course.title}</h3>
                    <p className="course-description">{course.description}</p>
                    {course.tags && course.tags.length > 0 && (
                      <div className="course-tags">
                        {course.tags.slice(0, 3).map(t => (
                          <button
                            key={t}
                            className={'tag-chip' + (tag === t ? ' tag-chip-active' : '')}
                            onClick={e => { e.preventDefault(); setTag(tag === t ? '' : t); }}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    )}
                  <p className="course-teacher">👨‍🏫 {course.teacher_id
                      ? <Link to={'/teachers/' + course.teacher_id} onClick={e => e.stopPropagation()} className="teacher-link">{course.teacher_name}</Link>
                      : course.teacher_name
                    }</p>
                    <div className="course-footer">
                      <StarRating rating={course.averageRating} />
                      <span className="course-students">👥 {course.student_count || 0}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Courses;
