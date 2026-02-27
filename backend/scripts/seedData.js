require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Test = require('../models/Test');
const Enrollment = require('../models/Enrollment');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/online_learning';

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  await User.deleteMany({});
  await Course.deleteMany({});
  await Lesson.deleteMany({});
  await Test.deleteMany({});
  await Enrollment.deleteMany({});

  const adminPwd = await bcrypt.hash('admin123', 10);
  const teacherPwd = await bcrypt.hash('teacher123', 10);
  const studentPwd = await bcrypt.hash('student123', 10);

  const admin = await User.create({
    email: 'admin@learning.com',
    password: adminPwd,
    full_name: 'Admin User',
    role: 'admin',
    bio: 'Platform administrator'
  });

  const teacher = await User.create({
    email: 'teacher@learning.com',
    password: teacherPwd,
    full_name: 'John Teacher',
    role: 'teacher',
    bio: 'Experienced software developer and educator with 10+ years of experience.'
  });

  const teacher2 = await User.create({
    email: 'teacher2@learning.com',
    password: teacherPwd,
    full_name: 'Jane Educator',
    role: 'teacher',
    bio: 'Data science expert and passionate educator.'
  });

  const student = await User.create({
    email: 'student@learning.com',
    password: studentPwd,
    full_name: 'Alice Student',
    role: 'student',
    bio: 'Eager learner passionate about technology.'
  });

  console.log('Users created');

  const course1 = await Course.create({
    title: 'JavaScript Fundamentals',
    description: 'Learn JavaScript from scratch. This course covers all fundamental concepts including variables, functions, arrays, objects, and modern ES6+ features.',
    teacher: teacher._id,
    category: 'Programming',
    level: 'beginner',
    tags: ['javascript', 'web', 'programming'],
    averageRating: 4.5
  });

  const course2 = await Course.create({
    title: 'React.js Complete Guide',
    description: 'Master React.js with hooks, context API, and best practices. Build real-world applications from scratch.',
    teacher: teacher._id,
    category: 'Programming',
    level: 'intermediate',
    tags: ['react', 'javascript', 'frontend'],
    averageRating: 4.8
  });

  const course3 = await Course.create({
    title: 'Python for Data Science',
    description: 'Comprehensive Python course for data science. Learn pandas, numpy, matplotlib, and machine learning basics.',
    teacher: teacher2._id,
    category: 'Data Science',
    level: 'intermediate',
    tags: ['python', 'data science', 'machine learning'],
    averageRating: 4.6
  });

  const course4 = await Course.create({
    title: 'UI/UX Design Principles',
    description: 'Learn fundamental UI/UX design principles, user research, wireframing, and prototyping.',
    teacher: teacher2._id,
    category: 'Design',
    level: 'beginner',
    tags: ['design', 'ux', 'ui'],
    averageRating: 4.3
  });

  console.log('Courses created');

  const lessons1 = await Lesson.create([
    { course: course1._id, title: 'Introduction to JavaScript', content: 'JavaScript is a versatile programming language used for web development.', order_number: 1, duration: 20 },
    { course: course1._id, title: 'Variables and Data Types', content: 'Learn about var, let, const and primitive data types.', order_number: 2, duration: 30 },
    { course: course1._id, title: 'Functions and Scope', content: 'Functions are the building blocks of JavaScript programs.', order_number: 3, duration: 45 },
    { course: course1._id, title: 'Arrays and Objects', content: 'Working with complex data structures in JavaScript.', order_number: 4, duration: 40 },
    { course: course1._id, title: 'ES6+ Modern Features', content: 'Arrow functions, destructuring, spread operator and more.', order_number: 5, duration: 50 }
  ]);

  await Lesson.create([
    { course: course2._id, title: 'What is React?', content: 'React is a JavaScript library for building user interfaces.', order_number: 1, duration: 25 },
    { course: course2._id, title: 'Components and JSX', content: 'React components are the building blocks of React applications.', order_number: 2, duration: 35 },
    { course: course2._id, title: 'State and Props', content: 'Managing component state and passing data with props.', order_number: 3, duration: 45 },
    { course: course2._id, title: 'React Hooks', content: 'useState, useEffect, useContext and custom hooks.', order_number: 4, duration: 60 }
  ]);

  await Lesson.create([
    { course: course3._id, title: 'Python Basics', content: 'Introduction to Python programming language.', order_number: 1, duration: 30 },
    { course: course3._id, title: 'NumPy Fundamentals', content: 'Working with arrays and numerical computing in NumPy.', order_number: 2, duration: 40 },
    { course: course3._id, title: 'Pandas for Data Analysis', content: 'DataFrames and Series for data manipulation.', order_number: 3, duration: 55 }
  ]);

  console.log('Lessons created');

  await Test.create({
    course: course1._id,
    title: 'JavaScript Basics Quiz',
    description: 'Test your knowledge of JavaScript fundamentals',
    passing_score: 70,
    questions: [
      {
        question_text: 'Which keyword is used to declare a constant in JavaScript?',
        question_type: 'multiple_choice',
        points: 2,
        order_number: 1,
        answers: [
          { answer_text: 'var', is_correct: false },
          { answer_text: 'let', is_correct: false },
          { answer_text: 'const', is_correct: true },
          { answer_text: 'fixed', is_correct: false }
        ]
      },
      {
        question_text: 'What does === mean in JavaScript?',
        question_type: 'multiple_choice',
        points: 2,
        order_number: 2,
        answers: [
          { answer_text: 'Assignment', is_correct: false },
          { answer_text: 'Loose equality', is_correct: false },
          { answer_text: 'Strict equality', is_correct: true },
          { answer_text: 'Not equal', is_correct: false }
        ]
      },
      {
        question_text: 'JavaScript is a statically typed language.',
        question_type: 'true_false',
        points: 1,
        order_number: 3,
        answers: [
          { answer_text: 'True', is_correct: false },
          { answer_text: 'False', is_correct: true }
        ]
      }
    ]
  });

  await Enrollment.create([
    { student: student._id, course: course1._id, progress: 60, completedLessons: [lessons1[0]._id, lessons1[1]._id, lessons1[2]._id] },
    { student: student._id, course: course3._id, progress: 33 }
  ]);

  console.log('Enrollments created');
  console.log('\n✅ Database seeded successfully!');
  console.log('\n📋 Demo credentials:');
  console.log('  Admin:    admin@learning.com / admin123');
  console.log('  Teacher:  teacher@learning.com / teacher123');
  console.log('  Student:  student@learning.com / student123');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
