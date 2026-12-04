import type { NextFunction, Request, Response } from 'express';
import { getAuthenticatedUser } from '../middlewares/auth.js';
import type { ReportesService } from '../services/reportes.service.js';
import { reporteVentasQuerySchema } from '../validations/reportes.schema.js';

export class ReportesController {
  private readonly service: ReportesService;

  constructor(service: ReportesService) {
    this.service = service;
  }

  ventas = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const usuario = getAuthenticatedUser(res);
      if (!usuario?.cooperativaId) {
        res.status(403).json({ error: 'No tenés permiso para consultar reportes de ventas' });
        return;
      }

      const parsed = reporteVentasQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        const mensaje = parsed.error.issues[0]?.message ?? 'Parámetros de reporte inválidos';
        res.status(400).json({ error: mensaje });
        return;
      }

      const reporte = await this.service.obtenerReporteVentas(
        usuario.cooperativaId,
        parsed.data.mes,
      );
      res.status(200).json(reporte);
    } catch (error) {
      next(error);
    }
  };
}
