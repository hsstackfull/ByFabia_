import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.warn('AVISO: MONGODB_URI não definida no ambiente.');
}

type MongoCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalWithMongo = globalThis as typeof globalThis & { mongoose?: MongoCache };
let cached = globalWithMongo.mongoose;

if (!cached) {
  cached = { conn: null, promise: null };
  globalWithMongo.mongoose = cached;
}

export async function connectDB() {
  if (!MONGODB_URI) return null;
  if (cached!.conn) return cached!.conn;

  if (!cached!.promise) {
    cached!.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10,
    }).catch((error) => {
      // A rejected promise must not poison the warm serverless instance forever.
      cached!.promise = null;
      cached!.conn = null;
      throw error;
    });
  }

  cached!.conn = await cached!.promise;
  return cached!.conn;
}
