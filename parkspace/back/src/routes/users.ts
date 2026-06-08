import { Router, Response } from 'express';
import { z } from 'zod';
import { authGuard, AuthRequest } from '../middleware/authGuard';
import { User } from '../models/User';
import { ParkingSpot } from '../models/ParkingSpot';
import { Booking } from '../models/Booking';
import { Review } from '../models/Review';
import { Message } from '../models/Message';
import { asyncHandler } from '../utils/asyncHandler';

const patchMeSchema = z.object({
  name: z.string().min(1).optional(),
  avatar: z.string().url().optional(),
});

const router = Router();
router.use(authGuard);

router.get('/me', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const user = await User.findById(req.user!.id).select('-passwordHash');
  if (!user) { res.status(404).json({ message: 'Not found' }); return; }
  res.json(user);
}));

router.patch('/me', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = patchMeSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: 'Invalid input', errors: parsed.error.issues }); return; }
  const user = await User.findByIdAndUpdate(req.user!.id, parsed.data, { new: true }).select('-passwordHash');
  res.json(user);
}));

// Удаление собственного аккаунта со всеми связанными данными.
router.delete('/me', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const user = await User.findById(userId);
  if (!user) { res.status(404).json({ message: 'Not found' }); return; }

  const ownedSpots = await ParkingSpot.find({ ownerId: userId }).select('_id');
  const ownedSpotIds = ownedSpots.map((s) => s._id);

  await Promise.all([
    // Места владельца и всё, что к ним привязано.
    ParkingSpot.deleteMany({ ownerId: userId }),
    Review.deleteMany({ spotId: { $in: ownedSpotIds } }),
    Booking.deleteMany({ spotId: { $in: ownedSpotIds } }),
    // Активность самого пользователя.
    Booking.deleteMany({ userId }),
    Review.deleteMany({ userId }),
    Message.deleteMany({ $or: [{ fromUserId: userId }, { toUserId: userId }] }),
  ]);
  await User.findByIdAndDelete(userId);

  res.clearCookie('refreshToken');
  res.json({ deleted: true });
}));

const MONTHS_RU = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

router.get('/:ownerId', asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const user = await User.findById(req.params.ownerId).select('name avatar createdAt isOwner phone bio responseRate responseTimeMins');
  if (!user) { res.status(404).json({ message: 'User not found' }); return; }
  const d = user.createdAt as unknown as Date;
  const memberSince = `${MONTHS_RU[d.getMonth()]} ${d.getFullYear()}`;

  // Сводка по объектам владельца: количество мест, средний рейтинг, суммарно отзывов.
  const spots = await ParkingSpot.find({ ownerId: user._id }).select('rating reviewCount isActive');
  const spotsCount = spots.length;
  const reviewsCount = spots.reduce((sum, s) => sum + (s.reviewCount ?? 0), 0);
  const rated = spots.filter((s) => (s.reviewCount ?? 0) > 0);
  const rating = rated.length
    ? Math.round((rated.reduce((sum, s) => sum + (s.rating ?? 0), 0) / rated.length) * 10) / 10
    : 0;

  // Количество завершённых бронирований по всем местам владельца.
  const spotIds = spots.map((s) => s._id);
  const completedBookings = spotIds.length
    ? await Booking.countDocuments({ spotId: { $in: spotIds }, status: 'completed' })
    : 0;

  res.json({
    id: user.id,
    name: user.name,
    avatar: user.avatar ?? null,
    memberSince,
    isOwner: user.isOwner,
    phone: user.phone ?? null,
    bio: user.bio ?? null,
    responseRate: user.responseRate ?? null,
    responseTimeMins: user.responseTimeMins ?? null,
    spotsCount,
    rating,
    reviewsCount,
    completedBookings,
  });
}));

export default router;
