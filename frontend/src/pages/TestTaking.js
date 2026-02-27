import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axios';
import './TestTaking.css';

const ScoreRing = ({ percentage, passed }) => {
  const size = 120, sw = 10, r = (size - sw) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(percentage, 100) / 100) * circ;
  const color = passed ? '#10b981' : '#f59e0b';
  return (
    <svg width={size} height={size}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={sw} />
      <circle
        cx={size/2} cy={size/2} r={r}
        fill="none" stroke={color} strokeWidth={sw}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${size/2} ${size/2})`}
        style={{ transition: 'stroke-dashoffset 1s ease' }}
      />
      <text x="50%" y="44%" textAnchor="middle" dy="0.35em" fill="#0f172a" fontSize="22" fontWeight="800">{Math.round(percentage)}%</text>
      <text x="50%" y="65%" textAnchor="middle" fill="#94a3b8" fontSize="11">Балл</text>
    </svg>
  );
};

const TestTaking = () => {
  const { testId } = useParams();
  const { user } = useContext(AuthContext);

  const [test, setTest] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);

  useEffect(() => {
    api.get('/tests/' + testId)
      .then(r => setTest(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [testId]);

  // Keyboard shortcuts: 1-4 select answer, ←/→ navigate questions
  useEffect(() => {
    if (submitted || !test) return;
    const handleKey = (e) => {
      if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;
      const q = test.questions && test.questions[currentQ];
      const total = (test.questions && test.questions.length) || 0;
      if (e.key >= '1' && e.key <= '4') {
        if (!q) return;
        const idx = parseInt(e.key) - 1;
        const opts = q.answers || [];
        if (idx < opts.length) {
          const aid = String(opts[idx]._id || opts[idx].id);
          const qid = String(q._id || q.id);
          setAnswers(prev => ({ ...prev, [qid]: aid }));
        }
      } else if (e.key === 'ArrowRight' && currentQ < total - 1) {
        setCurrentQ(i => i + 1);
      } else if (e.key === 'ArrowLeft' && currentQ > 0) {
        setCurrentQ(i => i - 1);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [submitted, test, currentQ]);

  const handleAnswer = (questionId, answerId) => {
    setAnswers(prev => ({ ...prev, [questionId]: answerId }));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await api.post('/tests/' + testId + '/submit', { answers });
      setResult(res.data);
      setSubmitted(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="loading">
      <div className="loading-spinner"></div>
      Жүктелуде...
    </div>
  );
  if (!test) return (
    <div className="container mt-3">
      <div className="alert alert-error">Тест табылмады</div>
    </div>
  );

  const total = (test.questions && test.questions.length) || 0;
  const answered = Object.keys(answers).length;

  if (submitted && result) {
    return (
      <div className="test-result-page">
        <div className="container">
          <div className={'test-result-card ' + (result.passed ? 'result-pass' : 'result-fail')}>
            <div className="result-icon">{result.passed ? '🎉' : '📚'}</div>
            <h1>{result.passed ? 'Құттықтаймыз!' : 'Оқуды жалғастырыңыз!'}</h1>
            <p className="result-subtitle">{test.title}</p>

            <div className="result-score">
              <ScoreRing percentage={result.percentage} passed={result.passed} />
            </div>

            <div className="result-details">
              <div className="result-detail-item">
                <span>Алынған балл</span>
                <strong>{result.score} / {result.max_score}</strong>
              </div>
              <div className="result-detail-item">
                <span>Өту балы</span>
                <strong>{test.passing_score}%</strong>
              </div>
              <div className="result-detail-item">
                <span>Күй</span>
                <strong className={result.passed ? 'text-success' : 'text-danger'}>
                  {result.passed ? '✓ Өтті' : '✗ Өтпеді'}
                </strong>
              </div>
            </div>

            <div className="result-actions">
              {!result.passed && (
                <button
                  className="btn btn-primary"
                  onClick={() => { setSubmitted(false); setAnswers({}); setCurrentQ(0); setResult(null); }}
                >
                  Қайта тапсыру
                </button>
              )}
              {result.course_id && (
                <Link to={'/courses/' + result.course_id} className="btn btn-secondary">Курсқа оралу</Link>
              )}
              <Link to="/student" className="btn btn-secondary">Панель</Link>
            </div>
          </div>

          {result.feedback && result.feedback.length > 0 && (
            <div className="result-feedback">
              <h2 className="feedback-title">Жауаптарды талдау</h2>
              {result.feedback.map((item, i) => (
                <div key={i} className={'feedback-item ' + (item.is_correct ? 'feedback-correct' : 'feedback-wrong')}>
                  <div className="feedback-q-header">
                    <span className={'feedback-badge ' + (item.is_correct ? 'fb-pass' : 'fb-fail')}>
                      {item.is_correct ? '✓' : '✗'}
                    </span>
                    <p className="feedback-q-text">Q{i + 1}. {item.question_text}</p>
                    <span className="feedback-pts">{item.is_correct ? item.points : 0}/{item.points} pts</span>
                  </div>
                  <div className="feedback-answers">
                    <p className={'feedback-answer ' + (item.is_correct ? 'fa-correct' : 'fa-wrong')}>
                      Сіздің жауабыңыз: <strong>{item.your_answer || 'Жауап берілмеді'}</strong>
                    </p>
                    {!item.is_correct && item.correct_answer && (
                      <p className="feedback-answer fa-correct">
                        Дұрыс жауап: <strong>{item.correct_answer}</strong>
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const question = test.questions && test.questions[currentQ];

  return (
    <div className="test-taking-page">
      <div className="container">
        <div className="test-header">
          <div>
            <h1>{test.title}</h1>
            {test.description && <p className="text-muted">{test.description}</p>}
          </div>
          <div className="test-progress-info">
            <span>{answered} / {total} жауап берілді</span>
            <span className="text-muted">Өту: {test.passing_score}%</span>
          </div>
        </div>

        <div className="test-progress-bar-outer">
          <div
            className="test-progress-bar-fill"
            style={{ width: (total > 0 ? answered / total * 100 : 0) + '%' }}
          ></div>
        </div>

        <div className="test-body">
          <div className="test-questions-sidebar">
            {test.questions && test.questions.map((q, i) => {
              const qid = String(q._id || q.id || i);
              return (
                <button
                  key={qid}
                  className={
                    'tq-nav-btn' +
                    (currentQ === i ? ' tq-nav-active' : '') +
                    (answers[qid] ? ' tq-nav-answered' : '')
                  }
                  onClick={() => setCurrentQ(i)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          <div className="test-question-panel">
            {question && (
              <>
                <div className="question-header">
                  <span className="question-num">{currentQ + 1} / {total} сұрақ</span>
                  <span className="question-points">
                    {question.points} балл
                  </span>
                </div>
                <h2 className="question-text">{question.question_text}</h2>

                <div className="answer-options">
                  {question.answers && question.answers.map((ans, ansIdx) => {
                    const aid = String(ans._id || ans.id);
                    const qid = String(question._id || question.id);
                    const selected = answers[qid] === aid;
                    return (
                      <button
                        key={aid}
                        className={'answer-option' + (selected ? ' answer-selected' : '')}
                        onClick={() => handleAnswer(qid, aid)}
                      >
                        <span className="answer-radio">{selected ? '●' : '○'}</span>
                        <span className="answer-key-hint">{ansIdx + 1}</span>
                        {ans.answer_text}
                      </button>
                    );
                  })}
                </div>
                <p className="tt-key-hint">Таңдау үшін <kbd>1</kbd>–<kbd>4</kbd> · Шарлау үшін <kbd>←</kbd><kbd>→</kbd></p>

                <div className="question-nav">
                  <button
                    className="btn btn-secondary"
                    onClick={() => setCurrentQ(q => Math.max(0, q - 1))}
                    disabled={currentQ === 0}
                  >
                    ← Алдыңғы
                  </button>

                  {currentQ < total - 1 ? (
                    <button className="btn btn-primary" onClick={() => setCurrentQ(q => q + 1)}>
                      Келесі →
                    </button>
                  ) : (
                    <button
                      className="btn-success"
                      onClick={handleSubmit}
                      disabled={submitting || answered < total}
                    >
                      {submitting
                        ? 'Жіберілуде...'
                        : answered < total
                          ? 'Барлығына жауап беріңіз (' + (total - answered) + ' қалды)'
                          : 'Тестті тапсыру'
                      }
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestTaking;
