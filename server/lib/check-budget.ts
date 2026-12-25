import { Redis } from '@upstash/redis';

// Looking at every picture is what costs the server most, and the free plan does not charge for
// going over: it switches the whole site off for up to 30 days. This is the fuse. Past the month's
// allowance new works simply wait for a person in the admin panel, and the site stays on.

/** About 2 s of server time each: 4,000 leave more than a third of the free plan's 4 hours for everything else. */
const PER_MONTH = 4000;
/** What one person can have looked at in a day: a big first upload fits, an attack does not. */
const PER_PERSON_A_DAY = 150;
const FRAMES_IN_A_VIDEO = 6;

type Counter = Pick<Redis, 'incrby' | 'expire'>;
let shared: Counter | null | undefined;
function counter(): Counter | null {
  if (shared !== undefined) return shared;
  const url = process.env.STORAGE_KV_REST_API_URL;
  const token = process.env.STORAGE_KV_REST_API_TOKEN;
  try {
    shared = url && token ? new Redis({ url, token }) : null;
  } catch {
    shared = null;
  }
  return shared;
}
/** For tests. */
export function countWith(next: Counter | null | undefined) { shared = next; }

export const monthAllowance = () => {
  const set = Number(process.env.CHECKS_PER_MONTH);
  return Number.isFinite(set) && set > 0 ? set : PER_MONTH;
};

export const costOf = (media: Array<'image' | 'video'>) => media.reduce((sum, kind) => sum + (kind === 'video' ? FRAMES_IN_A_VIDEO : 1), 0);

/** Counts these looks and says whether they fit. If the counter fails, they do: it must never stop artists by itself. */
export async function mayCheck(userId: string, looks: number, now = new Date()): Promise<boolean> {
  const redis = counter();
  if (!redis || looks <= 0) return true;
  const day = now.toISOString().slice(0, 10);
  const mine = `revision:${userId}:${day}`;
  const all = `revision:${day.slice(0, 7)}`;
  try {
    const today = await redis.incrby(mine, looks);
    if (today === looks) await redis.expire(mine, 2 * 24 * 3600);
    // Someone over their day does not use up everybody else's month.
    if (today > PER_PERSON_A_DAY) return false;
    const month = await redis.incrby(all, looks);
    if (month === looks) await redis.expire(all, 40 * 24 * 3600);
    return month <= monthAllowance();
  } catch (error) {
    console.error('[CHECKS] Counter unavailable, checking anyway:', (error as Error)?.message);
    return true;
  }
}
