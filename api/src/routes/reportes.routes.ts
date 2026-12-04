import { Router } from 'express';
import type { ReportesController } from '../controllers/reportes.controller.js';
import { requireAuth, requireRole, type UserTokenResolver } from '../middlewares/auth.js';

export function createReportesRouter(
  controller: ReportesController,
  userResolver: UserTokenResolver,
): Router {
  const router = Router();
  router.get('/ventas', requireAuth(userResolver), requireRole('cooperativa'), controller.ventas);
  return router;
}
