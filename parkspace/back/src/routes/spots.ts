import { Router, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { ParkingSpot } from '../models/ParkingSpot';
import { Message } from '../models/Message';
import { Review } from '../models/Review';
import { User } from '../models/User';
import { Booking } from '../models/Booking';
import { authGuard, AuthRequest } from '../middleware/authGuard';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

const ASTANA_CENTER = { lat: 51.1393, lng: 71.41 };

// Приблизительное расстояние от центра города (формула гаверсинуса).
function distanceLabel(lat: number, lng: number): string {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat - ASTANA_CENTER.lat);
  const dLng = toRad(lng - ASTANA_CENTER.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(ASTANA_CENTER.lat)) * Math.cos(toRad(lat)) * Math.sin(dLng / 2) ** 2;
  const km = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return `${km.toFixed(1)} км от центра`;
}

type PopulatedOwner = { _id?: unknown; id?: string; name?: string; avatar?: string };

function serializeSpot(spot: unknown): Record<string, unknown> {
  const obj = (spot as { toObject: (o: unknown) => Record<string, unknown> }).toObject({ virtuals: true });
  const ownerRaw = obj.ownerId;
  // ownerId может быть либо ObjectId (без populate), либо вложенным объектом владельца (с populate).
  const isPopulated =
    !!ownerRaw && typeof ownerRaw === 'object' && !(ownerRaw instanceof mongoose.Types.ObjectId);
  const owner: PopulatedOwner | null = isPopulated ? (ownerRaw as PopulatedOwner) : null;
  return {
    id: String(obj._id),
    ownerId: owner ? String(owner._id ?? owner.id) : String(ownerRaw),
    ownerName: owner?.name ?? null,
    ownerAvatar: owner?.avatar ?? null,
    address: obj.address,
    lat: obj.lat,
    lng: obj.lng,
    pricePerHour: obj.pricePerHour,
    description: obj.description,
    rules: obj.rules ?? [],
    images: obj.images ?? [],
    availability: obj.availability ?? [],
    features: obj.features ?? { type: '', height: '', security: '', entry: '' },
    rating: obj.rating ?? 0,
    reviewCount: obj.reviewCount ?? 0,
    distance: distanceLabel(Number(obj.lat), Number(obj.lng)),
    isActive: obj.isActive,
  };
}

function relativeDate(date: Date): string {
  const days = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 86400000));
  if (days === 0) return 'сегодня';
  if (days === 1) return 'вчера';
  if (days < 7) return `${days} дн. назад`;
  if (days < 30) return `${Math.floor(days / 7)} нед. назад`;
  if (days < 365) return `${Math.floor(days / 30)} мес. назад`;
  return `${Math.floor(days / 365)} г. назад`;
}

function monthPrefix(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function parseDistrict(address: string): string {
  // Формат адреса: "Улица 12, District ... (Тип)"
  const afterComma = address.split(',')[1]?.trim() ?? '';
  return afterComma.split(' ')[0] || '—';
}

// Both /mine and /owned must be before /:id to avoid route conflict.
// Возвращает места владельца с показателями за текущий месяц (выручка, загрузка).
const ownedHandler = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const spots = await ParkingSpot.find({ ownerId: req.user!.id });
  const spotIds = spots.map((s) => s._id);
  const prefix = monthPrefix();
  const bookings = await Booking.find({
    spotId: { $in: spotIds },
    status: { $ne: 'cancelled' },
    date: { $regex: `^${prefix}` },
  });

  const bySpot = new Map<string, { revenue: number; hours: number }>();
  for (const b of bookings) {
    const key = b.spotId.toString();
    const [sh, sm] = b.timeStart.split(':').map(Number);
    const [eh, em] = b.timeEnd.split(':').map(Number);
    const hours = Math.max(0, (eh * 60 + (em ?? 0) - (sh * 60 + (sm ?? 0))) / 60);
    const prev = bySpot.get(key) ?? { revenue: 0, hours: 0 };
    bySpot.set(key, { revenue: prev.revenue + b.totalPrice, hours: prev.hours + hours });
  }

  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const capacityHours = daysInMonth * 12; // ~12 доступных часов в день

  res.json(spots.map((s) => {
    const agg = bySpot.get(s._id.toString()) ?? { revenue: 0, hours: 0 };
    return {
      ...serializeSpot(s),
      district: parseDistrict(s.address),
      type: (s.features?.type as string) ?? '',
      revenueThisMonth: agg.revenue,
      occupancy: Math.min(100, Math.round((agg.hours / capacityHours) * 100)),
    };
  }));
});

router.get('/mine', authGuard, ownedHandler);
router.get('/owned', authGuard, ownedHandler);

// Сводные метрики кабинета владельца за текущий месяц.
router.get('/owned/metrics', authGuard, asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const spots = await ParkingSpot.find({ ownerId: req.user!.id });
  const spotIds = spots.map((s) => s._id);
  const prefix = monthPrefix();
  const bookings = await Booking.find({
    spotId: { $in: spotIds },
    status: { $ne: 'cancelled' },
    date: { $regex: `^${prefix}` },
  });

  const revenue = bookings.reduce((sum, b) => sum + b.totalPrice, 0);
  let totalHours = 0;
  for (const b of bookings) {
    const [sh, sm] = b.timeStart.split(':').map(Number);
    const [eh, em] = b.timeEnd.split(':').map(Number);
    totalHours += Math.max(0, (eh * 60 + (em ?? 0) - (sh * 60 + (sm ?? 0))) / 60);
  }
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const capacityHours = Math.max(1, spots.length) * daysInMonth * 12;
  const ratings = spots.filter((s) => s.reviewCount > 0).map((s) => s.rating);
  const avgRating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;

  res.json({
    revenue,
    bookings: bookings.length,
    occupancy: Math.min(100, Math.round((totalHours / capacityHours) * 100)),
    rating: Math.round(avgRating * 10) / 10,
  });
}));

// Выручка по дням за последние 30 дней — для графика в кабинете.
router.get('/owned/revenue-chart', authGuard, asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const spots = await ParkingSpot.find({ ownerId: req.user!.id }).select('_id');
  const spotIds = spots.map((s) => s._id);
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29);
  const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const bookings = await Booking.find({
    spotId: { $in: spotIds },
    status: { $ne: 'cancelled' },
    date: { $gte: fmt(start), $lte: fmt(today) },
  });

  const byDay = new Map<string, number>();
  for (const b of bookings) byDay.set(b.date, (byDay.get(b.date) ?? 0) + b.totalPrice);

  const chart: number[] = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    chart.push(byDay.get(fmt(d)) ?? 0);
  }
  res.json(chart);
}));

router.get('/', asyncHandler(async (req, res) => {
  const { search, minPrice, maxPrice } = req.query;
  const filter: Record<string, unknown> = { isActive: true };
  if (search) filter.address = { $regex: String(search), $options: 'i' };
  if (minPrice || maxPrice) {
    const price: Record<string, number> = {};
    if (minPrice) price.$gte = Number(minPrice);
    if (maxPrice) price.$lte = Number(maxPrice);
    filter.pricePerHour = price;
  }
  const spots = await ParkingSpot.find(filter).populate('ownerId', 'name avatar');
  res.json(spots.map(serializeSpot));
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const spot = await ParkingSpot.findById(req.params.id).populate('ownerId', 'name avatar');
  if (!spot) { res.status(404).json({ message: 'Not found' }); return; }
  const reviews = await Review.find({ spotId: spot._id }).sort({ createdAt: -1 }).limit(20);
  res.json({
    ...serializeSpot(spot),
    reviews: reviews.map((rv) => ({
      id: rv.id,
      author: rv.authorName,
      rating: rv.rating,
      date: relativeDate(rv.createdAt),
      body: rv.body,
    })),
  });
}));

// --- Reviews ---

router.get('/:id/reviews', asyncHandler(async (req, res) => {
  const reviews = await Review.find({ spotId: req.params.id }).sort({ createdAt: -1 });
  res.json(reviews.map((rv) => ({
    id: rv.id,
    author: rv.authorName,
    rating: rv.rating,
    date: relativeDate(rv.createdAt),
    body: rv.body,
  })));
}));

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().min(1).max(2000),
});

router.post('/:id/reviews', authGuard, asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const spot = await ParkingSpot.findById(req.params.id);
  if (!spot) { res.status(404).json({ message: 'Spot not found' }); return; }
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: 'Invalid input', errors: parsed.error.issues }); return; }

  const author = await User.findById(req.user!.id).select('name');
  const review = await Review.create({
    spotId: spot._id,
    userId: req.user!.id,
    authorName: author?.name ?? 'Гость',
    rating: parsed.data.rating,
    body: parsed.data.body,
  });

  // Пересчитываем среднюю оценку и количество отзывов.
  const stats = await Review.aggregate<{ _id: null; avg: number; count: number }>([
    { $match: { spotId: spot._id } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const agg = stats[0];
  if (agg) {
    spot.rating = Math.round(agg.avg * 10) / 10;
    spot.reviewCount = agg.count;
    await spot.save();
  }

  res.status(201).json({
    review: {
      id: review.id,
      author: review.authorName,
      rating: review.rating,
      date: relativeDate(review.createdAt),
      body: review.body,
    },
    rating: spot.rating,
    reviewCount: spot.reviewCount,
  });
}));

const featuresSchema = z.object({
  type: z.string().optional().default(''),
  height: z.string().optional().default(''),
  security: z.string().optional().default(''),
  entry: z.string().optional().default(''),
});

const spotSchema = z.object({
  address: z.string().min(1),
  lat: z.number(),
  lng: z.number(),
  pricePerHour: z.number().positive(),
  description: z.string().optional().default(''),
  rules: z.array(z.string()).optional().default([]),
  images: z.array(z.string()).optional().default([]),
  features: featuresSchema.optional(),
  availability: z.array(z.object({
    dayOfWeek: z.number().min(0).max(6),
    startTime: z.string(),
    endTime: z.string(),
  })).optional().default([]),
});

router.post('/', authGuard, asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.user?.isOwner) { res.status(403).json({ message: 'Owners only' }); return; }
  const parsed = spotSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: 'Invalid input', errors: parsed.error.issues }); return; }
  const spot = await ParkingSpot.create({ ...parsed.data, ownerId: req.user.id });
  res.status(201).json(serializeSpot(spot));
}));

router.patch('/:id', authGuard, asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const spot = await ParkingSpot.findById(req.params.id);
  if (!spot) { res.status(404).json({ message: 'Not found' }); return; }
  if (spot.ownerId.toString() !== req.user!.id) { res.status(403).json({ message: 'Forbidden' }); return; }
  const parsed = spotSchema.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: 'Invalid input', errors: parsed.error.issues }); return; }
  const updated = await ParkingSpot.findByIdAndUpdate(req.params.id, parsed.data, { new: true });
  res.json(serializeSpot(updated));
}));

router.delete('/:id', authGuard, asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const spot = await ParkingSpot.findById(req.params.id);
  if (!spot) { res.status(404).json({ message: 'Not found' }); return; }
  if (spot.ownerId.toString() !== req.user!.id) { res.status(403).json({ message: 'Forbidden' }); return; }
  await spot.deleteOne();
  await Review.deleteMany({ spotId: spot._id });
  res.json({ message: 'Deleted' });
}));

const contactSchema = z.object({ message: z.string().min(1) });

router.post('/:id/contact', authGuard, asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const spot = await ParkingSpot.findById(req.params.id);
  if (!spot) { res.status(404).json({ message: 'Spot not found' }); return; }
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: 'Invalid input' }); return; }
  await Message.create({
    fromUserId: req.user!.id,
    toUserId: spot.ownerId,
    spotId: spot._id,
    body: parsed.data.message,
  });
  res.json({ ok: true });
}));

export default router;
