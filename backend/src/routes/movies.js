const express = require('express');
const { z } = require('zod');
const { searchMedia } = require('../services/tmdb');
const { validationError } = require('../utils/validationError');

const router = express.Router();

const searchSchema = z.object({
  q: z.string().trim().min(1).max(200),
});

router.get('/search', async (req, res, next) => {
  const result = searchSchema.safeParse(req.query);
  if (!result.success) return next(validationError(result.error));
  res.json(await searchMedia(result.data.q));
});

module.exports = router;
