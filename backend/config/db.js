"use strict";

const { MongoClient } = require("mongodb");

let client = null;
let db = null;

async function connectDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log("\n[db] No MONGODB_URI found. Falling back to local file system storage.");
    return null;
  }

  try {
    client = new MongoClient(uri);
    await client.connect();
    db = client.db();
    console.log("[db] MongoDB connected successfully.");
    return db;
  } catch (error) {
    console.error("[db] MongoDB connection failed:", error.message);
    console.log("[db] Falling back to local file system storage.");
    return null;
  }
}

function getDb() {
  return db;
}

module.exports = { connectDb, getDb };
