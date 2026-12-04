// packages/backend/src/controllers/exportController.ts
import { Request, Response } from 'express';
import { z } from 'zod';
import { exportService } from '../services/exportService';
import { ExportSchema } from '@soilsista/shared';

export const exportController = {
  async exportFarms(req: Request, res: Response) {
    const { format, include_pii } = ExportSchema.parse({
      format: req.query.format,
      include_pii: req.query.include_pii,
    });
    const { format: fmt, rows } = await exportService.exportFarms(
      { format, include_pii },
      (req as any).user.userId,
    );

    if (fmt === 'csv') {
      const headers = Object.keys(rows[0] || {}).join(',');
      const csv = [
        headers,
        ...rows.map((r: any) => Object.values(r).map((v) => JSON.stringify(v)).join(',')),
      ].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=soilsista_farms.csv');
      res.send(csv);
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=soilsista_farms.json');
      res.json(rows);
    }
  },
};
