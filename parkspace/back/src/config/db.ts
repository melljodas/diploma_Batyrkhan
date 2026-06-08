import dns from 'dns';
import mongoose from 'mongoose';

// Node.js may inherit a local DNS proxy (e.g. VPN) that refuses SRV queries.
// Override with public resolvers so mongodb+srv:// works.
dns.setServers(['8.8.8.8', '1.1.1.1']);

export async function connectDB(): Promise<void> {
  await mongoose.connect(process.env.MONGO_URI ?? 'mongodb://localhost:27017/parkspace');
}
