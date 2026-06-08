import mongoose, { Document, Schema } from 'mongoose';

export interface IMessage extends Document {
  fromUserId: mongoose.Types.ObjectId;
  toUserId: mongoose.Types.ObjectId;
  spotId: mongoose.Types.ObjectId;
  body: string;
}

const messageSchema = new Schema<IMessage>(
  {
    fromUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    toUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    spotId: { type: Schema.Types.ObjectId, ref: 'ParkingSpot', required: true },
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

export const Message = mongoose.model<IMessage>('Message', messageSchema);
