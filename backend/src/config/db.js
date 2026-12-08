import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDatabase = async (uri = env.MONGODB_URI) => {
  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(uri);
  return connection;
};

export const disconnectDatabase = async () => {
  await mongoose.disconnect();
};
