// packages/backend/src/controllers/farmController.ts
import { Request, Response } from 'express';
import { farmService } from '../services/farmService';
import {
  CreateFarmSchema,
  SaveBoundarySchema,
  SaveAreasSchema,
  SaveFeaturesSchema,
  InitiatePhotoSchema,
} from '@soilsista/shared';

export const farmController = {
  async create(req: Request, res: Response) {
    const body = CreateFarmSchema.parse(req.body);
    const userId = (req as any).user.userId;
    const farm = await farmService.createFarm(userId, body);
    res.status(201).json({ farm, overview: farmService.buildOverview(farm) });
  },

  async get(req: Request, res: Response) {
    const user = (req as any).user as { userId: string; role: string };
    const farm = await farmService.getFarmById(
      req.params.id,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
    );
    res.json({ farm: { ...farm, overview: farmService.buildOverview(farm) } });
  },

  async getOverview(req: Request, res: Response) {
    const user = (req as any).user as { userId: string; role: string };
    const farm = await farmService.getFarmById(
      req.params.id,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
    );
    res.json({ overview: farmService.buildOverview(farm) });
  },

  async getNeeds(req: Request, res: Response) {
    const user = (req as any).user as { userId: string; role: string };
    const farm = await farmService.getFarmById(
      req.params.id,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
    );
    res.json({ needs: farmService.buildNeeds(farm) });
  },

  async update(req: Request, res: Response) {
    const body = CreateFarmSchema.partial().parse(req.body);
    const user = (req as any).user as { userId: string; role: string };
    const farm = await farmService.updateFarm(
      req.params.id,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
      body,
    );
    res.json({ farm: { ...farm, overview: farmService.buildOverview(farm) } });
  },

  async saveBoundary(req: Request, res: Response) {
    const body = SaveBoundarySchema.parse(req.body);
    const user = (req as any).user as { userId: string; role: string };
    const updated = await farmService.saveBoundary(
      req.params.id,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
      body,
    );
    res.json({ farm: { ...updated, overview: farmService.buildOverview(updated) } });
  },

  async saveAreas(req: Request, res: Response) {
    const body = SaveAreasSchema.parse(req.body);
    const user = (req as any).user as { userId: string; role: string };
    const result = await farmService.saveAreas(
      req.params.id,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
      body,
    );
    res.json(result);
  },

  async saveFeatures(req: Request, res: Response) {
    const body = SaveFeaturesSchema.parse(req.body);
    const user = (req as any).user as { userId: string; role: string };
    const result = await farmService.saveFeatures(
      req.params.id,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
      body,
    );
    res.json(result);
  },

  async initiatePhoto(req: Request, res: Response) {
    const body = InitiatePhotoSchema.parse(req.body);
    const user = (req as any).user as { userId: string; role: string };
    const result = await farmService.initiatePhoto(
      req.params.id,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
      body,
    );
    res.json(result);
  },
};
