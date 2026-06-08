import { Router, Response } from 'express';
import { z } from 'zod';
import { Booking } from '../models/Booking';
import { ParkingSpot } from '../models/ParkingSpot';
import { authGuard, AuthRequest } from '../middleware/authGuard';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
router.use(authGuard);

function generateCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return 'PS-' + Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function timesToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m ?? 0);
}

router.get('/', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.query.owner === 'true' && req.user!.isOwner) {
    const ownedSpots = await ParkingSpot.find({ ownerId: req.user!.id }).select('_id');
    const spotIds = ownedSpots.map((s) => s._id);
    const bookings = await Booking.find({ spotId: { $in: spotIds } })
      .populate('spotId', 'address images')
      .populate('userId', 'name avatar')
      .sort({ createdAt: -1 });
    res.json(bookings);
    return;
  }

  const bookings = await Booking.find({ userId: req.user!.id })
    .populate('spotId', 'address images')
    .sort({ createdAt: -1 });

  res.json(bookings.map((b) => {
    const spot = b.spotId as unknown as { _id?: { toString(): string }; address?: string; images?: string[] } | null;
    return {
      id: b.id,
      spotId: spot?._id ? String(spot._id) : null,
      spotAddress: spot?.address ?? null,
      spotImage: spot?.images?.[0] ?? null,
      date: b.date,
      timeStart: b.timeStart,
      timeEnd: b.timeEnd,
      total: b.totalPrice,
      status: b.status,
      code: b.code,
    };
  }));
}));

const bookingSchema = z.object({
  spotId: z.string(),
  date: z.string(),
  timeStart: z.string(),
  timeEnd: z.string(),
  total: z.number().positive().optional(),
});

router.post('/', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = bookingSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: 'Invalid input' }); return; }

  const { spotId, date, timeStart, timeEnd } = parsed.data;

  const spot = await ParkingSpot.findById(spotId);
  if (!spot) { res.status(404).json({ message: 'Spot not found' }); return; }
  if (!spot.isActive) { res.status(400).json({ message: 'Spot is not available' }); return; }

  const newStart = timesToMinutes(timeStart);
  const newEnd = timesToMinutes(timeEnd);
  if (newEnd <= newStart) { res.status(400).json({ message: 'End time must be after start time' }); return; }

  const conflicts = await Booking.find({ spotId, date, status: { $ne: 'cancelled' } });
  const hasOverlap = conflicts.some((b) => {
    const s = timesToMinutes(b.timeStart);
    const e = timesToMinutes(b.timeEnd);
    return newStart < e && newEnd > s;
  });
  if (hasOverlap) { res.status(409).json({ message: 'Time slot is already booked' }); return; }

  const hours = (newEnd - newStart) / 60;
  const totalPrice = parsed.data.total ?? Math.round(spot.pricePerHour * hours);

  const booking = await Booking.create({
    spotId,
    userId: req.user!.id,
    date,
    timeStart,
    timeEnd,
    totalPrice,
    status: 'confirmed',
    code: generateCode(),
  });

  res.status(201).json({
    id: booking.id,
    code: booking.code,
    status: booking.status,
    spotAddress: spot.address,
    spotImage: spot.images[0] ?? null,
    date: booking.date,
    timeStart: booking.timeStart,
    timeEnd: booking.timeEnd,
    total: booking.totalPrice,
  });
}));

router.patch('/:id/cancel', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) { res.status(404).json({ message: 'Not found' }); return; }
  if (booking.userId.toString() !== req.user!.id) { res.status(403).json({ message: 'Forbidden' }); return; }
  booking.status = 'cancelled';
  await booking.save();
  res.json(booking);
}));

export default router;
