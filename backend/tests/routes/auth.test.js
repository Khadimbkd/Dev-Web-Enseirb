import { createRequire } from 'node:module';
import { describe, it, expect, vi, afterEach } from 'vitest';

process.env.DATABASE_URL = 'postgres://test:test@localhost:5432/test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';

const require = createRequire(import.meta.url);
const request = require('supertest');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../../src/db/pool');
const app = require('../../src/app');

const credentials = { email: 'bob@example.org', password: 'Passw0rd!' };
const refreshToken = jwt.sign({ sub: 1 }, process.env.JWT_REFRESH_SECRET, {
  expiresIn: '5m',
  jwtid: '00000000-0000-4000-8000-000000000000',
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('POST /auth/register', () => {
  it('renvoie 201 sans le hash', async () => {
    vi.spyOn(pool, 'query').mockResolvedValue({
      rows: [{ id: 2, email: credentials.email, created_at: '2026-01-01' }],
    });

    const res = await request(app).post('/auth/register').send(credentials);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 2, email: credentials.email, createdAt: '2026-01-01' });
  });

  it('renvoie 409 si l\'email est pris', async () => {
    vi.spyOn(pool, 'query').mockRejectedValue(Object.assign(new Error('duplicate'), { code: '23505' }));

    const res = await request(app).post('/auth/register').send(credentials);

    expect(res.status).toBe(409);
  });

  it('renvoie 400 si l\'entrée est invalide', async () => {
    const res = await request(app).post('/auth/register').send({ email: 'x', password: 'court' });

    expect(res.status).toBe(400);
  });
});

describe('POST /auth/login', () => {
  it('renvoie les deux tokens', async () => {
    const hash = await bcrypt.hash(credentials.password, 4);
    vi.spyOn(pool, 'query').mockResolvedValue({
      rows: [{ id: 1, email: credentials.email, password_hash: hash }],
    });

    const res = await request(app).post('/auth/login').send(credentials);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ accessToken: expect.any(String), refreshToken: expect.any(String) });
  });

  it('renvoie 401 si l\'utilisateur est inconnu', async () => {
    vi.spyOn(pool, 'query').mockResolvedValue({ rows: [] });

    const res = await request(app).post('/auth/login').send(credentials);

    expect(res.status).toBe(401);
  });
});

describe('POST /auth/refresh', () => {
  it('renvoie de nouveaux tokens', async () => {
    vi.spyOn(pool, 'query').mockResolvedValue({ rowCount: 1 });

    const res = await request(app).post('/auth/refresh').send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.refreshToken).not.toBe(refreshToken);
  });

  it('renvoie 401 si le token a déjà servi', async () => {
    vi.spyOn(pool, 'query').mockResolvedValue({ rowCount: 0 });

    const res = await request(app).post('/auth/refresh').send({ refreshToken });

    expect(res.status).toBe(401);
  });

  it('renvoie 401 si le token est invalide', async () => {
    const res = await request(app).post('/auth/refresh').send({ refreshToken: 'abc' });

    expect(res.status).toBe(401);
  });
});
