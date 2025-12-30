import { Schema, model } from 'mongoose';

const ProductSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String },
  priceCents: { type: Number, required: true },
  sku: { type: String, unique: true, sparse: true },
  inventory: { type: Number, default: 0 },
  tags: { type: [String], default: [] },
  createdAt: { type: Date, default: () => new Date() }
});

export const Product = model('Product', ProductSchema);
