// packages/backend/src/__tests__/farmServiceOverview.test.ts
import { farmService } from '../services/farmService';
import { prisma } from '../lib/prisma';

jest.mock('../lib/prisma', () => ({
  prisma: {
    farm: { findUnique: jest.fn(), update: jest.fn() },
    user: { findUnique: jest.fn() },
    resource: { create: jest.fn(), upsert: jest.fn() },
    productionStatus: { create: jest.fn() },
    goal: { create: jest.fn() },
    challenge: { create: jest.fn() },
    landUseArea: { deleteMany: jest.fn(), createMany: jest.fn() },
    farmFeature: { createMany: jest.fn() },
  },
}));

describe('farmService.buildOverview', () => {
  const baseFarm: any = {
    id: 'farm-1',
    farmName: 'Green Acres',
    island: 'Grand Bahama',
    settlement: 'Freeport',
    boundaryGeojson: { type: 'Polygon', coordinates: [] },
    centerLat: 26.5,
    centerLng: -78.6,
    totalAcres: 5.0,
    totalSqFt: 217800,
    landUseAreas: [
      { type: 'cultivated', areaSqFt: 100000 },
      { type: 'unused_potential', areaSqFt: 50000 },
      { type: 'infrastructure', areaSqFt: 30000 },
    ],
    productionStatus: { status: 'planted' },
    goals: [{ type: 'commercial', description: 'Sell produce at market' }],
    resources: {
      waterSource: 'rainwater',
      waterReliability: 'seasonal',
      waterStorage: 'tank',
      electricity: 'solar',
      soilConditions: 'sandy',
      landPrepMethod: 'manual',
      equipmentAccess: 'tractor_rental',
    },
    challenges: [{ constraint: 'pests', urgentNeed: 'organic_pesticide', barrier: 'cost' }],
    features: [
      { type: 'irrigation', subType: 'drip', status: 'installed', description: 'Drip lines' },
    ],
    feedback: [],
    followUps: [],
  };

  it('calculates area percentages correctly', () => {
    const overview = farmService.buildOverview(baseFarm);

    expect(overview.land_use.total_mapped_sq_ft).toBe(180000);
    expect(overview.land_use.areas).toHaveLength(3);

    const cultivated = overview.land_use.areas.find((a: any) => a.type === 'cultivated')!;
    expect(cultivated.area_sq_ft).toBe(100000);
    expect(cultivated.percent_of_mapped).toBe(55.6);

    const unused = overview.land_use.areas.find((a: any) => a.type === 'unused_potential')!;
    expect(unused.area_sq_ft).toBe(50000);
    expect(unused.percent_of_mapped).toBe(27.8);
  });

  it('includes production status and goal', () => {
    const overview = farmService.buildOverview(baseFarm);

    expect(overview.production.status).toBe('planted');
    expect(overview.production.goal).toBe('commercial');
    expect(overview.production.goal_description).toBe('Sell produce at market');
  });

  it('includes resource details', () => {
    const overview = farmService.buildOverview(baseFarm);

    expect(overview.resources.water_source).toBe('rainwater');
    expect(overview.resources.electricity).toBe('solar');
    expect(overview.resources.soil_conditions).toBe('sandy');
  });

  it('includes challenges and urgent need', () => {
    const overview = farmService.buildOverview(baseFarm);

    expect(overview.challenges).toHaveLength(1);
    expect(overview.challenges[0].constraint).toBe('pests');
    expect(overview.urgent_need).toBe('organic_pesticide');
  });

  it('includes features', () => {
    const overview = farmService.buildOverview(baseFarm);

    expect(overview.features).toHaveLength(1);
    expect(overview.features[0].type).toBe('irrigation');
    expect(overview.features[0].status).toBe('installed');
  });

  it('handles empty land use areas', () => {
    const farm = { ...baseFarm, landUseAreas: [] };
    const overview = farmService.buildOverview(farm);

    expect(overview.land_use.total_mapped_sq_ft).toBe(0);
    expect(overview.land_use.areas).toHaveLength(0);
    expect(overview.land_use.percent_cultivated).toBe(0);
  });
});
