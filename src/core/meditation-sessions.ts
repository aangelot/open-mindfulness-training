/**
 * Records meditation sessions (meditation_sessions), shared by Méditations and the book's
 * inline player. Synced with the account later: every write sets `dirty` and `updated_at`.
 */
import { randomUUID } from 'expo-crypto';

import { db } from '@/core/db/client';
import { meditationSessions, type MeditationKind } from '@/core/db/schema';

/** Sessions stopped before this are not recorded. */
export const MIN_RECORDED_SECONDS = 60;

export async function recordSession(session: {
  kind: MeditationKind;
  contentRef: string | null;
  startedAt: string;
  durationSeconds: number;
}) {
  await db.insert(meditationSessions).values({ id: randomUUID(), ...session });
}
