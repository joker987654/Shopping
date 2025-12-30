import { Schema, model } from 'mongoose';

const OrderItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true },
  priceCents: { type: Number, required: true }
}, { _id: true });

const OrderSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  totalCents: { type: Number, required: true },
  status: { type: String, required: true, default: 'pending' },
  items: { type: [OrderItemSchema], default: [] },
  createdAt: { type: Date, default: () => new Date() }
});

export const Order = model('Order', OrderSchema);
