import { redis, LEADERBOARD_KEY } from '../../../lib/redis';

export const dynamic = 'force-dynamic';

export async function GET() {
  const entries = await redis.hgetall(LEADERBOARD_KEY);
  const participants = entries ? Object.values(entries) : [];
  return Response.json({ participants });
}
