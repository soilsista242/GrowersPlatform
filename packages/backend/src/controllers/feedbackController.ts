// packages/backend/src/controllers/feedbackController.ts
import { Request, Response } from 'express';
import { z } from 'zod';
import { feedbackService } from '../services/feedbackService';
import { FeedbackSchema } from '@soilsista/shared';

export const feedbackController = {
  async create(req: Request, res: Response) {
    const body = FeedbackSchema.parse(req.body);
    const userId = (req as any).user.userId;
    const feedback = await feedbackService.createFeedback(req.params.farmId, userId, body);
    res.status(201).json({ feedback });
  },

  async get(req: Request, res: Response) {
    const user = (req as any).user as { userId: string; role: string };
    const result = await feedbackService.getFeedback(
      req.params.farmId,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
    );
    res.json(result);
  },
};
