// packages/backend/src/routes/farms.ts
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../lib/auth';
import {
  CreateFarmSchema,
  SaveBoundarySchema,
  SaveAreasSchema,
  SaveFeaturesSchema,
  InitiatePhotoSchema,
} from '@soilsista/shared';

const router = Router();

router.use(authenticate);

router.post('/', async (req, res) => {
  const body = CreateFarmSchema.parse(req.body);
  const userId = (req as any).user.userId;

  const farm = await prisma.farm.create({
    data: {
      farmerId: userId,
      farmName: body.farm_name ?? null,
      island: body.island ?? null,
      settlement: body.settlement ?? null,
      producerType: body.producer_type ?? null,
      landAccess: body.land_access ?? null,
      estimatedSize: body.estimated_size ?? false,
      mapped: false,
    },
  });

  await prisma.resource.create({
    data: {
      farmId: farm.id,
      waterSource: body.water_source ?? null,
      waterReliability: body.water_reliability ?? null,
      waterStorage: body.water_storage ?? null,
      electricity: body.electricity ?? null,
      soilConditions: body.soil_conditions ?? null,
      landPrepMethod: body.land_prep_method ?? null,
      equipmentAccess: body.equipment_access ?? null,
    },
  });

  await prisma.productionStatus.create({
    data: { farmId: farm.id, status: body.production_status ?? null },
  });

  if (body.goal) {
    await prisma.goal.create({
      data: { farmId: farm.id, type: body.goal, description: body.goal_description ?? null },
    });
  }

  const challenges = [];
  if (body.constraint) challenges.push({ farmId: farm.id, constraint: body.constraint, urgentNeed: body.urgent_need ?? null, barrier: body.barrier ?? null });

  for (const c of challenges) {
    await prisma.challenge.create({ data: c });
  }

  const created = await prisma.farm.findUnique({
    where: { id: farm.id },
    include: { goals: true, resources: true, challenges: true, productionStatus: true, landUseAreas: true, features: true, photos: true, feedback: true },
  });

  res.status(201).json({ farm: created, overview: buildOverview(created!) });
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const farm = await prisma.farm.findUnique({
    where: { id },
    include: { goals: true, resources: true, challenges: true, productionStatus: true, landUseAreas: true, features: true, photos: true, feedback: true, followUps: { orderBy: { updatedAt: 'desc' }, take: 1 } },
  });
  if (!farm) {
    res.status(404).json({ error: 'Farm not found', code: 'NOT_FOUND', details: null });
    return;
  }
  const user = (req as any).user as { userId: string; role: string };
  if (user.role !== 'staff' && user.role !== 'admin' && farm.farmerId !== user.userId) {
    res.status(403).json({ error: 'Forbidden', code: 'FORBIDDEN', details: null });
    return;
  }
  res.json({ farm: { ...farm, overview: buildOverview(farm) } });
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const body = CreateFarmSchema.partial().parse(req.body);
  const user = (req as any).user as { userId: string; role: string };

  const farm = await prisma.farm.findUnique({ where: { id } });
  if (!farm) {
    res.status(404).json({ error: 'Farm not found', code: 'NOT_FOUND', details: null });
    return;
  }
  if (user.role !== 'staff' && user.role !== 'admin' && farm.farmerId !== user.userId) {
    res.status(403).json({ error: 'Forbidden', code: 'FORBIDDEN', details: null });
    return;
  }

  await prisma.farm.update({
    where: { id },
    data: {
      farmName: body.farm_name ?? undefined,
      island: body.island ?? undefined,
      settlement: body.settlement ?? undefined,
      producerType: body.producer_type ?? undefined,
      landAccess: body.land_access ?? undefined,
      estimatedSize: body.estimated_size ?? undefined,
    },
  });

  if (body.water_source !== undefined || body.electricity !== undefined) {
    await prisma.resource.upsert({
      where: { farmId: id },
      create: { farmId: id, waterSource: body.water_source ?? null, electricity: body.electricity ?? null },
      update: { waterSource: body.water_source ?? undefined, electricity: body.electricity ?? undefined },
    });
  }

  const updated = await prisma.farm.findUnique({ where: { id }, include: { goals: true, resources: true, challenges: true, productionStatus: true, landUseAreas: true, features: true, photos: true, feedback: true } });
  res.json({ farm: { ...updated!, overview: buildOverview(updated!) } });
});

router.post('/:id/boundary', async (req, res) => {
  const { id } = req.params;
  const body = SaveBoundarySchema.parse(req.body);
  const user = (req as any).user as { userId: string; role: string };

  const farm = await prisma.farm.findUnique({ where: { id } });
  if (!farm) {
    res.status(404).json({ error: 'Farm not found', code: 'NOT_FOUND', details: null });
    return;
  }
  if (user.role !== 'staff' && user.role !== 'admin' && farm.farmerId !== user.userId) {
    res.status(403).json({ error: 'Forbidden', code: 'FORBIDDEN', details: null });
    return;
  }

  const updated = await prisma.farm.update({
    where: { id },
    data: {
      boundaryGeojson: body.geojson,
      totalAcres: body.total_acres ?? null,
      totalSqFt: body.total_sq_ft ?? null,
      estimatedSize: body.estimated_size ?? false,
      centerLat: body.center_lat ?? null,
      centerLng: body.center_lng ?? null,
      mapped: true,
    },
  });
  res.json({ farm: { ...updated, overview: buildOverview(updated) } });
});

router.post('/:id/areas', async (req, res) => {
  const { id } = req.params;
  const body = SaveAreasSchema.parse(req.body);
  const user = (req as any).user as { userId: string; role: string };

  const farm = await prisma.farm.findUnique({ where: { id } });
  if (!farm) {
    res.status(404).json({ error: 'Farm not found', code: 'NOT_FOUND', details: null });
    return;
  }
  if (user.role !== 'staff' && user.role !== 'admin' && farm.farmerId !== user.userId) {
    res.status(403).json({ error: 'Forbidden', code: 'FORBIDDEN', details: null });
    return;
  }

  await prisma.landUseArea.deleteMany({ where: { farmId: id } });
  const areas = await prisma.landUseArea.createMany({
    data: body.areas.map((a: any) => ({ farmId: id, type: a.type, areaSqFt: a.area_sq_ft, geojson: a.geojson })),
  });

  const updated = await prisma.farm.findUnique({ where: { id }, include: { landUseAreas: true } });
  const totalMapped = body.areas.reduce((sum: any, a: any) => sum + a.area_sq_ft, 0);
  res.json({ areas: body.areas, total_mapped_sq_ft: totalMapped });
});

router.post('/:id/features', async (req, res) => {
  const { id } = req.params;
  const body = SaveFeaturesSchema.parse(req.body);
  const user = (req as any).user as { userId: string; role: string };

  const farm = await prisma.farm.findUnique({ where: { id } });
  if (!farm) {
    res.status(404).json({ error: 'Farm not found', code: 'NOT_FOUND', details: null });
    return;
  }
  if (user.role !== 'staff' && user.role !== 'admin' && farm.farmerId !== user.userId) {
    res.status(403).json({ error: 'Forbidden', code: 'FORBIDDEN', details: null });
    return;
  }

  const features = await prisma.farmFeature.createMany({
    data: body.features.map((f: any) => ({
      farmId: id,
      type: f.type,
      subType: f.sub_type ?? null,
      location: f.location,
      description: f.description ?? null,
      status: f.status ?? 'farmer_reported',
      photoUrl: f.photo_url ?? null,
    })),
  });
  res.json({ features: body.features });
});

router.post('/:id/photos', async (req, res) => {
  const { id } = req.params;
  const body = InitiatePhotoSchema.parse(req.body);
  const s3Key = `farms/${id}/${Date.now()}_${body.filename.replace(/\s+/g, '_')}`;
  const uploadUrl = `${process.env.S3_UPLOAD_ENDPOINT || ''}/uploads/${s3Key}`;
  res.json({ upload_url: uploadUrl, s3_key: s3Key, photo_url: null });
});

export const farmsRouter = router;
export { buildOverview };

function buildOverview(farm: any) {
  const areas = farm.landUseAreas || [];
  const totalMapped = areas.reduce((sum: number, a: any) => sum + (Number(a.areaSqFt) || 0), 0);
  const byType: Record<string, { area_sq_ft: number; percent_of_mapped: number }> = {};
  for (const a of areas) {
    const t = a.type;
    if (!byType[t]) byType[t] = { area_sq_ft: 0, percent_of_mapped: 0 };
    byType[t].area_sq_ft += Number(a.areaSqFt) || 0;
  }
  for (const t of Object.keys(byType)) {
    byType[t].percent_of_mapped = totalMapped > 0 ? (byType[t].area_sq_ft / totalMapped) * 100 : 0;
  }
  const getPct = (t: string) => (byType[t] ? Math.round(byType[t].percent_of_mapped * 10) / 10 : 0);

  return {
    farm: { id: farm.id, name: farm.farmName, island: farm.island, settlement: farm.settlement },
    map: {
      boundary_geojson: farm.boundaryGeojson,
      center_lat: farm.centerLat,
      center_lng: farm.centerLng,
      total_acres: farm.totalAcres,
      total_sq_ft: farm.totalSqFt,
    },
    land_use: {
      total_mapped_sq_ft: totalMapped,
      areas: Object.entries(byType).map(([type, v]) => ({ type, area_sq_ft: v.area_sq_ft, percent_of_mapped: Math.round(v.percent_of_mapped * 10) / 10 })),
      percent_cultivated: getPct('cultivated'),
      percent_unused_potential: getPct('unused_potential'),
      percent_limited_unusable: getPct('limited_unusable'),
      percent_infrastructure: getPct('infrastructure'),
      percent_unclassified: getPct('unclassified'),
    },
    production: {
      status: farm.productionStatus?.status ?? null,
      goal: farm.goals?.[0]?.type ?? null,
      goal_description: farm.goals?.[0]?.description ?? null,
    },
    resources: {
      water_source: farm.resources?.waterSource ?? null,
      water_reliability: farm.resources?.waterReliability ?? null,
      water_storage: farm.resources?.waterStorage ?? null,
      electricity: farm.resources?.electricity ?? null,
      soil_conditions: farm.resources?.soilConditions ?? null,
      land_prep_method: farm.resources?.landPrepMethod ?? null,
      equipment_access: farm.resources?.equipmentAccess ?? null,
    },
    challenges: (farm.challenges || []).map((c: any) => ({ constraint: c.constraint, urgent_need: c.urgentNeed, barrier: c.barrier })),
    urgent_need: (farm.challenges || [])[0]?.urgentNeed ?? null,
    features: (farm.features || []).map((f: any) => ({ type: f.type, sub_type: f.subType, status: f.status, description: f.description })),
    generated_at: new Date().toISOString(),
  };
}
