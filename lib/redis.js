import { Redis } from '@upstash/redis';

let client = null;

function getRedis() {
  if (client) return client;

  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (!url || !token) {
    throw new Error(
      'Faltan las variables de entorno de Redis (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN). Conecta una base de datos Redis desde Vercel → Storage.'
    );
  }

  client = new Redis({ url, token });
  return client;
}

export const redis = {
  hgetall: (...args) => getRedis().hgetall(...args),
  hget: (...args) => getRedis().hget(...args),
  hset: (...args) => getRedis().hset(...args),
};

export const LEADERBOARD_KEY = 'certicamara:participants';
