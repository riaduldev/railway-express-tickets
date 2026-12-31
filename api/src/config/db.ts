import { MongoClient } from 'mongodb';
import 'dotenv/config' 


const client = new MongoClient(`mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-2cxpoee-shard-00-00.ey9ljrw.mongodb.net:27017,ac-2cxpoee-shard-00-01.ey9ljrw.mongodb.net:27017,ac-2cxpoee-shard-00-02.ey9ljrw.mongodb.net:27017/?ssl=true&replicaSet=atlas-bljlko-shard-0&authSource=admin`);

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