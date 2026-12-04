// packages/backend/src/controllers/aiController.ts
import { Request, Response } from 'express';
import { z } from 'zod';
import { aiService } from '../services/aiService';
import {
  AIChatSchema,
  AIAnalyzePhotoSchema,
  AISummarizeFeedbackSchema,
  AISuggestNextActionSchema,
} from '@soilsista/shared';

export const aiController = {
  async chat(req: Request, res: Response) {
    const body = AIChatSchema.parse(req.body);
    const result = await aiService.chat(body);
    res.json(result);
  },

  async analyzePhoto(req: Request, res: Response) {
    const body = AIAnalyzePhotoSchema.parse(req.body);
    const result = await aiService.analyzePhoto(body);
    res.json(result);
  },

  async summarizeFeedback(req: Request, res: Response) {
    const body = AISummarizeFeedbackSchema.parse(req.body);
    const result = await aiService.summarizeFeedback(body);
    res.json(result);
  },

  async suggestNextAction(req: Request, res: Response) {
    const body = AISuggestNextActionSchema.parse(req.body);
    const result = await aiService.suggestNextAction(body);
    res.json(result);
  },
};
