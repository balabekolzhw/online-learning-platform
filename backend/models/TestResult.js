const mongoose = require('mongoose');

const studentAnswerSchema = new mongoose.Schema({
  question: { type: mongoose.Schema.Types.ObjectId },
  answer: { type: mongoose.Schema.Types.ObjectId, default: null },
  answer_text: { type: String, default: '' },
  is_correct: { type: Boolean, default: false }
});

const testResultSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  test: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true },
  score: { type: Number, default: 0 },
  max_score: { type: Number, default: 0 },
  passed: { type: Boolean, default: false },
  percentage: { type: Number, default: 0 },
  answers: [studentAnswerSchema]
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (doc, ret) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

module.exports = mongoose.model('TestResult', testResultSchema);
