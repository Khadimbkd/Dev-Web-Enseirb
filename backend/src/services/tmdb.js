const { LRUCache } = require('lru-cache');
const { httpError } = require('../utils/httpError');

const SEARCH_URL = 'https://api.themoviedb.org/3/search/multi';

const cache = new LRUCache({ max: 500, ttl: 10 * 60 * 1000 });

function toResult(item) {
  return {
    tmdbId: item.id,
    type: item.media_type,
    title: item.title || item.name,
    overview: item.overview || '',
    posterPath: item.poster_path || null,
    releaseDate: item.release_date || item.first_air_date || null,
  };
}

function unavailable() {
  return httpError(500, 'TMDB_UNAVAILABLE', 'API externe indisponible');
}

async function fetchResults(query) {
  if (!process.env.TMDB_API_KEY) throw unavailable();
  const url = new URL(SEARCH_URL);
  url.search = new URLSearchParams({ api_key: process.env.TMDB_API_KEY, query, language: 'fr-FR' });

  let body;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`TMDB ${res.status}`);
    body = await res.json();
  } catch (err) {
    console.error('Appel TMDB échoué :', err.message);
    throw unavailable();
  }

  return body.results
    .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
    .map(toResult);
}

async function searchMedia(query) {
  const key = query.toLowerCase();
  const cached = cache.get(key);
  if (cached) {
    console.log(`Cache HIT "${key}"`);
    return cached;
  }
  console.log(`Cache MISS "${key}"`);
  const results = await fetchResults(query);
  cache.set(key, results);
  return results;
}

function clearCache() {
  cache.clear();
}

module.exports = { searchMedia, clearCache };
