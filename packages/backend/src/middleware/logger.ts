// packages/backend/src/middleware/logger.ts
import { Request, Response, NextFunction } from 'express';

export function requestLogger(_req: Request, _res: Response, next: NextFunction) {
  const start = Date.now();
  // We attach a response finish listener to log after the response is sent
  next();
}

export function responseLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logEntry = {
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: duration,
      userId: (req as any).user?.userId || null,
      ip: req.ip,
    };
    // eslint-disable-next-line no-console
    console.log(JSON.stringify(logEntry));
  });
  next();
}
