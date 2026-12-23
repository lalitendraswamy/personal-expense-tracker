import "server-only";
import { MongoClient, type Db } from "mongodb";

// Kept on globalThis so development hot reloads reuse one connection pool.
const globalForMongo = globalThis as typeof globalThis & {
  paisaDatabase?: Promise<Db>;
};

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Missing required environment variable: MONGODB_URI");

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const database = client.db(process.env.MONGODB_DB || "personal_expense_tracker");
    await Promise.all([
      database.collection("users").createIndex({ email: 1 }, { unique: true }),
      database.collection("transactions").createIndex({ userId: 1, date: -1 }),
    ]);
    return database;
  } catch (error) {
    await client.close().catch(() => {});
    throw error;
  }
}

export function getDatabase() {
  if (!globalForMongo.paisaDatabase) {
    globalForMongo.paisaDatabase = connect().catch(error => {
      // Allow the next request to retry after a failed connection.
      globalForMongo.paisaDatabase = undefined;
      throw error;
    });
  }
  return globalForMongo.paisaDatabase;
}
