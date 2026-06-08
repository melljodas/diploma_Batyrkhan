import mongoose, { Document, Schema } from 'mongoose';

export interface IReview extends Document {
  spotId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  authorName: string;
  rating: number;
  body: string;
  createdAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    spotId: { type: Schema.Types.ObjectId, ref: 'ParkingSpot', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    body: { type: String, required: true },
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

export const Review = mongoose.model<IReview>('Review', reviewSchema);
