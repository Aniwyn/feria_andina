import { z } from 'zod';

const booleanEnvSchema = z
  .enum(['true', 'false'])
  .default('false')
  .transform((value) => value === 'true');

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  DB_HOST: z.string().trim().min(1).default('localhost'),
  DB_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
  DB_USER: z.string().trim().min(1, 'DB_USER es obligatorio'),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().trim().min(1).default('feria_andina'),
  DB_SSL: booleanEnvSchema,
  DB_ALLOW_PUBLIC_KEY_RETRIEVAL: booleanEnvSchema,
  AUTH_SECRET: z.string().trim().min(16, 'AUTH_SECRET debe tener al menos 16 caracteres').default('feria-andina-dev-secret-local'),
  COOPERATIVA_TOKENS: z.string().default(''),
});

export type AppEnv = z.infer<typeof envSchema>;

/**
 * Valida las variables de entorno requeridas al iniciar la aplicación.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const detalles = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuración de entorno inválida: ${detalles}`);
  }
  return parsed.data;
}
