import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';

const EMAIL = process.argv[2] ?? 'admin@parkspace.test';
const PASSWORD = process.argv[3] ?? 'admin123';

async function run() {
  await mongoose.connect(process.env.MONGO_URI!);

  let user = await User.findOne({ email: EMAIL });
  if (user) {
    user.isAdmin = true;
    user.isOwner = true;
    await user.save();
    console.log(`Promoted existing user ${EMAIL} to admin.`);
  } else {
    const passwordHash = await bcrypt.hash(PASSWORD, 12);
    user = await User.create({
      name: 'Admin',
      email: EMAIL,
      passwordHash,
      isOwner: true,
      isAdmin: true,
      avatar: 'https://i.pravatar.cc/200?img=12',
    });
    console.log(`Created admin user ${EMAIL} / ${PASSWORD}`);
  }

  await mongoose.disconnect();
}

run().catch((err) => { console.error(err); process.exit(1); });
