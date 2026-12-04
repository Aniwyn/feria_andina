import { z } from 'zod';

export const reporteVentasQuerySchema = z.object({
  mes: z
    .string({ invalid_type_error: 'El parámetro mes debe tener formato YYYY-MM' })
    .trim()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'El parámetro mes debe tener formato YYYY-MM')
    .optional(),
});

export type ReporteVentasQuery = z.infer<typeof reporteVentasQuerySchema>;
