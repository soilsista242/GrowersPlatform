// packages/backend/src/services/farmService.ts
import { prisma } from '../lib/prisma';
import {
  CreateFarmSchema,
  SaveBoundarySchema,
  SaveAreasSchema,
  SaveFeaturesSchema,
  InitiatePhotoSchema,
} from '@soilsista/shared';

export const farmService = {
  async createFarm(userId: string, data: any) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        name: data.farmer_name ?? data.name ?? undefined,
        email: data.email ?? undefined,
        phone: data.phone ?? undefined,
        whatsappPref: data.whatsapp_pref ?? undefined,
        ageRange: data.age_range ?? undefined,
      },
    });

    const farm = await prisma.farm.create({
      data: {
        farmerId: userId,
        farmName: data.farm_name ?? null,
        island: data.island ?? null,
        settlement: data.settlement ?? null,
        producerType: data.producer_type ?? null,
        landAccess: data.land_access ?? null,
        estimatedSize: data.estimated_size ?? false,
        mapped: false,
      },
    });

    await prisma.resource.create({
      data: {
        farmId: farm.id,
        waterSource: data.water_source ?? null,
        waterReliability: data.water_reliability ?? null,
        waterStorage: data.water_storage ?? null,
        electricity: data.electricity ?? null,
        soilConditions: data.soil_conditions ?? null,
        landPrepMethod: data.land_prep_method ?? null,
        equipmentAccess: data.equipment_access ?? null,
      },
    });

    await prisma.productionStatus.create({
      data: { farmId: farm.id, status: data.production_status ?? null },
    });

    if (data.goal) {
      await prisma.goal.create({
        data: { farmId: farm.id, type: data.goal, description: data.goal_description ?? null },
      });
    }

    if (data.constraint) {
      await prisma.challenge.create({
        data: {
          farmId: farm.id,
          constraint: data.constraint,
          urgentNeed: data.urgent_need ?? null,
          barrier: data.barrier ?? null,
        },
      });
    }

    return this.getFarmById(farm.id, userId, false);
  },

  async getFarmById(id: string, userId: string, isStaff = false) {
    const farm = await prisma.farm.findUnique({
      where: { id },
      include: {
        goals: true,
        resources: true,
        challenges: true,
        productionStatus: true,
        landUseAreas: true,
        features: true,
        photos: true,
        feedback: true,
        followUps: { orderBy: { updatedAt: 'desc' }, take: 1 },
      },
    });
    if (!farm) {
      const err: any = new Error('Farm not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    if (!isStaff && farm.farmerId !== userId) {
      const err: any = new Error('Forbidden');
      err.code = 'FORBIDDEN';
      err.statusCode = 403;
      throw err;
    }
    return farm;
  },

  async updateFarm(id: string, userId: string, isStaff: boolean, data: any) {
    const farm = await prisma.farm.findUnique({ where: { id } });
    if (!farm) {
      const err: any = new Error('Farm not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    if (!isStaff && farm.farmerId !== userId) {
      const err: any = new Error('Forbidden');
      err.code = 'FORBIDDEN';
      err.statusCode = 403;
      throw err;
    }

    await prisma.farm.update({
      where: { id },
      data: {
        farmName: data.farm_name ?? undefined,
        island: data.island ?? undefined,
        settlement: data.settlement ?? undefined,
        producerType: data.producer_type ?? undefined,
        landAccess: data.land_access ?? undefined,
        estimatedSize: data.estimated_size ?? undefined,
      },
    });

    if (data.water_source !== undefined || data.electricity !== undefined) {
      await prisma.resource.upsert({
        where: { farmId: id },
        create: { farmId: id, waterSource: data.water_source ?? null, electricity: data.electricity ?? null },
        update: { waterSource: data.water_source ?? undefined, electricity: data.electricity ?? undefined },
      });
    }

    return this.getFarmById(id, userId, isStaff);
  },

  async saveBoundary(id: string, userId: string, isStaff: boolean, data: any) {
    const farm = await prisma.farm.findUnique({ where: { id } });
    if (!farm) {
      const err: any = new Error('Farm not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    if (!isStaff && farm.farmerId !== userId) {
      const err: any = new Error('Forbidden');
      err.code = 'FORBIDDEN';
      err.statusCode = 403;
      throw err;
    }

    const updated = await prisma.farm.update({
      where: { id },
      data: {
        boundaryGeojson: bodyGeoJson(data),
        totalAcres: bodyNumber(data.total_acres),
        totalSqFt: bodyNumber(data.total_sq_ft),
        estimatedSize: data.estimated_size ?? false,
        centerLat: bodyNumber(data.center_lat),
        centerLng: bodyNumber(data.center_lng),
        mapped: true,
      },
    });
    return updated;
  },

  async saveAreas(id: string, userId: string, isStaff: boolean, data: any) {
    const farm = await prisma.farm.findUnique({ where: { id } });
    if (!farm) {
      const err: any = new Error('Farm not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    if (!isStaff && farm.farmerId !== userId) {
      const err: any = new Error('Forbidden');
      err.code = 'FORBIDDEN';
      err.statusCode = 403;
      throw err;
    }

    await prisma.landUseArea.deleteMany({ where: { farmId: id } });
    await prisma.landUseArea.createMany({
      data: data.areas.map((a: any) => ({
        farmId: id,
        type: a.type,
        areaSqFt: bodyNumber(a.area_sq_ft),
        geojson: a.geojson,
      })),
    });

    const totalMapped = data.areas.reduce((sum: number, a: any) => sum + Number(a.area_sq_ft || 0), 0);
    const updated = await prisma.farm.findUnique({ where: { id }, include: { landUseAreas: true } });
    return { areas: data.areas, total_mapped_sq_ft: totalMapped };
  },

  async saveFeatures(id: string, userId: string, isStaff: boolean, data: any) {
    const farm = await prisma.farm.findUnique({ where: { id } });
    if (!farm) {
      const err: any = new Error('Farm not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    if (!isStaff && farm.farmerId !== userId) {
      const err: any = new Error('Forbidden');
      err.code = 'FORBIDDEN';
      err.statusCode = 403;
      throw err;
    }

    await prisma.farmFeature.createMany({
      data: data.features.map((f: any) => ({
        farmId: id,
        type: f.type,
        subType: f.sub_type ?? null,
        location: f.location,
        description: f.description ?? null,
        status: f.status ?? 'farmer_reported',
        photoUrl: f.photo_url ?? null,
      })),
    });
    return { features: data.features };
  },

  async initiatePhoto(id: string, userId: string, isStaff: boolean, data: any) {
    const farm = await prisma.farm.findUnique({ where: { id } });
    if (!farm) {
      const err: any = new Error('Farm not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    if (!isStaff && farm.farmerId !== userId) {
      const err: any = new Error('Forbidden');
      err.code = 'FORBIDDEN';
      err.statusCode = 403;
      throw err;
    }

    const s3Key = `farms/${id}/${Date.now()}_${String(data.filename).replace(/\s+/g, '_')}`;
    const uploadUrl = `${process.env.S3_UPLOAD_ENDPOINT || ''}/uploads/${s3Key}`;
    return { upload_url: uploadUrl, s3_key: s3Key, photo_url: null };
  },

  async registerPhoto(id: string, userId: string, isStaff: boolean, data: { s3_key: string; caption?: string | null }) {
    const farm = await prisma.farm.findUnique({ where: { id } });
    if (!farm) {
      const err: any = new Error('Farm not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    if (!isStaff && farm.farmerId !== userId) {
      const err: any = new Error('Forbidden');
      err.code = 'FORBIDDEN';
      err.statusCode = 403;
      throw err;
    }

    const photo = await prisma.farmPhoto.create({
      data: {
        farmId: id,
        s3Key: data.s3_key,
        url: `${process.env.S3_UPLOAD_ENDPOINT || ''}/uploads/${data.s3_key}`,
        caption: data.caption ?? null,
      },
    });
    return { photo: { id: photo.id, s3_key: photo.s3Key, url: photo.url, caption: photo.caption, uploaded_at: photo.uploadedAt } };
  },

  buildOverview(farm: any) {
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
        areas: Object.entries(byType).map(([type, v]) => ({
          type,
          area_sq_ft: v.area_sq_ft,
          percent_of_mapped: Math.round(v.percent_of_mapped * 10) / 10,
        })),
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
      challenges: (farm.challenges || []).map((c: any) => ({
        constraint: c.constraint,
        urgent_need: c.urgentNeed,
        barrier: c.barrier,
      })),
      urgent_need: (farm.challenges || [])[0]?.urgentNeed ?? null,
      features: (farm.features || []).map((f: any) => ({
        type: f.type,
        sub_type: f.subType,
        status: f.status,
        description: f.description,
      })),
      generated_at: new Date().toISOString(),
    };
  },
};

function bodyGeoJson(data: any): any {
  return data.geojson ?? null;
}

function bodyNumber(value: any): number | null {
  if (value === undefined || value === null) return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

export const farmOverviewMethods = {
  buildOverview(farm: any) {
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
        areas: Object.entries(byType).map(([type, v]) => ({
          type,
          area_sq_ft: v.area_sq_ft,
          percent_of_mapped: Math.round(v.percent_of_mapped * 10) / 10,
        })),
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
      challenges: (farm.challenges || []).map((c: any) => ({
        constraint: c.constraint,
        urgent_need: c.urgentNeed,
        barrier: c.barrier,
      })),
      urgent_need: (farm.challenges || [])[0]?.urgentNeed ?? null,
      features: (farm.features || []).map((f: any) => ({
        type: f.type,
        sub_type: f.subType,
        status: f.status,
        description: f.description,
      })),
      generated_at: new Date().toISOString(),
    };
  },

  buildNeeds(farm: any) {
    const challenges = farm.challenges || [];
    const followUp = farm.followUps?.[0];
    const primaryChallenge = challenges[0];

    const mainLimitations: string[] = [];
    if (primaryChallenge?.constraint) mainLimitations.push(primaryChallenge.constraint);
    if (primaryChallenge?.barrier) mainLimitations.push(primaryChallenge.barrier);
    const resources = farm.resources;
    const hasResources = resources && Object.keys(resources).length > 0;
    if (hasResources) {
      if (!resources.waterSource) mainLimitations.push('water_source');
      if (!resources.electricity) mainLimitations.push('electricity');
      if (!resources.soilConditions) mainLimitations.push('soil_conditions');
    }

    return {
      farm_id: farm.id,
      main_limitations: mainLimitations,
      immediate_need: primaryChallenge?.urgentNeed ?? null,
      underlying_barrier: primaryChallenge?.barrier ?? null,
      next_action: followUp?.nextAction ?? null,
      next_action_editable: true,
      follow_up_status: followUp?.status ?? null,
      staff_notes: followUp?.notes ?? null,
    };
  },
};
