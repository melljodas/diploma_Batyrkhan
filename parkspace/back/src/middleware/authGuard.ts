import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: { id: string; isOwner: boolean; isAdmin: boolean };
}

export function authGuard(req: AuthRequest, res: Response, next: NextFunction): void {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    res.status(401).json({ message: 'No token' });
    return;
  }
  try {
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET ?? 'secret'
    ) as { id: string; isOwner?: boolean; isAdmin?: boolean };
    req.user = { id: payload.id, isOwner: !!payload.isOwner, isAdmin: !!payload.isAdmin };
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
}

export function adminGuard(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user?.isAdmin) {
    res.status(403).json({ message: 'Admin access required' });
    return;
  }
  next();
}
