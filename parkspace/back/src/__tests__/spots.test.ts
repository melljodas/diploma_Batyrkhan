import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { app } from '../index';
import spotsRouter from '../routes/spots';

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app.use('/api/spots', spotsRouter);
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

async function registerOwner(): Promise<string> {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Owner', email: 'owner@test.com', password: 'pass123', isOwner: true });
  return res.body.accessToken as string;
}

describe('GET /api/spots', () => {
  it('returns empty array when no spots', async () => {
    const res = await request(app).get('/api/spots');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('POST /api/spots', () => {
  it('creates a spot when authenticated as owner', async () => {
    const token = await registerOwner();
    const res = await request(app)
      .post('/api/spots')
      .set('Authorization', `Bearer ${token}`)
      .send({ address: 'Test St 1, Astana', lat: 51.1, lng: 71.4, pricePerHour: 250 });
    expect(res.status).toBe(201);
    expect(res.body.address).toBe('Test St 1, Astana');
  });

  it('returns 403 when not an owner', async () => {
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'User', email: 'user@test.com', password: 'pass123', isOwner: false });
    const token = regRes.body.accessToken as string;
    const res = await request(app)
      .post('/api/spots')
      .set('Authorization', `Bearer ${token}`)
      .send({ address: 'X', lat: 0, lng: 0, pricePerHour: 100 });
    expect(res.status).toBe(403);
  });
});
