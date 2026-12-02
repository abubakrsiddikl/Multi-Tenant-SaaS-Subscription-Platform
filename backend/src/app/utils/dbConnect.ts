/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose from "mongoose";
import { envVars } from "../config/env";

const MONGODB_URI = envVars.DB_URL;

if (!MONGODB_URI) {
  throw new Error("Please define the DB_URL environment variable");
}

let cached = (global as any).mongoose;

if (!cached) {
  cached = (global as any).mongoose = { conn: null, promise: null };
}

export async function dbConnect() {
  if (cached.conn?.connection.readyState === 1) {
    return cached.conn;
  }

  if (mongoose.connection.readyState === 2 && cached.promise) {
    return cached.promise;
  }

  cached.conn = null;
  cached.promise = mongoose
    .connect(MONGODB_URI, {
      bufferCommands: false,
      maxPoolSize: 10,
    })
    .then((connection) => {
      cached.conn = connection;
      return connection;
    })
    .catch((error) => {
      cached.conn = null;
      cached.promise = null;
      throw error;
    });

  return cached.promise;
}
