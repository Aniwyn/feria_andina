import { z } from 'zod';

const paginaSchema = z
  .union([z.undefined(), z.string()])
  .transform((value) => (value === undefined ? '1' : value.trim()))
  .refine((value) => /^[1-9]\d*$/.test(value), {
    message: 'pagina debe ser un número entero mayor o igual a 1',
  })
  .transform((value) => Number.parseInt(value, 10));

export const listarProductosQuerySchema = z.object({
  cooperativaId: z
    .string({
      required_error: 'cooperativaId es obligatorio',
      invalid_type_error: 'cooperativaId debe ser un texto válido',
    })
    .trim()
    .min(1, 'cooperativaId es obligatorio'),
  pagina: paginaSchema,
});

export type ListarProductosQuery = z.infer<typeof listarProductosQuerySchema>;
