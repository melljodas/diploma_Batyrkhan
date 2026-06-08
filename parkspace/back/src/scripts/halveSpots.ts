import 'dotenv/config';
import mongoose from 'mongoose';
import { ParkingSpot } from '../models/ParkingSpot';
import { Booking } from '../models/Booking';

async function run() {
  await mongoose.connect(process.env.MONGO_URI!);
  const total = await ParkingSpot.countDocuments();
  const toDelete = Math.floor(total / 2);
  console.log(`Total spots: ${total} — deleting ${toDelete}`);

  const victims = await ParkingSpot.find().limit(toDelete).select('_id');
  const ids = victims.map((s) => s._id);

  const bookings = await Booking.deleteMany({ spotId: { $in: ids } });
  console.log(`Deleted ${bookings.deletedCount} dependent bookings`);

  const spots = await ParkingSpot.deleteMany({ _id: { $in: ids } });
  console.log(`Deleted ${spots.deletedCount} spots`);

  const remaining = await ParkingSpot.countDocuments();
  console.log(`Remaining spots: ${remaining}`);

  await mongoose.disconnect();
}

run().catch((err) => { console.error(err); process.exit(1); });
