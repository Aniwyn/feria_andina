import { z } from 'zod';

export const loginBodySchema = z.object({
  email: z
    .string({ required_error: 'El email es obligatorio' })
    .trim()
    .toLowerCase()
    .email('Email inválido'),
  password: z
    .string({ required_error: 'La contraseña es obligatoria' })
    .min(1, 'La contraseña es obligatoria'),
});

export type LoginInput = z.infer<typeof loginBodySchema>;
