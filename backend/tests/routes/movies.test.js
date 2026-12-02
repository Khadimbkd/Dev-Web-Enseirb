import { createRequire } from 'node:module';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

process.env.DATABASE_URL = 'postgres://test:test@localhost:5432/test';
process.env.TMDB_API_KEY = 'test-key';

const require = createRequire(import.meta.url);
const request = require('supertest');
const app = require('../../src/app');
const { clearCache } = require('../../src/services/tmdb');

const tmdbBody = {
  results: [
    { id: 603, media_type: 'movie', title: 'Matrix', release_date: '1999-03-30' },
    { id: 1, media_type: 'person', name: 'Personne' },
  ],
};

beforeEach(() => {
  clearCache();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GET /movies/search', () => {
  it('filtre les résultats puis les met en cache', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(tmdbBody));

    const first = await request(app).get('/movies/search?q=Matrix');
    const second = await request(app).get('/movies/search?q=matrix');

    expect(first.status).toBe(200);
    expect(first.body).toEqual([
      { tmdbId: 603, type: 'movie', title: 'Matrix', overview: '', posterPath: null, releaseDate: '1999-03-30' },
    ]);
    expect(second.body).toEqual(first.body);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('renvoie 400 sans mot-clé', async () => {
    const res = await request(app).get('/movies/search');

    expect(res.status).toBe(400);
  });

  it('renvoie 500 si TMDB échoue', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 503 }));

    const res = await request(app).get('/movies/search?q=dune');

    expect(res.status).toBe(500);
  });
});
