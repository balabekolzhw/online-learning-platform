import React, { useState } from 'react';
import api from '../../api/axios';

const EditCourseModal = ({ course, onClose, onUpdate }) => {
  const [formData, setFormData] = useState({
    title: course.title || '',
    description: course.description || '',
    category: course.category || '',
    thumbnail_url: course.thumbnail_url || '',
    level: course.level || 'beginner',
    tags: Array.isArray(course.tags) ? course.tags.join(', ') : (course.tags || '')
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) { setError('Атау міндетті'); return; }
    setLoading(true);
    setError('');
    try {
      const tags = formData.tags
        ? formData.tags.split(',').map(t => t.trim()).filter(Boolean)
        : [];
      const res = await api.put('/courses/' + course.id, { ...formData, tags });
      onUpdate(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Курсты жаңарту сәтсіз болды');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 560 }}>
        <div className="modal-header">
          <h2>Курсты өңдеу</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Курс атауы *</label>
            <input
              type="text"
              name="title"
              className="form-control"
              required
              value={formData.title}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Сипаттама</label>
            <textarea
              name="description"
              className="form-control"
              rows="3"
              value={formData.description}
              onChange={handleChange}
              placeholder="Студенттер бұл курстан не үйренеді?"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label>Санат</label>
              <input
                type="text"
                name="category"
                className="form-control"
                value={formData.category}
                onChange={handleChange}
                placeholder="мыс.: Бағдарламалау"
              />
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
            <input
              type="url"
              name="thumbnail_url"
              className="form-control"
              value={formData.thumbnail_url}
              onChange={handleChange}
              placeholder="https://example.com/image.jpg"
            />
            {formData.thumbnail_url && (
              <img
                src={formData.thumbnail_url}
                alt="Preview"
                style={{ marginTop: 8, borderRadius: 8, maxHeight: 120, objectFit: 'cover', width: '100%' }}
                onError={e => { e.target.style.display = 'none'; }}
              />
            )}
          </div>

          <div className="form-group">
            <label>Тегтер (үтірмен бөлу)</label>
            <input
              type="text"
              name="tags"
              className="form-control"
              value={formData.tags}
              onChange={handleChange}
              placeholder="javascript, react, web"
            />
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">Болдырмау</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Сақталуда...' : 'Өзгерістерді сақтау'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditCourseModal;
