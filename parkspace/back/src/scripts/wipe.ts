import 'dotenv/config';
import mongoose from 'mongoose';
import { User } from '../models/User';
import { ParkingSpot } from '../models/ParkingSpot';
import { Booking } from '../models/Booking';

async function run() {
  await mongoose.connect(process.env.MONGO_URI!);

  const beforeUsers = await User.countDocuments();
  const beforeSpots = await ParkingSpot.countDocuments();
  const beforeBookings = await Booking.countDocuments();
  console.log(`Before: ${beforeUsers} users, ${beforeSpots} spots, ${beforeBookings} bookings`);

  const [u, s, b] = await Promise.all([
    User.deleteMany({}),
    ParkingSpot.deleteMany({}),
    Booking.deleteMany({}),
  ]);
  console.log(`Deleted: ${u.deletedCount} users, ${s.deletedCount} spots, ${b.deletedCount} bookings`);

  await mongoose.disconnect();
}

run().catch((err) => { console.error(err); process.exit(1); });
