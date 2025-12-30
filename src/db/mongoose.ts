import mongoose from 'mongoose';

export async function connectDB(uri?: string) {
  const url = uri || process.env.MONGO_URL || 'mongodb://root:example@localhost:27017/shopping?authSource=admin';
  await mongoose.connect(url);
  console.log('MongoDB connected to', url);
}

export default mongoose;
