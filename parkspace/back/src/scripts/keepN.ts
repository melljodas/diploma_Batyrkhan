import 'dotenv/config';
import mongoose from 'mongoose';
import { ParkingSpot } from '../models/ParkingSpot';
import { Booking } from '../models/Booking';

const KEEP = Number(process.argv[2] ?? 10);

async function run() {
  await mongoose.connect(process.env.MONGO_URI!);
  const total = await ParkingSpot.countDocuments();
  console.log(`Total spots: ${total} — keeping ${KEEP}`);

  if (total <= KEEP) {
    console.log('Nothing to delete.');
    await mongoose.disconnect();
    return;
  }

  const survivors = await ParkingSpot.find().limit(KEEP).select('_id');
  const survivorIds = survivors.map((s) => s._id);

  const bookings = await Booking.deleteMany({ spotId: { $nin: survivorIds } });
  console.log(`Deleted ${bookings.deletedCount} dependent bookings`);

  const spots = await ParkingSpot.deleteMany({ _id: { $nin: survivorIds } });
  console.log(`Deleted ${spots.deletedCount} spots`);

  const remaining = await ParkingSpot.countDocuments();
  console.log(`Remaining spots: ${remaining}`);

  await mongoose.disconnect();
}

run().catch((err) => { console.error(err); process.exit(1); });
