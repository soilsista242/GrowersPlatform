// packages/backend/src/controllers/farmController.ts
import { Request, Response } from 'express';
import { z } from 'zod';
import { farmService } from '../services/farmService';
import { farmOverviewMethods } from '../services/farmService';
import {
  CreateFarmSchema,
  SaveBoundarySchema,
  SaveAreasSchema,
  SaveFeaturesSchema,
  InitiatePhotoSchema,
} from '@soilsista/shared';

const RegisterPhotoSchema = z.object({
  s3_key: z.string().min(1),
  caption: z.string().optional().nullable(),
});

export const farmController = {
  async create(req: Request, res: Response) {
    const body = CreateFarmSchema.parse(req.body);
    const userId = (req as any).user.userId;
    const farm = await farmService.createFarm(userId, body);
    res.status(201).json({ farm, overview: farmOverviewMethods.buildOverview(farm) });
  },

  async get(req: Request, res: Response) {
    const user = (req as any).user as { userId: string; role: string };
    const farm = await farmService.getFarmById(
      req.params.id,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
    );
    res.json({ farm: { ...farm, overview: farmOverviewMethods.buildOverview(farm) } });
  },

  async getOverview(req: Request, res: Response) {
    const user = (req as any).user as { userId: string; role: string };
    const farm = await farmService.getFarmById(
      req.params.id,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
    );
    res.json(farmOverviewMethods.buildOverview(farm));
  },

  async getNeeds(req: Request, res: Response) {
    const user = (req as any).user as { userId: string; role: string };
    const farm = await farmService.getFarmById(
      req.params.id,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
    );
    res.json(farmOverviewMethods.buildNeeds(farm));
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
    res.json({ farm: { ...farm, overview: farmOverviewMethods.buildOverview(farm) } });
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
    res.json({ farm: { ...updated, overview: farmOverviewMethods.buildOverview(updated) } });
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

  async photos(req: Request, res: Response) {
    const user = (req as any).user as { userId: string; role: string };

    if (req.body.s3_key) {
      const body = RegisterPhotoSchema.parse(req.body);
      const result = await farmService.registerPhoto(
        req.params.id,
        user.userId,
        user.role === 'staff' || user.role === 'admin',
        body,
      );
      return res.json(result);
    }

    const body = InitiatePhotoSchema.parse(req.body);
    const result = await farmService.initiatePhoto(
      req.params.id,
      user.userId,
      user.role === 'staff' || user.role === 'admin',
      body,
    );
    res.json(result);
  },
};
