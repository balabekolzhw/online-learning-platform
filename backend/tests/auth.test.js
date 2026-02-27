const request = require('supertest');
const express = require('express');
const router = require('../routes/auth'); // путь к вашему файлу
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

jest.mock('../models/User');
jest.mock('bcryptjs');
jest.mock('jsonwebtoken');

const app = express();
app.use(express.json());
app.use('/auth', router);

describe('Auth routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = 'testsecret';
  });

  // ---------- REGISTER TESTS ----------

  test('1. Register success', async () => {
    User.findOne.mockResolvedValue(null);
    bcrypt.hash.mockResolvedValue('hashed');
    User.create.mockResolvedValue({
      _id: '1',
      email: 'test@mail.com',
      role: 'student',
      toJSON: () => ({ id: '1', email: 'test@mail.com', role: 'student' })
    });
    jwt.sign.mockReturnValue('token');

    const res = await request(app).post('/auth/register').send({
      email: 'test@mail.com',
      password: '123456',
      full_name: 'Test User',
      role: 'student'
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBe('token');
  });

  test('2. Register fails if email invalid', async () => {
    const res = await request(app).post('/auth/register').send({
      email: 'bad',
      password: '123456',
      full_name: 'Test',
      role: 'student'
    });

    expect(res.status).toBe(400);
  });

  test('3. Register fails if password too short', async () => {
    const res = await request(app).post('/auth/register').send({
      email: 'test@mail.com',
      password: '123',
      full_name: 'Test',
      role: 'student'
    });

    expect(res.status).toBe(400);
  });

  test('4. Register fails if full_name empty', async () => {
    const res = await request(app).post('/auth/register').send({
      email: 'test@mail.com',
      password: '123456',
      full_name: '',
      role: 'student'
    });

    expect(res.status).toBe(400);
  });

  test('5. Register fails if role invalid', async () => {
    const res = await request(app).post('/auth/register').send({
      email: 'test@mail.com',
      password: '123456',
      full_name: 'Test',
      role: 'admin'
    });

    expect(res.status).toBe(400);
  });

  test('6. Register fails if user already exists', async () => {
    User.findOne.mockResolvedValue({ email: 'test@mail.com' });

    const res = await request(app).post('/auth/register').send({
      email: 'test@mail.com',
      password: '123456',
      full_name: 'Test',
      role: 'student'
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('User already exists');
  });

  test('7. Register returns 500 on DB error', async () => {
    User.findOne.mockRejectedValue(new Error('DB error'));

    const res = await request(app).post('/auth/register').send({
      email: 'test@mail.com',
      password: '123456',
      full_name: 'Test',
      role: 'student'
    });

    expect(res.status).toBe(500);
  });

  // ---------- LOGIN TESTS ----------

  test('8. Login success', async () => {
    const mockUser = {
      _id: '1',
      email: 'test@mail.com',
      password: 'hashed',
      role: 'student',
      toJSON: () => ({ id: '1', email: 'test@mail.com', role: 'student' })
    };

    User.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue(mockUser)
    });

    bcrypt.compare.mockResolvedValue(true);
    jwt.sign.mockReturnValue('token');

    const res = await request(app).post('/auth/login').send({
      email: 'test@mail.com',
      password: '123456'
    });

    expect(res.status).toBe(200);
    expect(res.body.token).toBe('token');
  });

  test('9. Login fails if email invalid', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'bad',
      password: '123456'
    });

    expect(res.status).toBe(400);
  });

  test('10. Login fails if password empty', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'test@mail.com',
      password: ''
    });

    expect(res.status).toBe(400);
  });

  test('11. Login fails if user not found', async () => {
    User.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue(null)
    });

    const res = await request(app).post('/auth/login').send({
      email: 'test@mail.com',
      password: '123456'
    });

    expect(res.status).toBe(401);
  });

  test('12. Login fails if password incorrect', async () => {
    const mockUser = { password: 'hashed' };

    User.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue(mockUser)
    });

    bcrypt.compare.mockResolvedValue(false);

    const res = await request(app).post('/auth/login').send({
      email: 'test@mail.com',
      password: 'wrong'
    });

    expect(res.status).toBe(401);
  });

  test('13. Login returns 500 on DB error', async () => {
    User.findOne.mockReturnValue({
      select: jest.fn().mockRejectedValue(new Error('DB error'))
    });

    const res = await request(app).post('/auth/login').send({
      email: 'test@mail.com',
      password: '123456'
    });

    expect(res.status).toBe(500);
  });

  // ---------- TOKEN TESTS ----------

  test('14. JWT called with correct payload on register', async () => {
    User.findOne.mockResolvedValue(null);
    bcrypt.hash.mockResolvedValue('hashed');
    User.create.mockResolvedValue({
      _id: '1',
      email: 'test@mail.com',
      role: 'teacher',
      toJSON: () => ({})
    });
    jwt.sign.mockReturnValue('token');

    await request(app).post('/auth/register').send({
      email: 'test@mail.com',
      password: '123456',
      full_name: 'Test',
      role: 'teacher'
    });

    expect(jwt.sign).toHaveBeenCalledWith(
      { id: '1', email: 'test@mail.com', role: 'teacher' },
      'testsecret',
      { expiresIn: '24h' }
    );
  });

  test('15. bcrypt.compare called on login', async () => {
    const mockUser = { password: 'hashed' };

    User.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue(mockUser)
    });

    bcrypt.compare.mockResolvedValue(true);
    jwt.sign.mockReturnValue('token');

    await request(app).post('/auth/login').send({
      email: 'test@mail.com',
      password: '123456'
    });

    expect(bcrypt.compare).toHaveBeenCalledWith('123456', 'hashed');
  });
});