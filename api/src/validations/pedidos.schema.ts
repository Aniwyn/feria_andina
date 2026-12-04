import { z } from 'zod';

const itemPedidoSchema = z.object({
  productoId: z
    .string({ required_error: 'productoId es obligatorio' })
    .trim()
    .min(1, 'productoId es obligatorio'),
  cantidad: z
    .number({
      required_error: 'Cantidad inválida',
      invalid_type_error: 'Cantidad inválida',
    })
    .int('Cantidad inválida')
    .positive('Cantidad inválida'),
  descuento: z
    .number({ invalid_type_error: 'El descuento debe estar entre 0 y 1' })
    .finite('El descuento debe estar entre 0 y 1')
    .min(0, 'El descuento debe estar entre 0 y 1')
    .max(1, 'El descuento debe estar entre 0 y 1')
    .optional(),
});

export const crearPedidoBodySchema = z.object({
  cooperativaId: z
    .string({ required_error: 'cooperativaId es obligatorio' })
    .trim()
    .min(1, 'cooperativaId es obligatorio'),
  items: z
    .array(itemPedidoSchema, {
      required_error: 'El pedido no tiene productos',
      invalid_type_error: 'El pedido no tiene productos',
    })
    .min(1, 'El pedido no tiene productos')
    .max(50, 'El pedido supera el máximo de 50 productos')
    .refine(
      (items) => new Set(items.map((item) => item.productoId)).size === items.length,
      'No se permiten productos duplicados en el mismo pedido',
    ),
});

export const pedidoIdParamsSchema = z.object({
  id: z.string().trim().min(1, 'ID de pedido inválido'),
});

export const actualizarEstadoBodySchema = z.object({
  estado: z.enum(['pendiente', 'preparado', 'entregado', 'cancelado'], {
    errorMap: () => ({ message: 'Estado de pedido inválido' }),
  }),
});

export type CrearPedidoInput = z.infer<typeof crearPedidoBodySchema>;
export type ActualizarEstadoInput = z.infer<typeof actualizarEstadoBodySchema>;
