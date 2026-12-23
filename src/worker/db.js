// Data layer. Rule: anything that touches a user's data goes through db.forUser(userId),
// and every query inside it is filtered by that user id. Route code never writes raw SQL.

export function createDb(d1) {
  return {
    // ---- system-level operations (used only by the login/session code) ----
    async upsertUserFromGoogle({ sub, email, name, picture }, now) {
      const row = await d1
        .prepare(
          `INSERT INTO users (id, google_sub, email, name, picture, created_at, last_login_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(google_sub) DO UPDATE SET
             email = excluded.email, name = excluded.name,
             picture = excluded.picture, last_login_at = excluded.last_login_at
           RETURNING id`,
        )
        .bind(crypto.randomUUID(), sub, email, name, picture, now, now)
        .first();
      return row.id;
    },

    async createSession({ userId, tokenHash, device, now, expiresAt }) {
      const id = crypto.randomUUID();
      await d1
        .prepare(
          `INSERT INTO sessions (id, user_id, token_hash, device, created_at, last_seen_at, expires_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(id, userId, tokenHash, device, now, now, expiresAt)
        .run();
      await d1
        .prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at <= ?')
        .bind(userId, now)
        .run();
      return id;
    },

    async findSessionByTokenHash(tokenHash) {
      return (
        (await d1
          .prepare(
            `SELECT s.id AS session_id, s.user_id, s.last_seen_at, s.expires_at,
                    u.email, u.name, u.picture
             FROM sessions s JOIN users u ON u.id = s.user_id
             WHERE s.token_hash = ?`,
          )
          .bind(tokenHash)
          .first()) ?? null
      );
    },

    async touchSession(sessionId, now) {
      await d1.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?').bind(now, sessionId).run();
    },

    async deleteSessionById(sessionId) {
      await d1.prepare('DELETE FROM sessions WHERE id = ?').bind(sessionId).run();
    },

    // ---- everything below is scoped to ONE user ----
    forUser(userId) {
      if (typeof userId !== 'string' || userId === '') {
        throw new Error('forUser requires a user id');
      }
      return {
        async getSettings() {
          return (
            (await d1
              .prepare('SELECT theme, language, accent FROM user_settings WHERE user_id = ?')
              .bind(userId)
              .first()) ?? null
          );
        },

        async saveSettings({ theme, language, accent }, now) {
          await d1
            .prepare(
              `INSERT INTO user_settings (user_id, theme, language, accent, updated_at)
               VALUES (?, ?, ?, ?, ?)
               ON CONFLICT(user_id) DO UPDATE SET
                 theme = excluded.theme, language = excluded.language,
                 accent = excluded.accent, updated_at = excluded.updated_at`,
            )
            .bind(userId, theme, language, accent, now)
            .run();
        },

        async listSessions(now) {
          const { results } = await d1
            .prepare(
              `SELECT id, device, created_at, last_seen_at
               FROM sessions WHERE user_id = ? AND expires_at > ?
               ORDER BY last_seen_at DESC`,
            )
            .bind(userId, now)
            .all();
          return results;
        },

        /** Deletes the session only if it belongs to this user. Returns true if something was deleted. */
        async revokeSession(sessionId) {
          const res = await d1
            .prepare('DELETE FROM sessions WHERE id = ? AND user_id = ?')
            .bind(sessionId, userId)
            .run();
          return res.meta.changes > 0;
        },
      };
    },
  };
}
