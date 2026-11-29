import mongoose from 'mongoose';
import { env } from './env.js';

const connectDB = async () => {
  try {
    await mongoose.connect(env.mongoUri);
    console.log('MongoDB Connected');
  } catch (err) {
    console.log(`MongoDB connection error: ${err}`);
    throw err;
  }
};

export default connectDB;
