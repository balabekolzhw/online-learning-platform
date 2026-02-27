import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';
import './LessonView.css';

const getVideoEmbed = (url) => {
  if (!url) return null;
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) return { type: 'youtube', id: ytMatch[1] };
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) return { type: 'vimeo', id: vimeoMatch[1] };
  return { type: 'direct', url };
};

const renderInline = (str, key = 0) => {
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`)/g;
  const parts = [];
  let last = 0, m;
  while ((m = regex.exec(str)) !== null) {
    if (m.index > last) parts.push(str.slice(last, m.index));
    if (m[2] !== undefined) parts.push(<strong key={last}>{m[2]}</strong>);
    else if (m[3] !== undefined) parts.push(<em key={last}>{m[3]}</em>);
    else if (m[4] !== undefined) parts.push(<code key={last} className="lv-inline-code">{m[4]}</code>);
    last = m.index + m[0].length;
  }
  if (last < str.length) parts.push(str.slice(last));
  return parts.length > 0 ? parts : str;
};

const renderMarkdown = (text) => {
  if (!text) return null;
  const lines = text.split('\n');
  const elements = [];
  let listItems = [];
  let listType = 'ul';
  let keyIdx = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    const items = listItems.map((item, j) => <li key={j}>{renderInline(item)}</li>);
    elements.push(
      listType === 'ol'
        ? <ol key={'list-' + keyIdx++}>{items}</ol>
        : <ul key={'list-' + keyIdx++}>{items}</ul>
    );
    listItems = [];
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('```')) {
      flushList();
      const lang = line.slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) { codeLines.push(lines[i]); i++; }
      elements.push(
        <div key={'code-' + keyIdx++} className="lv-code-block">
          {lang && <span className="lv-code-lang">{lang}</span>}
          <pre><code>{codeLines.join('\n')}</code></pre>
        </div>
      );
    } else if (line.startsWith('### ')) {
      flushList();
      elements.push(<h3 key={keyIdx++} className="lv-md-h3">{renderInline(line.slice(4))}</h3>);
    } else if (line.startsWith('## ')) {
      flushList();
      elements.push(<h2 key={keyIdx++} className="lv-md-h2">{renderInline(line.slice(3))}</h2>);
    } else if (line.startsWith('# ')) {
      flushList();
      elements.push(<h2 key={keyIdx++} className="lv-md-h2">{renderInline(line.slice(2))}</h2>);
    } else if (/^[*-] /.test(line)) {
      if (listType !== 'ul' && listItems.length > 0) flushList();
      listType = 'ul';
      listItems.push(line.slice(2));
    } else if (/^\d+\. /.test(line)) {
      if (listType !== 'ol' && listItems.length > 0) flushList();
      listType = 'ol';
      listItems.push(line.replace(/^\d+\. /, ''));
    } else if (/^---+$/.test(line.trim())) {
      flushList();
      elements.push(<hr key={keyIdx++} className="lv-md-hr" />);
    } else if (line.trim() === '') {
      flushList();
    } else {
      flushList();
      elements.push(<p key={keyIdx++}>{renderInline(line)}</p>);
    }
    i++;
  }
  flushList();
  return elements;
};

const LessonView = () => {
  const { courseId, lessonId } = useParams();
  const { user } = useContext(AuthContext);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [lesson, setLesson] = useState(null);
  const [course, setCourse] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [completedLessons, setCompletedLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(null); // { id, title, count }
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => { fetchData(); }, [lessonId, courseId]);

  // Clear auto-advance when lesson changes
  useEffect(() => { setAutoAdvance(null); }, [lessonId]);

  // Countdown tick
  useEffect(() => {
    if (!autoAdvance || autoAdvance.count <= 0) return;
    const t = setTimeout(() => setAutoAdvance(prev => prev ? { ...prev, count: prev.count - 1 } : null), 1000);
    return () => clearTimeout(t);
  }, [autoAdvance]);

  // Navigate when countdown reaches 0
  useEffect(() => {
    if (autoAdvance && autoAdvance.count === 0) {
      navigate('/courses/' + courseId + '/lessons/' + autoAdvance.id);
    }
  }, [autoAdvance]);

  // Keyboard navigation: Alt+← previous, Alt+→ next
  useEffect(() => {
    const handleKey = (e) => {
      if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;
      const lessons = (course && course.lessons) ? course.lessons : [];
      const idx = lessons.findIndex(l => String(l.id || l._id) === lessonId);
      if (e.altKey && e.key === 'ArrowRight' && idx < lessons.length - 1) {
        const next = lessons[idx + 1];
        navigate('/courses/' + courseId + '/lessons/' + (next.id || next._id));
      }
      if (e.altKey && e.key === 'ArrowLeft' && idx > 0) {
        const prev = lessons[idx - 1];
        navigate('/courses/' + courseId + '/lessons/' + (prev.id || prev._id));
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [course, lessonId, courseId, navigate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [lessonRes, courseRes] = await Promise.all([
        api.get('/lessons/' + lessonId),
        api.get('/courses/' + courseId)
      ]);
      setLesson(lessonRes.data);
      setCourse(courseRes.data);

      if (user && user.role === 'student') {
        const enrollRes = await api.get('/enrollments/check/' + courseId);
        if (enrollRes.data.enrollment) {
          setEnrollment(enrollRes.data.enrollment);
          setCompletedLessons(enrollRes.data.enrollment.completedLessons || []);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const markComplete = async () => {
    setCompleting(true);
    try {
      const res = await api.post('/lessons/' + lessonId + '/complete');
      const updatedCompleted = [...completedLessons, lessonId];
      setCompletedLessons(updatedCompleted);
      setEnrollment(prev => prev ? { ...prev, progress: res.data.progress } : prev);
      showToast('Сабақ аяқталды! Прогресс: ' + res.data.progress + '%', 'success');

      // Trigger auto-advance if there's a next lesson
      const lessonsList = (course && course.lessons) ? course.lessons : [];
      const idx = lessonsList.findIndex(l => String(l.id || l._id) === lessonId);
      const next = idx < lessonsList.length - 1 ? lessonsList[idx + 1] : null;
      if (next) {
        setAutoAdvance({ id: String(next.id || next._id), title: next.title, count: 5 });
      }
    } catch (err) {
      showToast(err.response?.data?.error || 'Аяқтау белгісін қою сәтсіз болды', 'error');
    } finally {
      setCompleting(false);
    }
  };

  if (loading) return (
    <div className="loading">
      <div className="loading-spinner"></div>
      Жүктелуде...
    </div>
  );
  if (!lesson) return (
    <div className="container mt-3">
      <div className="alert alert-error">Сабақ табылмады</div>
    </div>
  );

  const lessons = (course && course.lessons) ? course.lessons : [];
  const currentIndex = lessons.findIndex(l => String(l.id || l._id) === lessonId);
  const prevLesson = currentIndex > 0 ? lessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < lessons.length - 1 ? lessons[currentIndex + 1] : null;
  const isCompleted = completedLessons.some(id => String(id) === lessonId);

  return (
    <div className={'lesson-view-page' + (sidebarOpen ? '' : ' lv-sidebar-hidden')}>
      <aside className="lv-sidebar">
        <div className="lv-sidebar-header">
          <Link to={'/courses/' + courseId} className="lv-back-btn">← Курсқа оралу</Link>
          <h3 className="lv-course-title">{course && course.title}</h3>
          {enrollment && (
            <div className="lv-progress">
              <div className="lv-progress-bar">
                <div className="lv-progress-fill" style={{ width: (enrollment.progress || 0) + '%' }}></div>
              </div>
              <span>{enrollment.progress || 0}%</span>
            </div>
          )}
        </div>

        <div className="lv-lessons-list">
          {lessons.map((l, i) => {
            const lid = String(l.id || l._id);
            const isDone = completedLessons.some(id => String(id) === lid);
            const isActive = lid === lessonId;
            return (
              <Link
                key={lid}
                to={'/courses/' + courseId + '/lessons/' + lid}
                className={'lv-lesson-item' + (isActive ? ' lv-lesson-active' : '') + (isDone ? ' lv-lesson-done' : '')}
              >
                <span className="lv-lesson-check">{isDone ? '✓' : i + 1}</span>
                <span className="lv-lesson-name">{l.title}</span>
                {l.duration > 0 && <span className="lv-lesson-dur">{l.duration}m</span>}
              </Link>
            );
          })}

          {course && course.tests && course.tests.length > 0 && (
            <>
              <div className="lv-section-label">Тесттер</div>
              {course.tests.map(test => (
                <Link
                  key={test.id || test._id}
                  to={'/tests/' + (test.id || test._id)}
                  className="lv-lesson-item lv-test-item"
                >
                  <span className="lv-lesson-check">📝</span>
                  <span className="lv-lesson-name">{test.title}</span>
                </Link>
              ))}
            </>
          )}
        </div>
      </aside>

      <main className="lv-main">
        <div className="lv-header">
          <button className="lv-sidebar-toggle" onClick={() => setSidebarOpen(o => !o)} title={sidebarOpen ? 'Бүйірді жасыру' : 'Бүйірді көрсету'}>
            {sidebarOpen ? '◀' : '▶'}
          </button>
          <div className="lv-breadcrumb">
            <Link to="/courses">Курстар</Link>
            {' / '}
            <Link to={'/courses/' + courseId}>{course && course.title}</Link>
            {' / '}
            <span>{lesson.title}</span>
          </div>
          {user && user.role === 'student' && (
            isCompleted ? (
              <span className="lv-completed-badge">✓ Аяқталды</span>
            ) : (
              <button className="btn btn-primary btn-sm" onClick={markComplete} disabled={completing}>
                {completing ? 'Сақталуда...' : 'Аяқталды деп белгілеу'}
              </button>
            )
          )}
        </div>


        <div className="lv-content">
          <h1>{lesson.title}</h1>

          {lesson.video_url && (() => {
            const embed = getVideoEmbed(lesson.video_url);
            if (embed.type === 'youtube') return (
              <div className="lv-video-container">
                <iframe
                  src={'https://www.youtube.com/embed/' + embed.id + '?rel=0&modestbranding=1'}
                  title="Lesson video"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="lv-video"
                />
              </div>
            );
            if (embed.type === 'vimeo') return (
              <div className="lv-video-container">
                <iframe
                  src={'https://player.vimeo.com/video/' + embed.id + '?byline=0&portrait=0'}
                  title="Lesson video"
                  frameBorder="0"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  className="lv-video"
                />
              </div>
            );
            return (
              <div className="lv-video-container">
                <video controls className="lv-video" src={lesson.video_url}>
                  Браузеріңіз бейнені қолдамайды.
                </video>
              </div>
            );
          })()}

          {lesson.content && (
            <div className="lv-text-content lv-md-body">{renderMarkdown(lesson.content)}</div>
          )}

          {!lesson.video_url && !lesson.content && (
            <div className="empty-state">
              <span className="empty-state-icon">📖</span>
              <p>Бұл сабаққа мазмұн әлі жоқ.</p>
            </div>
          )}
        </div>

        {autoAdvance && autoAdvance.count > 0 && (
          <div className="lv-auto-advance">
            <div className="lv-aa-left">
              <span className="lv-aa-icon">✓</span>
              <div>
                <p className="lv-aa-label">Келесі</p>
                <p className="lv-aa-title">{autoAdvance.title}</p>
              </div>
            </div>
            <div className="lv-aa-right">
              <div className="lv-aa-countdown">{autoAdvance.count}</div>
              <Link
                to={'/courses/' + courseId + '/lessons/' + autoAdvance.id}
                className="btn btn-primary btn-sm"
              >
                Жалғастыру →
              </Link>
              <button className="btn btn-secondary btn-sm" onClick={() => setAutoAdvance(null)}>
                Қалу
              </button>
            </div>
          </div>
        )}

        <div className="lv-navigation">
          {prevLesson ? (
            <Link
              to={'/courses/' + courseId + '/lessons/' + (prevLesson.id || prevLesson._id)}
              className="btn btn-secondary"
              title="Alt + ←"
            >
              ← {prevLesson.title}
            </Link>
          ) : <div />}
          <span className="lv-key-hint">Alt + ← → шарлау үшін</span>

          {nextLesson ? (
            <Link
              to={'/courses/' + courseId + '/lessons/' + (nextLesson.id || nextLesson._id)}
              className="btn btn-primary"
              title="Alt + →"
            >
              {nextLesson.title} →
            </Link>
          ) : (
            <Link to={'/courses/' + courseId} className="btn btn-primary">
              Курсқа оралу →
            </Link>
          )}
        </div>
      </main>
    </div>
  );
};

export default LessonView;
