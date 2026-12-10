import mongoose from "mongoose";

declare global {
  var _mongooseCache:
    | {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
        lastError?: string;
      }
    | undefined;
}

const cached = global._mongooseCache ?? { conn: null, promise: null };
global._mongooseCache = cached;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}

export async function connectDB(): Promise<typeof mongoose | null> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    cached.lastError = "MONGODB_URI is not configured.";
    return null;
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      })
      .then((m) => {
        cached.lastError = undefined;
        return m;
      })
      .catch((err) => {
        cached.promise = null;
        cached.lastError = err instanceof Error ? err.message : "Database connection failed";
        throw err;
      });
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (err) {
    cached.promise = null;
    cached.conn = null;
    cached.lastError = err instanceof Error ? err.message : "Database connection failed";
    console.error("[Orbitly DB] Connection error:", cached.lastError);
    return null;
  }
}

export function getDatabaseStatus() {
  const stateMap: Record<number, string> = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return {
    configured: isDatabaseConfigured(),
    state: stateMap[mongoose.connection.readyState] ?? "unknown",
    lastError: cached.lastError ?? null,
  };
}
