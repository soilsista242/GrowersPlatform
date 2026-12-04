// packages/backend/src/controllers/staffController.ts
import { Request, Response } from 'express';
import { staffService } from '../services/staffService';
import { farmService } from '../services/farmService';

export const staffController = {
  async listFarms(req: Request, res: Response) {
    const result = await staffService.listFarms(req.query, (req as any).user.userId);
    res.json(result);
  },

  async getFarm(req: Request, res: Response) {
    const farm = await staffService.getFarmById(req.params.id, (req as any).user.userId);
    res.json({ farm: { ...farm, overview: farmService.buildOverview(farm) } });
  },

  async updateFollowUp(req: Request, res: Response) {
    const staffId = (req as any).user.userId;
    const result = await staffService.updateFollowUp(req.params.id, staffId, req.body);
    res.json(result);
  },
};
