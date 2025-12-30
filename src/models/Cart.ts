import { Schema, model } from 'mongoose';

const CartItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true, default: 1 }
}, { _id: true });

const CartSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: { type: [CartItemSchema], default: [] },
  createdAt: { type: Date, default: () => new Date() }
});

export const Cart = model('Cart', CartSchema);
