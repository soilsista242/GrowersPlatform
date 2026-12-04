// packages/backend/src/__tests__/farmServiceOverview.test.ts
jest.mock('../lib/prisma', () => ({
  prisma: {},
}));

import { farmService } from '../services/farmService';

describe('farmService.buildOverview', () => {
  it('should compute land-use percentages correctly without double counting', () => {
    const farm = {
      id: 'farm-1',
      farmName: 'Test Farm',
      island: 'New Providence',
      settlement: 'Cable Beach',
      boundaryGeojson: null,
      centerLat: null,
      centerLng: null,
      totalAcres: 2.5,
      totalSqFt: 108900,
      mapped: true,
      landUseAreas: [
        { type: 'cultivated', areaSqFt: 50000 },
        { type: 'unused_potential', areaSqFt: 30000 },
        { type: 'infrastructure', areaSqFt: 5000 },
      ],
      productionStatus: { status: 'active' },
      goals: [{ type: 'expand', description: 'Grow more' }],
      resources: {
        waterSource: 'well',
        waterReliability: 'seasonal',
        waterStorage: '5000 gallons',
        electricity: true,
        soilConditions: 'sandy loam',
        landPrepMethod: 'manual',
        equipmentAccess: 'rent',
      },
      challenges: [{ constraint: 'water', urgentNeed: 'irrigation', barrier: 'cost' }],
      features: [],
    };

    const overview = farmService.buildOverview(farm);

    expect(overview.land_use.total_mapped_sq_ft).toBe(85000);
    expect(overview.land_use.percent_cultivated).toBeCloseTo(58.82, 1);
    expect(overview.land_use.percent_unused_potential).toBeCloseTo(35.29, 1);
    expect(overview.land_use.percent_infrastructure).toBeCloseTo(5.88, 1);
    expect(overview.land_use.percent_limited_unusable).toBe(0);
    expect(overview.land_use.percent_unclassified).toBe(0);

    // Percentages should sum to 100 (within rounding)
    const totalPct =
      overview.land_use.percent_cultivated +
      overview.land_use.percent_unused_potential +
      overview.land_use.percent_infrastructure +
      overview.land_use.percent_limited_unusable +
      overview.land_use.percent_unclassified;
    expect(totalPct).toBeCloseTo(100, 1);

    expect(overview.production.status).toBe('active');
    expect(overview.production.goal).toBe('expand');
    expect(overview.urgent_need).toBe('irrigation');
  });

  it('should handle unmapped farm with zero areas', () => {
    const farm = {
      id: 'farm-2',
      farmName: 'Unmapped Farm',
      island: 'Abaco',
      settlement: null,
      boundaryGeojson: null,
      centerLat: null,
      centerLng: null,
      totalAcres: null,
      totalSqFt: null,
      mapped: false,
      landUseAreas: [],
      productionStatus: { status: 'not_started' },
      goals: [],
      resources: {},
      challenges: [],
      features: [],
    };

    const overview = farmService.buildOverview(farm);

    expect(overview.land_use.total_mapped_sq_ft).toBe(0);
    expect(overview.land_use.percent_cultivated).toBe(0);
    expect(overview.land_use.percent_unclassified).toBe(0);
    expect(overview.map.total_acres).toBeNull();
  });

  it('should handle all land-use types including unclassified', () => {
    const farm = {
      id: 'farm-3',
      farmName: 'Mixed Farm',
      island: 'Grand Bahama',
      settlement: null,
      boundaryGeojson: null,
      centerLat: null,
      centerLng: null,
      totalAcres: 5.0,
      totalSqFt: 217800,
      mapped: true,
      landUseAreas: [
        { type: 'cultivated', areaSqFt: 40000 },
        { type: 'unused_potential', areaSqFt: 30000 },
        { type: 'limited_unusable', areaSqFt: 20000 },
        { type: 'infrastructure', areaSqFt: 10000 },
        { type: 'unclassified', areaSqFt: 5000 },
      ],
      productionStatus: { status: 'active' },
      goals: [{ type: 'start', description: null }],
      resources: {},
      challenges: [],
      features: [],
    };

    const overview = farmService.buildOverview(farm);

    expect(overview.land_use.total_mapped_sq_ft).toBe(105000);
    expect(overview.land_use.percent_cultivated).toBeCloseTo(38.10, 1);
    expect(overview.land_use.percent_unused_potential).toBeCloseTo(28.57, 1);
    expect(overview.land_use.percent_limited_unusable).toBeCloseTo(19.0, 1);
    expect(overview.land_use.percent_infrastructure).toBeCloseTo(9.52, 1);
    expect(overview.land_use.percent_unclassified).toBeCloseTo(4.76, 1);

    const totalPct =
      overview.land_use.percent_cultivated +
      overview.land_use.percent_unused_potential +
      overview.land_use.percent_limited_unusable +
      overview.land_use.percent_infrastructure +
      overview.land_use.percent_unclassified;
    expect(totalPct).toBeCloseTo(100, 1);
  });

  it('should compute overview when no challenges exist', () => {
    const farm = {
      id: 'farm-4',
      farmName: 'No Challenges',
      island: 'Eleuthera',
      settlement: null,
      boundaryGeojson: null,
      centerLat: null,
      centerLng: null,
      totalAcres: 1.0,
      totalSqFt: 43560,
      mapped: false,
      landUseAreas: [],
      productionStatus: null,
      goals: [],
      resources: {},
      challenges: [],
      features: [],
    };

    const overview = farmService.buildOverview(farm);

    expect(overview.challenges).toEqual([]);
    expect(overview.urgent_need).toBeNull();
    expect(overview.production.status).toBeNull();
    expect(overview.production.goal).toBeNull();
  });
});
