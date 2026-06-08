import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models/User';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

function signAccess(id: string, isOwner: boolean, isAdmin: boolean): string {
  return jwt.sign({ id, isOwner, isAdmin }, process.env.JWT_SECRET ?? 'secret', { expiresIn: '15m' });
}

function signRefresh(id: string): string {
  return jwt.sign({ id }, process.env.JWT_REFRESH_SECRET ?? 'refresh_secret', { expiresIn: '7d' });
}

function setRefreshCookie(res: Response, token: string): void {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  isOwner: z.boolean().optional().default(false),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/register', asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid input', errors: parsed.error.issues });
    return;
  }
  const { name, email, password, isOwner } = parsed.data;
  if (await User.findOne({ email })) {
    res.status(409).json({ message: 'Email already in use' });
    return;
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash, isOwner });
  const accessToken = signAccess(user.id, user.isOwner, user.isAdmin);
  setRefreshCookie(res, signRefresh(user.id));
  res.status(201).json({
    accessToken,
    user: { id: user.id, name: user.name, email: user.email, isOwner: user.isOwner, isAdmin: user.isAdmin },
  });
}));

router.post('/login', asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid input' });
    return;
  }
  const { email, password } = parsed.data;
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    res.status(401).json({ message: 'Invalid credentials' });
    return;
  }
  const accessToken = signAccess(user.id, user.isOwner, user.isAdmin);
  setRefreshCookie(res, signRefresh(user.id));
  res.json({
    accessToken,
    user: { id: user.id, name: user.name, email: user.email, isOwner: user.isOwner, isAdmin: user.isAdmin },
  });
}));

router.post('/refresh', asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const token: string | undefined = req.cookies?.refreshToken;
  if (!token) {
    res.status(401).json({ message: 'No refresh token' });
    return;
  }
  let payload: { id: string };
  try {
    payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET ?? 'refresh_secret') as { id: string };
  } catch {
    res.status(401).json({ message: 'Invalid refresh token' });
    return;
  }
  const user = await User.findById(payload.id);
  if (!user) {
    res.status(401).json({ message: 'User not found' });
    return;
  }
  const accessToken = signAccess(user.id, user.isOwner, user.isAdmin);
  res.json({
    accessToken,
    user: { id: user.id, name: user.name, email: user.email, isOwner: user.isOwner, isAdmin: user.isAdmin },
  });
}));

router.post('/logout', (_req: Request, res: Response): void => {
  res.clearCookie('refreshToken');
  res.json({ message: 'Logged out' });
});

export default router;
