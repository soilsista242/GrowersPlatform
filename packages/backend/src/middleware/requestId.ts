// packages/backend/src/middleware/requestId.ts
import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

export function requestId(req: Request, _res: Response, next: NextFunction) {
  const existing = req.headers['x-request-id'];
  const id = Array.isArray(existing) ? existing[0] : existing || crypto.randomUUID();
  (req as any).requestId = id;
  _res.setHeader('X-Request-Id', id);
  next();
}
