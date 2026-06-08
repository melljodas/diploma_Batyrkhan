import mongoose, { Document, Schema } from 'mongoose';

export interface IBooking extends Document {
  spotId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  date: string;
  timeStart: string;
  timeEnd: string;
  totalPrice: number;
  status: 'confirmed' | 'completed' | 'cancelled';
  code: string;
}

const bookingSchema = new Schema<IBooking>(
  {
    spotId: { type: Schema.Types.ObjectId, ref: 'ParkingSpot', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true },
    timeStart: { type: String, required: true },
    timeEnd: { type: String, required: true },
    totalPrice: { type: Number, required: true },
    status: { type: String, enum: ['confirmed', 'completed', 'cancelled'], default: 'confirmed' },
    code: { type: String, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = (ret._id as { toString(): string })?.toString();
        delete ret._id;
        delete ret.__v;
      },
    },
  }
);

export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);
