import mongoose, { Document, Schema } from 'mongoose';

export interface ISpotFeatures {
  type: string;
  height: string;
  security: string;
  entry: string;
}

export interface IParkingSpot extends Document {
  ownerId: mongoose.Types.ObjectId;
  address: string;
  lat: number;
  lng: number;
  pricePerHour: number;
  description: string;
  rules: string[];
  images: string[];
  availability: { dayOfWeek: number; startTime: string; endTime: string }[];
  features: ISpotFeatures;
  rating: number;
  reviewCount: number;
  isActive: boolean;
}

const parkingSpotSchema = new Schema<IParkingSpot>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    address: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    pricePerHour: { type: Number, required: true },
    description: { type: String, default: '' },
    rules: [String],
    images: [String],
    availability: [{ dayOfWeek: Number, startTime: String, endTime: String }],
    features: {
      type: { type: String, default: '' },
      height: { type: String, default: '' },
      security: { type: String, default: '' },
      entry: { type: String, default: '' },
    },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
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

export const ParkingSpot = mongoose.model<IParkingSpot>('ParkingSpot', parkingSpotSchema);
