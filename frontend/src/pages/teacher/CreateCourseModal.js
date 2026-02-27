import React, { useState } from 'react';

const CreateCourseModal = ({ onClose, onCreate }) => {
  const [formData, setFormData] = useState({
    title: '', description: '', category: '', thumbnail_url: '', level: 'beginner', tags: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!formData.title.trim()) { setError('Атау міндетті'); return; }
    setLoading(true);
    try {
      const tags = formData.tags ? formData.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
      await onCreate({ ...formData, tags });
    } catch (err) {
      setError('Курсты жасау сәтсіз болды');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2>Жаңа курс жасау</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Курс атауы *</label>
            <input type="text" name="title" className="form-control" required
              placeholder="мыс.: Python бағдарламалауға кіріспе"
              value={formData.title} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label>Сипаттама</label>
            <textarea name="description" className="form-control" rows="3"
              placeholder="Студенттер бұл курстан не үйренеді?"
              value={formData.description} onChange={handleChange} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label>Санат</label>
              <input type="text" name="category" className="form-control"
                placeholder="мыс.: Бағдарламалау, Дизайн"
                value={formData.category} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Деңгей</label>
              <select name="level" className="form-control" value={formData.level} onChange={handleChange}>
                <option value="beginner">Бастауыш</option>
                <option value="intermediate">Орта</option>
                <option value="advanced">Жоғары</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Мұқаба сурет URL</label>
            <input type="url" name="thumbnail_url" className="form-control"
              placeholder="https://example.com/image.jpg"
              value={formData.thumbnail_url} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label>Тегтер (үтірмен бөлу)</label>
            <input type="text" name="tags" className="form-control"
              placeholder="javascript, web, programming"
              value={formData.tags} onChange={handleChange} />
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">Болдырмау</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Жасалуда...' : 'Курс жасау'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateCourseModal;
