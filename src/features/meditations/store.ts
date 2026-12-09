/**
 * Meditation sessions in SQLite (meditation_sessions), synced with the account later.
 * Every write sets `dirty` and `updated_at`; deletions are soft.
 */
import { desc, eq, isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { db } from '@/core/db/client';
import { meditationSessions } from '@/core/db/schema';

export { MIN_RECORDED_SECONDS, recordSession } from '@/core/meditation-sessions';

export type MeditationSession = typeof meditationSessions.$inferSelect;

export async function deleteSession(id: string) {
  const at = new Date().toISOString();
  await db.update(meditationSessions).set({ deletedAt: at, updatedAt: at, dirty: true }).where(eq(meditationSessions.id, id));
}

/** All sessions, most recent first. */
export function useSessions(): { sessions: MeditationSession[]; loaded: boolean } {
  const { data, updatedAt } = useLiveQuery(
    db.select().from(meditationSessions).where(isNull(meditationSessions.deletedAt)).orderBy(desc(meditationSessions.startedAt)),
  );
  return { sessions: data, loaded: updatedAt !== undefined };
}
