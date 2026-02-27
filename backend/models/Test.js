const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  answer_text: { type: String, required: true },
  is_correct: { type: Boolean, default: false }
}, { _id: true });

const questionSchema = new mongoose.Schema({
  question_text: { type: String, required: true },
  question_type: {
    type: String,
    enum: ['multiple_choice', 'true_false', 'short_answer'],
    default: 'multiple_choice'
  },
  points: { type: Number, default: 1 },
  order_number: { type: Number, default: 1 },
  answers: [answerSchema]
}, { _id: true });

const testSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', default: null },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  passing_score: { type: Number, default: 70 },
  questions: [questionSchema]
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

module.exports = mongoose.model('Test', testSchema);
