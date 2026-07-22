import { redis, LEADERBOARD_KEY } from '../../../../lib/redis';
import { MAX_ATTEMPTS } from '../../../../lib/constants';

export async function POST(request) {
  const body = await request.json();
  const name = (body.name || '').trim();
  const company = (body.company || '').trim();
  const role = (body.role || '').trim();

  if (!name) {
    return Response.json({ error: 'El nombre es obligatorio.' }, { status: 400 });
  }

  const key = name.toLowerCase();
  const existing = await redis.hget(LEADERBOARD_KEY, key);

  if (existing && existing.attempts >= MAX_ATTEMPTS) {
    return Response.json(
      { error: `Ya completaste tus ${MAX_ATTEMPTS} intentos. Tu mejor resultado sigue en el tablero.` },
      { status: 409 }
    );
  }

  const player = existing
    ? {
        ...existing,
        company: company || existing.company || 'Participante',
        role: role || existing.role || 'Invitado',
        attempts: existing.attempts + 1,
        lastScore: 0,
      }
    : {
        id: key,
        name,
        company: company || 'Participante',
        role: role || 'Invitado',
        score: 0,
        attempts: 1,
        lastScore: 0,
      };

  await redis.hset(LEADERBOARD_KEY, { [key]: player });

  return Response.json({ player });
}
