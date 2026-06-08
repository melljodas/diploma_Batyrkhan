import 'dotenv/config';
import mongoose from 'mongoose';
import { User } from './models/User';
import { ParkingSpot } from './models/ParkingSpot';
import { Booking } from './models/Booking';
import { Review } from './models/Review';
import { generateUsers, generateSpots, generateBookings, generateReviews } from './seed/generators';

async function seed() {
  await mongoose.connect(process.env.MONGO_URI!);
  console.log('Connected to MongoDB');

  await Promise.all([
    User.deleteMany({}),
    ParkingSpot.deleteMany({}),
    Booking.deleteMany({}),
    Review.deleteMany({}),
  ]);
  console.log('Cleared existing data');

  const userDocs = await generateUsers();
  const bcrypt = await import('bcryptjs');
  const adminPasswordHash = await bcrypt.hash('admin123', 12);
  userDocs.unshift({
    name: 'Admin',
    email: 'admin@parkspace.test',
    passwordHash: adminPasswordHash,
    isOwner: true,
    isAdmin: true,
    avatar: 'https://i.pravatar.cc/200?img=12',
  } as never);
  const insertedUsers = await User.insertMany(userDocs);
  const owners = insertedUsers.filter((u) => u.isOwner && !u.isAdmin);
  const buyers = insertedUsers.filter((u) => !u.isOwner);
  const admins = insertedUsers.filter((u) => u.isAdmin);
  console.log(`Created ${insertedUsers.length} users (${admins.length} admin, ${owners.length} owners, ${buyers.length} buyers, password: password123)`);

  const ownerIds = owners.map((o) => o._id.toString());
  const spotDocs = generateSpots(ownerIds);
  const insertedSpots = await ParkingSpot.insertMany(
    spotDocs.map((s) => ({
      ownerId: ownerIds[s._ownerIdx],
      address: s.address,
      lat: s.lat,
      lng: s.lng,
      pricePerHour: s.pricePerHour,
      description: s.description,
      rules: s.rules,
      images: s.images,
      availability: s.availability,
      features: s.features,
      isActive: s.isActive,
    }))
  );
  console.log(`Created ${insertedSpots.length} parking spots`);

  // Отзывы и оценки для парковочных мест.
  const buyers2 = buyers.map((b) => ({ id: b._id.toString(), name: b.name }));
  const spotIds = insertedSpots.map((s) => s._id.toString());
  const { reviews, aggregates } = generateReviews(spotIds, buyers2);
  const insertedReviews = await Review.insertMany(reviews);
  // Проставляем агрегаты (средняя оценка и количество отзывов) каждому месту.
  await Promise.all(
    insertedSpots.map((s) => {
      const agg = aggregates[s._id.toString()] ?? { rating: 0, reviewCount: 0 };
      return ParkingSpot.updateOne(
        { _id: s._id },
        { $set: { rating: agg.rating, reviewCount: agg.reviewCount } }
      );
    })
  );
  console.log(`Created ${insertedReviews.length} reviews`);

  const spotsWithPrice = insertedSpots.map((s) => ({
    id: s._id.toString(),
    pricePerHour: s.pricePerHour,
  }));
  const buyerIds = buyers.map((b) => b._id.toString());
  const bookingDocs = generateBookings(spotsWithPrice, buyerIds);
  const insertedBookings = await Booking.insertMany(bookingDocs);
  console.log(`Created ${insertedBookings.length} bookings`);

  console.log('');
  console.log('Sample login credentials:');
  console.log(`  Admin: admin@parkspace.test     / admin123`);
  console.log(`  Owner: ${owners[0].email}       / password123`);
  console.log(`  Buyer: ${buyers[0].email}       / password123`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
