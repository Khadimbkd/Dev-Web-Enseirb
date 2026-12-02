const { randomUUID } = require('node:crypto');
const jwt = require('jsonwebtoken');
const { saveRefreshToken, consumeRefreshToken } = require('../models/refreshTokens');
const { httpError } = require('../utils/httpError');

const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

async function issueTokens(userId) {
  const id = randomUUID();
  const accessToken = jwt.sign({ sub: userId }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: ACCESS_TTL_SECONDS,
  });
  const refreshToken = jwt.sign({ sub: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TTL_SECONDS,
    jwtid: id,
  });
  await saveRefreshToken(id, userId, new Date(Date.now() + REFRESH_TTL_SECONDS * 1000));
  return { accessToken, refreshToken };
}

function invalidRefreshToken() {
  return httpError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token invalide ou expiré');
}

async function rotateTokens(refreshToken) {
  let payload;
  try {
    payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw invalidRefreshToken();
  }
  if (!(await consumeRefreshToken(payload.jti, payload.sub))) throw invalidRefreshToken();
  return issueTokens(payload.sub);
}

module.exports = { issueTokens, rotateTokens };
