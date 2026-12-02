const { LRUCache } = require('lru-cache');
const { httpError } = require('../utils/httpError');
const logger = require('../utils/logger');

const API_URL = 'https://api.themoviedb.org/3';

const cache = new LRUCache({ max: 500, ttl: 10 * 60 * 1000 });

function unavailable() {
  return httpError(500, 'TMDB_UNAVAILABLE', 'API externe indisponible');
}

function notFound() {
  return httpError(404, 'MEDIA_NOT_FOUND', 'Œuvre introuvable');
}

async function tmdbGet(path, params = {}) {
  if (!process.env.TMDB_API_KEY) throw unavailable();
  const url = new URL(API_URL + path);
  url.search = new URLSearchParams({ api_key: process.env.TMDB_API_KEY, language: 'fr-FR', ...params });

  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  } catch (err) {
    logger.error({ err: err.message }, 'Appel TMDB échoué');
    throw unavailable();
  }
  if (res.status === 404) throw notFound();
  if (!res.ok) {
    logger.error({ status: res.status }, 'Appel TMDB échoué');
    throw unavailable();
  }
  try {
    return await res.json();
  } catch (err) {
    logger.error({ err: err.message }, 'Réponse TMDB illisible');
    throw unavailable();
  }
}

async function cached(key, load) {
  const hit = cache.get(key);
  if (hit) {
    logger.info({ cache: 'HIT', key }, 'Cache HIT');
    return hit;
  }
  logger.info({ cache: 'MISS', key }, 'Cache MISS');
  const value = await load();
  cache.set(key, value);
  return value;
}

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

function toDetails(item, type) {
  return {
    tmdbId: item.id,
    type,
    title: item.title || item.name,
    originalTitle: item.original_title || item.original_name || null,
    tagline: item.tagline || null,
    overview: item.overview || '',
    posterPath: item.poster_path || null,
    backdropPath: item.backdrop_path || null,
    releaseDate: item.release_date || item.first_air_date || null,
    runtime: item.runtime ?? item.episode_run_time?.[0] ?? null,
    seasons: item.number_of_seasons ?? null,
    genres: (item.genres || []).map((g) => g.name),
    voteAverage: item.vote_average ?? null,
    directors: (item.credits?.crew || [])
      .filter((p) => p.job === 'Director')
      .map((p) => p.name)
      .concat((item.created_by || []).map((p) => p.name))
      .slice(0, 3),
    cast: (item.credits?.cast || []).slice(0, 8).map((p) => ({
      name: p.name,
      character: p.character || null,
      profilePath: p.profile_path || null,
    })),
  };
}

function searchMedia(query) {
  // Préfixes distincts : une recherche « movie:603 » ne doit jamais lire une fiche en cache (et inversement).
  return cached(`search:${query.toLowerCase()}`, async () => {
    const body = await tmdbGet('/search/multi', { query });
    return (body.results || [])
      .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
      .map(toResult);
  });
}

function getMediaDetails(type, tmdbId) {
  return cached(`details:${type}:${tmdbId}`, async () => {
    const body = await tmdbGet(`/${type}/${tmdbId}`, { append_to_response: 'credits' });
    return toDetails(body, type);
  });
}

function clearCache() {
  cache.clear();
}

module.exports = { searchMedia, getMediaDetails, clearCache };
