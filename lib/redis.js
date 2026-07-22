import Redis from 'ioredis';

let client = null;

function getRedis() {
  if (client) return client;

  const url = process.env.REDIS_URL;
  if (!url) {
    throw new Error(
      'Falta la variable de entorno REDIS_URL. Conecta la base de datos Redis desde Vercel → Storage.'
    );
  }

  client = new Redis(url, { maxRetriesPerRequest: 3 });
  return client;
}

export const LEADERBOARD_KEY = 'certicamara:participants';

export async function getAllParticipants() {
  const entries = await getRedis().hgetall(LEADERBOARD_KEY);
  return Object.values(entries).map((raw) => JSON.parse(raw));
}

export async function getParticipant(id) {
  const raw = await getRedis().hget(LEADERBOARD_KEY, id);
  return raw ? JSON.parse(raw) : null;
}

export async function saveParticipant(player) {
  await getRedis().hset(LEADERBOARD_KEY, player.id, JSON.stringify(player));
}
