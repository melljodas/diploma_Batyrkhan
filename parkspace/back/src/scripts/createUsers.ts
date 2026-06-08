import 'dotenv/config';
import dns from 'dns';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

dns.setServers(['8.8.8.8', '1.1.1.1']);
import { User } from '../models/User';

const NEW_USERS = [
  { name: 'Amir Seitkali',   email: 'amir.seitkali@parkspace.test',   isOwner: false },
  { name: 'Zarina Bekova',   email: 'zarina.bekova@parkspace.test',   isOwner: false },
  { name: 'Daniyar Akhmet',  email: 'daniyar.akhmet@parkspace.test',  isOwner: true  },
  { name: 'Laura Nurmagambet', email: 'laura.nurmagambet@parkspace.test', isOwner: false },
  { name: 'Serik Ospanov',   email: 'serik.ospanov@parkspace.test',   isOwner: true  },
];

const DEFAULT_PASSWORD = 'password123';

async function run() {
  await mongoose.connect(process.env.MONGO_URI!);

  const hash = await bcrypt.hash(DEFAULT_PASSWORD, 12);
  let created = 0;
  let skipped = 0;

  for (const u of NEW_USERS) {
    const exists = await User.findOne({ email: u.email });
    if (exists) {
      console.log(`Skipped (already exists): ${u.email}`);
      skipped++;
      continue;
    }
    await User.create({
      name: u.name,
      email: u.email,
      passwordHash: hash,
      isOwner: u.isOwner,
      isAdmin: false,
      avatar: `https://i.pravatar.cc/200?img=${Math.floor(Math.random() * 70) + 1}`,
    });
    console.log(`Created: ${u.email} (${u.isOwner ? 'owner' : 'buyer'})`);
    created++;
  }

  console.log(`\nDone — created: ${created}, skipped: ${skipped}`);
  console.log(`Password for all new users: ${DEFAULT_PASSWORD}`);

  await mongoose.disconnect();
}

run().catch((err) => { console.error(err); process.exit(1); });
