// src/config/db.js
// Single place where the app opens its MongoDB Atlas connection.
// Architecture 4: the database is never reachable from the browser — only this
// process talks to it, via Mongoose.

import mongoose from "mongoose";

export default async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    // Fail loudly at boot rather than mysteriously on the first query.
    throw new Error(
      "MONGODB_URI is missing. Copy .env.example to .env and fill it in.",
    );
  }

  // Mongoose buffers queries until connected, so awaiting here guarantees the
  // very first request already has a live connection.
  await mongoose.connect(uri, {
    // Give up reasonably fast if Atlas is unreachable (wrong IP whitelist is
    // the usual cause) instead of hanging for the 30s default.
    serverSelectionTimeoutMS: 10_000,
    // Mongoose defaults to 100 sockets. Atlas' free tier allows 500 across the
    // whole cluster, and 10 is ample for this app's traffic.
    maxPoolSize: 10,
  });

  console.log(`[db] connected to MongoDB (${mongoose.connection.name})`);

  // Surface post-connection problems (network blips, credential rotation).
  mongoose.connection.on("error", (err) =>
    console.error("[db] error:", err.message),
  );
  mongoose.connection.on("disconnected", () =>
    console.warn("[db] disconnected"),
  );
}
