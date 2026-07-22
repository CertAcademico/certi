import { redis, LEADERBOARD_KEY } from '../../../../lib/redis';

export async function POST(request) {
  const body = await request.json();
  const id = body.id;
  const score = Number(body.score) || 0;

  if (!id) {
    return Response.json({ error: 'id requerido' }, { status: 400 });
  }

  const existing = await redis.hget(LEADERBOARD_KEY, id);
  if (!existing) {
    return Response.json({ error: 'Jugador no encontrado' }, { status: 404 });
  }

  const bestScore = Math.max(existing.score ?? 0, score);
  const updated = { ...existing, score: bestScore, lastScore: score };

  await redis.hset(LEADERBOARD_KEY, { [id]: updated });

  return Response.json({ player: updated });
}
