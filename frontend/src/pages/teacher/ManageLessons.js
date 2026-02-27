import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import './ManageLessons.css';

const defaultLesson = { title: '', content: '', video_url: '', duration: '', order_number: '' };
const defaultTest = {
  title: '', description: '', passing_score: 70,
  questions: [{
    question_text: '', question_type: 'multiple_choice', points: 1,
    answers: [
      { answer_text: '', is_correct: false },
      { answer_text: '', is_correct: false },
      { answer_text: '', is_correct: true },
      { answer_text: '', is_correct: false }
    ]
  }]
};

const ManageLessons = () => {
  const { courseId } = useParams();
  const { showToast } = useToast();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('lessons');

  const [showLessonForm, setShowLessonForm] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [lessonForm, setLessonForm] = useState(defaultLesson);
  const [savingLesson, setSavingLesson] = useState(false);

  const [showTestForm, setShowTestForm] = useState(false);
  const [editingTest, setEditingTest] = useState(null);
  const [testForm, setTestForm] = useState(defaultTest);
  const [savingTest, setSavingTest] = useState(false);

  useEffect(() => { fetchData(); }, [courseId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/courses/' + courseId);
      setCourse(res.data);
      setLessons(res.data.lessons || []);
      setTests(res.data.tests || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ── Lesson handlers ──
  const openAddLesson = () => {
    setEditingLesson(null);
    setLessonForm({ ...defaultLesson, order_number: lessons.length + 1 });
    setShowLessonForm(true);
  };

  const openEditLesson = (lesson) => {
    setEditingLesson(lesson);
    setLessonForm({
      title: lesson.title || '',
      content: lesson.content || '',
      video_url: lesson.video_url || '',
      duration: lesson.duration !== undefined ? lesson.duration : '',
      order_number: lesson.order_number || ''
    });
    setShowLessonForm(true);
  };

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    setSavingLesson(true);
    try {
      const data = {
        ...lessonForm,
        duration: parseInt(lessonForm.duration) || 0,
        order_number: parseInt(lessonForm.order_number) || lessons.length + 1
      };
      if (editingLesson) {
        await api.put('/lessons/' + (editingLesson.id || editingLesson._id), data);
        showToast('Сабақ жаңартылды!');
      } else {
        await api.post('/lessons', { ...data, course_id: courseId });
        showToast('Сабақ қосылды!');
      }
      setShowLessonForm(false);
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.error || 'Сабақты сақтау сәтсіз болды', 'error');
    } finally {
      setSavingLesson(false);
    }
  };

  const handleDeleteLesson = async (lessonId) => {
    if (!window.confirm('Бұл сабақты жоясыз ба? Бұл әрекетті қайтару мүмкін емес.')) return;
    try {
      await api.delete('/lessons/' + lessonId);
      showToast('Сабақ жойылды');
      fetchData();
    } catch {
      showToast('Жою сәтсіз болды', 'error');
    }
  };

  const handleMoveLesson = async (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= lessons.length) return;
    const curr = lessons[idx];
    const adj = lessons[targetIdx];
    try {
      await Promise.all([
        api.put('/lessons/' + (curr.id || curr._id), { ...curr, order_number: adj.order_number || targetIdx + 1 }),
        api.put('/lessons/' + (adj.id || adj._id), { ...adj, order_number: curr.order_number || idx + 1 })
      ]);
      fetchData();
    } catch {
      showToast('Ретін өзгерту сәтсіз болды', 'error');
    }
  };

  // ── Test handlers ──
  const addQuestion = () => {
    setTestForm(prev => ({
      ...prev,
      questions: [...prev.questions, {
        question_text: '', question_type: 'multiple_choice', points: 1,
        answers: [
          { answer_text: '', is_correct: false },
          { answer_text: '', is_correct: false },
          { answer_text: '', is_correct: true },
          { answer_text: '', is_correct: false }
        ]
      }]
    }));
  };

  const removeQuestion = (qi) => {
    setTestForm(prev => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== qi)
    }));
  };

  const updateQuestion = (qi, field, value) => {
    setTestForm(prev => ({
      ...prev,
      questions: prev.questions.map((q, i) => i === qi ? { ...q, [field]: value } : q)
    }));
  };

  const updateAnswer = (qi, ai, field, value) => {
    setTestForm(prev => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== qi) return q;
        const newAnswers = q.answers.map((a, j) => {
          if (field === 'is_correct') {
            return { ...a, is_correct: j === ai };
          }
          return j === ai ? { ...a, [field]: value } : a;
        });
        return { ...q, answers: newAnswers };
      })
    }));
  };

  const openEditTest = (test) => {
    setEditingTest(test);
    setTestForm({
      title: test.title || '',
      description: test.description || '',
      passing_score: test.passing_score || 70,
      questions: (test.questions || []).map(q => ({
        question_text: q.question_text || '',
        question_type: q.question_type || 'multiple_choice',
        points: q.points || 1,
        answers: (q.answers || []).map(a => ({
          answer_text: a.answer_text || '',
          is_correct: a.is_correct || false
        }))
      }))
    });
    setShowTestForm(true);
  };

  const closeTestForm = () => {
    setShowTestForm(false);
    setEditingTest(null);
    setTestForm(defaultTest);
  };

  const handleSaveTest = async (e) => {
    e.preventDefault();
    setSavingTest(true);
    try {
      if (editingTest) {
        await api.put('/tests/' + (editingTest.id || editingTest._id), { ...testForm, course_id: courseId });
        showToast('Тест жаңартылды!');
      } else {
        await api.post('/tests', { ...testForm, course_id: courseId });
        showToast('Тест жасалды!');
      }
      closeTestForm();
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.error || 'Тестті сақтау сәтсіз болды', 'error');
    } finally {
      setSavingTest(false);
    }
  };

  const handleDeleteTest = async (testId) => {
    if (!window.confirm('Бұл тестті жоясыз ба? Бұл әрекетті қайтару мүмкін емес.')) return;
    try {
      await api.delete('/tests/' + testId);
      showToast('Тест жойылды');
      fetchData();
    } catch {
      showToast('Тестті жою сәтсіз болды', 'error');
    }
  };

  if (loading) return (
    <div className="loading">
      <div className="loading-spinner"></div>
      Loading...
    </div>
  );
  if (!course) return (
    <div className="container mt-3">
      <div className="alert alert-error">Course not found</div>
    </div>
  );

  return (
    <div className="manage-lessons-page">
      <div className="ml-header">
        <div className="container">
          <div className="ml-header-inner">
            <div>
              <Link to="/teacher" className="ml-back">← Панельге оралу</Link>
              <h1>{course.title}</h1>
              <p>Сабақтар мен тесттерді басқарыңыз</p>
            </div>
            <Link to={'/courses/' + courseId} target="_blank" className="btn btn-secondary btn-sm">
              Курсты қарау ↗
            </Link>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="ml-tabs">
          <button
            className={'ml-tab' + (activeSection === 'lessons' ? ' ml-tab-active' : '')}
            onClick={() => setActiveSection('lessons')}
          >
            📖 Сабақтар ({lessons.length})
          </button>
          <button
            className={'ml-tab' + (activeSection === 'tests' ? ' ml-tab-active' : '')}
            onClick={() => setActiveSection('tests')}
          >
            📝 Тесттер ({tests.length})
          </button>
        </div>

        {/* ── LESSONS ── */}
        {activeSection === 'lessons' && (
          <div className="ml-section">
            <div className="section-header">
              <h2>Сабақтар</h2>
              <button className="btn btn-primary" onClick={openAddLesson}>+ Сабақ қосу</button>
            </div>

            {lessons.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state-icon">📖</span>
                <h3>Сабақтар жоқ</h3>
                <p>Бастау үшін бірінші сабақты қосыңыз</p>
                <button className="btn btn-primary" onClick={openAddLesson}>Бірінші сабақты қосу</button>
              </div>
            ) : (
              <div className="ml-lessons-list">
                {lessons.map((lesson, i) => (
                  <div key={lesson.id || lesson._id} className="ml-lesson-row">
                    <div className="ml-order-btns">
                      <button
                        className="ml-order-btn"
                        onClick={() => handleMoveLesson(i, -1)}
                        disabled={i === 0}
                        title="Жоғары жылжыту"
                      >↑</button>
                      <button
                        className="ml-order-btn"
                        onClick={() => handleMoveLesson(i, 1)}
                        disabled={i === lessons.length - 1}
                        title="Төмен жылжыту"
                      >↓</button>
                    </div>
                    <div className="ml-lesson-num">{lesson.order_number || i + 1}</div>
                    <div className="ml-lesson-info">
                      <h4>{lesson.title}</h4>
                      <div className="ml-lesson-meta">
                        {lesson.duration > 0 && <span>⏱ {lesson.duration} мин</span>}
                        {lesson.video_url && <span className="badge badge-info">Видео</span>}
                        {lesson.content && <span className="badge badge-gray">Мәтін</span>}
                      </div>
                    </div>
                    <div className="ml-lesson-actions">
                      <button className="btn btn-secondary btn-sm" onClick={() => openEditLesson(lesson)}>
                        Өңдеу
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteLesson(lesson.id || lesson._id)}
                      >
                        Жою
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {showLessonForm && (
              <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowLessonForm(false)}>
                <div className="modal" style={{ maxWidth: 560 }}>
                  <div className="modal-header">
                    <h2>{editingLesson ? 'Сабақты өңдеу' : 'Жаңа сабақ қосу'}</h2>
                    <button onClick={() => setShowLessonForm(false)} className="close-btn">✕</button>
                  </div>
                  <form onSubmit={handleSaveLesson}>
                    <div className="form-group">
                      <label>Сабақ атауы *</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={lessonForm.title}
                        onChange={e => setLessonForm(p => ({ ...p, title: e.target.value }))}
                        placeholder="мыс.: Айнымалыларға кіріспе"
                      />
                    </div>
                    <div className="form-group">
                      <label>Мазмұн (Мәтін)</label>
                      <textarea
                        className="form-control"
                        rows="5"
                        value={lessonForm.content}
                        onChange={e => setLessonForm(p => ({ ...p, content: e.target.value }))}
                        placeholder="Сабақ мәтіні..."
                      />
                    </div>
                    <div className="form-group">
                      <label>Бейне URL (міндетті емес)</label>
                      <input
                        type="url"
                        className="form-control"
                        value={lessonForm.video_url}
                        onChange={e => setLessonForm(p => ({ ...p, video_url: e.target.value }))}
                        placeholder="YouTube, Vimeo немесе тікелей бейне URL"
                      />
                      {lessonForm.video_url && (() => {
                        const ytMatch = lessonForm.video_url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
                        if (ytMatch) return (
                          <div className="ml-video-preview">
                            <iframe
                              src={'https://www.youtube.com/embed/' + ytMatch[1] + '?rel=0'}
                              title="Video preview"
                              frameBorder="0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media"
                              allowFullScreen
                              className="ml-video-iframe"
                            />
                          </div>
                        );
                        return (
                          <p className="ml-video-hint">✓ Бейне URL анықталды</p>
                        );
                      })()}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                      <div className="form-group">
                        <label>Ұзақтығы (минут)</label>
                        <input
                          type="number"
                          className="form-control"
                          min="0"
                          value={lessonForm.duration}
                          onChange={e => setLessonForm(p => ({ ...p, duration: e.target.value }))}
                          placeholder="30"
                        />
                      </div>
                      <div className="form-group">
                        <label>Рет нөмірі</label>
                        <input
                          type="number"
                          className="form-control"
                          min="1"
                          value={lessonForm.order_number}
                          onChange={e => setLessonForm(p => ({ ...p, order_number: e.target.value }))}
                          placeholder="1"
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                      <button type="button" onClick={() => setShowLessonForm(false)} className="btn btn-secondary">
                        Болдырмау
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={savingLesson}>
                        {savingLesson ? 'Сақталуда...' : editingLesson ? 'Сабақты жаңарту' : 'Сабақ қосу'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── QUIZZES ── */}
        {activeSection === 'tests' && (
          <div className="ml-section">
            <div className="section-header">
              <h2>Тесттер</h2>
              <button
                className="btn btn-primary"
                onClick={() => { setEditingTest(null); setTestForm(defaultTest); setShowTestForm(true); }}
              >
                + Тест қосу
              </button>
            </div>

            {tests.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state-icon">📝</span>
                <h3>Тесттер жоқ</h3>
                <p>Студент білімін тексеру үшін тест қосыңыз</p>
                <button className="btn btn-primary" onClick={() => setShowTestForm(true)}>
                  Бірінші тестті қосу
                </button>
              </div>
            ) : (
              <div className="ml-tests-list">
                {tests.map(test => (
                  <div key={test.id || test._id} className="ml-test-row">
                    <div className="ml-test-icon">📝</div>
                    <div className="ml-test-info">
                      <h4>{test.title}</h4>
                      <div className="ml-test-meta">
                        <span>{(test.questions && test.questions.length) || 0} сұрақ</span>
                        <span>Өту: {test.passing_score}%</span>
                        {test.description && <span className="text-muted">{test.description}</span>}
                      </div>
                    </div>
                    <div className="ml-lesson-actions">
                      <button className="btn btn-secondary btn-sm" onClick={() => openEditTest(test)}>
                        Өңдеу
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDeleteTest(test.id || test._id)}>
                        Жою
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {showTestForm && (
              <div className="modal-overlay" onClick={e => e.target === e.currentTarget && closeTestForm()}>
                <div className="modal modal-wide">
                  <div className="modal-header">
                    <h2>{editingTest ? 'Тестті өңдеу' : 'Жаңа тест жасау'}</h2>
                    <button onClick={closeTestForm} className="close-btn">✕</button>
                  </div>
                  <form onSubmit={handleSaveTest}>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
                      <div className="form-group">
                        <label>Тест атауы *</label>
                        <input
                          type="text"
                          className="form-control"
                          required
                          value={testForm.title}
                          onChange={e => setTestForm(p => ({ ...p, title: e.target.value }))}
                          placeholder="мыс.: 1-тарау тесті"
                        />
                      </div>
                      <div className="form-group">
                        <label>Өту балы (%)</label>
                        <input
                          type="number"
                          className="form-control"
                          min="0"
                          max="100"
                          value={testForm.passing_score}
                          onChange={e => setTestForm(p => ({ ...p, passing_score: parseInt(e.target.value) || 70 }))}
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Сипаттама</label>
                      <input
                        type="text"
                        className="form-control"
                        value={testForm.description}
                        onChange={e => setTestForm(p => ({ ...p, description: e.target.value }))}
                        placeholder="Тесттің қысқаша сипаттамасы"
                      />
                    </div>

                    <div className="questions-section">
                      <div className="section-header">
                        <h3>Сұрақтар ({testForm.questions.length})</h3>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={addQuestion}>
                          + Сұрақ қосу
                        </button>
                      </div>

                      {testForm.questions.map((q, qi) => (
                        <div key={qi} className="question-editor">
                          <div className="qe-header">
                            <span className="qe-num">Q{qi + 1}</span>
                            <div style={{ flex: 1 }}>
                              <input
                                type="text"
                                className="form-control"
                                required
                                value={q.question_text}
                                onChange={e => updateQuestion(qi, 'question_text', e.target.value)}
                                placeholder="Сұрақ мәтінін енгізіңіз..."
                              />
                            </div>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <select
                                className="form-control"
                                style={{ width: 'auto', minWidth: 140 }}
                                value={q.question_type}
                                onChange={e => updateQuestion(qi, 'question_type', e.target.value)}
                              >
                                <option value="multiple_choice">Бір дұрыс жауап</option>
                                <option value="true_false">Дұрыс / Бұрыс</option>
                              </select>
                              <input
                                type="number"
                                className="form-control"
                                style={{ width: 70 }}
                                min="1"
                                value={q.points}
                                onChange={e => updateQuestion(qi, 'points', parseInt(e.target.value) || 1)}
                                title="Points"
                              />
                              {testForm.questions.length > 1 && (
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => removeQuestion(qi)}
                                >
                                  ✕
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="qe-answers">
                            {q.answers.map((ans, ai) => (
                              <div key={ai} className="qe-answer-row">
                                <input
                                  type="radio"
                                  name={'correct-' + qi}
                                  checked={ans.is_correct}
                                  onChange={() => updateAnswer(qi, ai, 'is_correct', true)}
                                  title="Correct answer"
                                />
                                <input
                                  type="text"
                                  className="form-control"
                                  value={ans.answer_text}
                                  onChange={e => updateAnswer(qi, ai, 'answer_text', e.target.value)}
                                  placeholder={'Жауап ' + (ai + 1)}
                                  required
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 16 }}>
                      <button type="button" onClick={closeTestForm} className="btn btn-secondary">
                        Болдырмау
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={savingTest}>
                        {savingTest ? 'Сақталуда...' : editingTest ? 'Тестті жаңарту' : 'Тест жасау'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageLessons;
