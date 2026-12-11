import { z } from 'zod';
import { TECNICAS_PRODUCTO, type TecnicaProducto } from '../models/producto.types.js';

const TECNICAS_SET: ReadonlySet<string> = new Set(TECNICAS_PRODUCTO);

export const tecnicaProductoSchema = z.enum(TECNICAS_PRODUCTO, {
  errorMap: () => ({ message: 'Técnica inválida' }),
});

const paginaSchema = z
  .union([z.undefined(), z.string()])
  .transform((value) => (value === undefined ? '1' : value.trim()))
  .refine((value) => /^[1-9]\d*$/.test(value), {
    message: 'pagina debe ser un número entero mayor o igual a 1',
  })
  .transform((value) => Number.parseInt(value, 10));

const tecnicaQuerySchema = z
  .union([z.undefined(), z.string()], {
    errorMap: () => ({ message: 'Técnica inválida' }),
  })
  .transform((value) => (value === undefined ? undefined : value.trim().toLowerCase()))
  .refine((value): value is TecnicaProducto | undefined => {
    if (value === undefined) {
      return true;
    }
    return TECNICAS_SET.has(value);
  }, 'Técnica inválida');

export const listarProductosQuerySchema = z.object({
  cooperativaId: z
    .string({
      required_error: 'cooperativaId es obligatorio',
      invalid_type_error: 'cooperativaId debe ser un texto válido',
    })
    .trim()
    .min(1, 'cooperativaId es obligatorio'),
  pagina: paginaSchema,
  tecnica: tecnicaQuerySchema,
});

export const productoIdParamsSchema = z.object({
  id: z.string().trim().min(1, 'ID de producto inválido'),
});

export const crearProductoBodySchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre del producto es obligatorio' })
    .trim()
    .min(1, 'El nombre del producto es obligatorio')
    .max(180, 'El nombre del producto supera los 180 caracteres'),
  precio: z
    .number({
      required_error: 'El precio es obligatorio',
      invalid_type_error: 'Precio inválido',
    })
    .finite('Precio inválido')
    .min(0, 'Precio inválido'),
  stock: z
    .number({
      required_error: 'El stock es obligatorio',
      invalid_type_error: 'Stock inválido',
    })
    .int('Stock inválido')
    .min(0, 'Stock inválido'),
  tecnica: tecnicaProductoSchema.default('otros'),
});

export const actualizarProductoBodySchema = z
  .object({
    nombre: z
      .string({ invalid_type_error: 'El nombre del producto es inválido' })
      .trim()
      .min(1, 'El nombre del producto es obligatorio')
      .max(180, 'El nombre del producto supera los 180 caracteres')
      .optional(),
    precio: z
      .number({ invalid_type_error: 'Precio inválido' })
      .finite('Precio inválido')
      .min(0, 'Precio inválido')
      .optional(),
    stock: z
      .number({ invalid_type_error: 'Stock inválido' })
      .int('Stock inválido')
      .min(0, 'Stock inválido')
      .optional(),
    tecnica: tecnicaProductoSchema.optional(),
  })
  .refine(
    (data) =>
      data.nombre !== undefined ||
      data.precio !== undefined ||
      data.stock !== undefined ||
      data.tecnica !== undefined,
    'Debés enviar al menos un campo para actualizar',
  );

export type ListarProductosQuery = z.infer<typeof listarProductosQuerySchema>;
export type CrearProductoInput = z.infer<typeof crearProductoBodySchema>;
export type ActualizarProductoInput = z.infer<typeof actualizarProductoBodySchema>;
