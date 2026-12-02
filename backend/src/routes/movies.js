const express = require('express');
const { z } = require('zod');
const { searchMedia, getMediaDetails } = require('../services/tmdb');
const { validationError } = require('../utils/validationError');

const router = express.Router();

const searchSchema = z.object({
  q: z.string().trim().min(1).max(200),
});

const detailsSchema = z.object({
  type: z.enum(['movie', 'tv']),
  id: z
    .string()
    .regex(/^\d+$/, 'Identifiant invalide')
    .transform(Number)
    .pipe(z.number().int().positive().max(2147483647)),
});

router.get('/search', async (req, res, next) => {
  const result = searchSchema.safeParse(req.query);
  if (!result.success) return next(validationError(result.error));
  res.json(await searchMedia(result.data.q));
});

router.get('/:type/:id', async (req, res, next) => {
  const result = detailsSchema.safeParse(req.params);
  if (!result.success) return next(validationError(result.error));
  res.json(await getMediaDetails(result.data.type, result.data.id));
});

module.exports = router;
