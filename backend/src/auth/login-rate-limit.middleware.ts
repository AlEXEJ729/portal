import { NextFunction, Request, Response } from 'express';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const MAX_TRACKED_ADDRESSES = 10_000;
const attemptsByAddress = new Map<string, { count: number; resetAt: number }>();

export function loginRateLimit(req: Request, res: Response, next: NextFunction) {
  if (req.method !== 'POST' || req.path !== '/auth/login') {
    next();
    return;
  }

  const now = Date.now();
  const address = req.ip || req.socket.remoteAddress || 'unknown';
  let record = attemptsByAddress.get(address);

  if (!record || record.resetAt <= now) {
    if (attemptsByAddress.size >= MAX_TRACKED_ADDRESSES) {
      for (const [trackedAddress, trackedRecord] of attemptsByAddress) {
        if (trackedRecord.resetAt <= now) {
          attemptsByAddress.delete(trackedAddress);
        }
      }
    }
    if (attemptsByAddress.size >= MAX_TRACKED_ADDRESSES) {
      const oldestAddress = attemptsByAddress.keys().next().value;
      if (oldestAddress) attemptsByAddress.delete(oldestAddress);
    }
    record = { count: 0, resetAt: now + WINDOW_MS };
  }

  if (record.count >= MAX_ATTEMPTS) {
    res.setHeader('Retry-After', Math.max(1, Math.ceil((record.resetAt - now) / 1000)));
    res.status(429).json({
      statusCode: 429,
      message: 'Слишком много попыток входа. Попробуйте позже.',
    });
    return;
  }

  record.count += 1;
  attemptsByAddress.set(address, record);
  next();
}
