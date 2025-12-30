import { Schema, model } from 'mongoose';

const UserSchema = new Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String },
  email: { type: String, unique: true, sparse: true },
  tags: { type: [String], default: [] },
  createdAt: { type: Date, default: () => new Date() }
});

export const User = model('User', UserSchema);
