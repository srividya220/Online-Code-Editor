import mongoose from "mongoose";
import { env } from "./env";

export async function connectDatabase(uriOverride?: string): Promise<typeof mongoose> {
  const uri = uriOverride || env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not configured.");
  }

  mongoose.set("strictQuery", true);

  const connection = await mongoose.connect(uri, {
    dbName: env.DB_NAME,
    autoIndex: env.NODE_ENV !== "production"
  });

  if (env.NODE_ENV !== "test") {
    console.log(
      `[db] Connected to MongoDB database "${connection.connection.name}"`
    );
  }

  return connection;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

export function getDatabaseHealth(): { connected: boolean; readyState: number; name: string } {
  const state = mongoose.connection.readyState;
  return {
    connected: state === 1,
    readyState: state,
    name: mongoose.connection.name || env.DB_NAME
  };
}
