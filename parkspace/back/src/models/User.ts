import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  isOwner: boolean;
  isAdmin: boolean;
  avatar?: string;
  phone?: string;
  bio?: string;
  responseRate?: number;
  responseTimeMins?: number;
  createdAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    isOwner: { type: Boolean, default: false },
    isAdmin: { type: Boolean, default: false },
    avatar: String,
    phone: String,
    bio: String,
    responseRate: Number,
    responseTimeMins: Number,
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = (ret._id as { toString(): string })?.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
      },
    },
  }
);

export const User = mongoose.model<IUser>('User', userSchema);
