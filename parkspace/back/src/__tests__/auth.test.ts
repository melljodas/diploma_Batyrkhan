import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { app } from '../index';
import authRouter from '../routes/auth';

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app.use('/api/auth', authRouter);
});

afterEach(async () => {
  for (const col of Object.values(mongoose.connection.collections)) {
    await col.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('POST /api/auth/register', () => {
  it('creates user and returns accessToken', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@ex.com', password: 'pass123' });
    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.email).toBe('test@ex.com');
    expect(res.body.user.isOwner).toBe(false);
  });

  it('returns 409 on duplicate email', async () => {
    const payload = { name: 'A', email: 'dup@ex.com', password: 'pass123' };
    await request(app).post('/api/auth/register').send(payload);
    const res = await request(app).post('/api/auth/register').send(payload);
    expect(res.status).toBe(409);
  });

  it('registers as owner when isOwner: true', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Owner', email: 'owner@ex.com', password: 'pass123', isOwner: true });
    expect(res.status).toBe(201);
    expect(res.body.user.isOwner).toBe(true);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'U', email: 'login@ex.com', password: 'secret' });
  });

  it('returns accessToken with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@ex.com', password: 'secret' });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });

  it('returns 401 with wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@ex.com', password: 'wrong' });
    expect(res.status).toBe(401);
  });
});
