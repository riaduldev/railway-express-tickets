import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

// Load .env from the current working directory or the parent (repo root).
dotenv.config();
dotenv.config({ path: '../.env' });


// Connection URI is supplied via .env / secret store; never hardcoded in source.
const mongoUri = process.env.DATABASE_URL;
if (!mongoUri) {
  throw new Error('DATABASE_URL is not set (MongoDB connection URI required)');
}

const client = new MongoClient(mongoUri);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}

export const db = client.db('railwayDB')

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await client.close();
}