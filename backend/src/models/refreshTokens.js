const pool = require('../db/pool');

async function saveRefreshToken(id, userId, expiresAt) {
  await pool.query(
    'INSERT INTO refresh_tokens (id, user_id, expires_at) VALUES ($1, $2, $3)',
    [id, userId, expiresAt]
  );
}

async function consumeRefreshToken(id, userId) {
  const { rowCount } = await pool.query(
    'DELETE FROM refresh_tokens WHERE id = $1 AND user_id = $2 AND expires_at > now()',
    [id, userId]
  );
  return rowCount > 0;
}

module.exports = { saveRefreshToken, consumeRefreshToken };
