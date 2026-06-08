import { Router, Response } from 'express';
import { z } from 'zod';
import { User } from '../models/User';
import { ParkingSpot } from '../models/ParkingSpot';
import { Booking } from '../models/Booking';
import { authGuard, adminGuard, AuthRequest } from '../middleware/authGuard';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authGuard, adminGuard);

router.get('/stats', asyncHandler(async (_req: AuthRequest, res: Response): Promise<void> => {
  const [users, owners, admins, spots, activeSpots, bookings, completed, confirmed, cancelled] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isOwner: true }),
    User.countDocuments({ isAdmin: true }),
    ParkingSpot.countDocuments(),
    ParkingSpot.countDocuments({ isActive: true }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'completed' }),
    Booking.countDocuments({ status: 'confirmed' }),
    Booking.countDocuments({ status: 'cancelled' }),
  ]);
  res.json({ users, owners, admins, spots, activeSpots, bookings, completed, confirmed, cancelled });
}));

router.get('/users', asyncHandler(async (_req: AuthRequest, res: Response): Promise<void> => {
  const users = await User.find().sort({ createdAt: -1 }).limit(500);
  res.json(users);
}));

const userPatch = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  isOwner: z.boolean().optional(),
  isAdmin: z.boolean().optional(),
});

router.patch('/users/:id', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = userPatch.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid input', errors: parsed.error.issues });
    return;
  }
  const user = await User.findByIdAndUpdate(req.params.id, parsed.data, { new: true });
  if (!user) { res.status(404).json({ message: 'Not found' }); return; }
  res.json(user);
}));

router.delete('/users/:id', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.params.id === req.user!.id) {
    res.status(400).json({ message: "Cannot delete yourself" });
    return;
  }
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) { res.status(404).json({ message: 'Not found' }); return; }
  await ParkingSpot.deleteMany({ ownerId: user._id });
  await Booking.deleteMany({ userId: user._id });
  res.json({ deleted: true });
}));

router.get('/spots', asyncHandler(async (_req: AuthRequest, res: Response): Promise<void> => {
  const spots = await ParkingSpot.find().populate('ownerId', 'name email').sort({ createdAt: -1 }).limit(500);
  res.json(spots);
}));

const spotPatch = z.object({
  address: z.string().optional(),
  pricePerHour: z.number().positive().optional(),
  isActive: z.boolean().optional(),
});

router.patch('/spots/:id', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = spotPatch.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid input', errors: parsed.error.issues });
    return;
  }
  const spot = await ParkingSpot.findByIdAndUpdate(req.params.id, parsed.data, { new: true });
  if (!spot) { res.status(404).json({ message: 'Not found' }); return; }
  res.json(spot);
}));

router.delete('/spots/:id', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const spot = await ParkingSpot.findByIdAndDelete(req.params.id);
  if (!spot) { res.status(404).json({ message: 'Not found' }); return; }
  await Booking.deleteMany({ spotId: spot._id });
  res.json({ deleted: true });
}));

router.get('/bookings', asyncHandler(async (_req: AuthRequest, res: Response): Promise<void> => {
  const bookings = await Booking.find()
    .populate('spotId', 'address')
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .limit(500);
  res.json(bookings);
}));

const bookingPatch = z.object({
  status: z.enum(['confirmed', 'completed', 'cancelled']).optional(),
});

router.patch('/bookings/:id', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = bookingPatch.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid input' });
    return;
  }
  const booking = await Booking.findByIdAndUpdate(req.params.id, parsed.data, { new: true });
  if (!booking) { res.status(404).json({ message: 'Not found' }); return; }
  res.json(booking);
}));

router.delete('/bookings/:id', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const booking = await Booking.findByIdAndDelete(req.params.id);
  if (!booking) { res.status(404).json({ message: 'Not found' }); return; }
  res.json({ deleted: true });
}));

export default router;
