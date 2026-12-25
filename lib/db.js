// Shared MongoDB connection (server-only). Reused across requests and hot reloads.
// Returns null when MONGO_URL is not configured so callers can degrade gracefully.
import { MongoClient } from 'mongodb';

const g = globalThis;

export function isDbConfigured() {
  return !!process.env.MONGO_URL;
}

export async function getDb() {
  if (!process.env.MONGO_URL) return null;
  if (!g.__sgeMongo) {
    g.__sgeMongo = new MongoClient(process.env.MONGO_URL, { serverSelectionTimeoutMS: 8000 })
      .connect()
      .catch((err) => { g.__sgeMongo = null; throw err; });
  }
  const client = await g.__sgeMongo;
  return client.db(process.env.DB_NAME || 'catalog');
}
