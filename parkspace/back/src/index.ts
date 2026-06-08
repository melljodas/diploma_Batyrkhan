import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db';
import authRouter from './routes/auth';
import spotsRouter from './routes/spots';
import bookingsRouter from './routes/bookings';
import usersRouter from './routes/users';
import adminRouter from './routes/admin';

export const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRouter);
app.use('/api/spots', spotsRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/users', usersRouter);
app.use('/api/admin', adminRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message = err instanceof Error ? err.stack : String(err);
  console.error(message);
  res.status(500).json({ message: 'Internal server error' });
});

if (require.main === module) {
  connectDB()
    .then(() => {
      const PORT = Number(process.env.PORT ?? 3000);
      app.listen(PORT, () => console.log(`Server on port ${PORT}`));
    })
    .catch((err) => {
      console.error('DB connection failed:', err);
      process.exit(1);
    });
}
