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

describe('GET /movies/:type/:id', () => {
  it('renvoie la fiche puis la met en cache', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({
        id: 603,
        title: 'Matrix',
        genres: [{ name: 'Action' }],
        runtime: 136,
        credits: {
          crew: [{ job: 'Director', name: 'Lana Wachowski' }],
          cast: [{ name: 'Keanu Reeves', character: 'Neo', profile_path: null }],
        },
      })
    );

    const first = await request(app).get('/movies/movie/603');
    const second = await request(app).get('/movies/movie/603');

    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({
      tmdbId: 603,
      type: 'movie',
      title: 'Matrix',
      runtime: 136,
      genres: ['Action'],
      directors: ['Lana Wachowski'],
      cast: [{ name: 'Keanu Reeves', character: 'Neo', profilePath: null }],
    });
    expect(second.body).toEqual(first.body);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('renvoie 404 si TMDB ne connaît pas l\'œuvre', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 404 }));

    const res = await request(app).get('/movies/tv/999999');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('MEDIA_NOT_FOUND');
  });

  it('ne partage pas le cache avec une recherche portant le même texte', async () => {
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json({ id: 603, title: 'Matrix' }))
      .mockResolvedValueOnce(Response.json(tmdbBody));

    await request(app).get('/movies/movie/603');
    const search = await request(app).get('/movies/search?q=movie:603');

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(Array.isArray(search.body)).toBe(true);
  });

  it.each(['/movies/book/1', '/movies/movie/abc', '/movies/movie/0'])('renvoie 400 pour %s', async (url) => {
    const res = await request(app).get(url);

    expect(res.status).toBe(400);
  });
});
