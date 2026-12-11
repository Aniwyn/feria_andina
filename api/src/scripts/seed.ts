import 'dotenv/config';
import { loadEnv } from '../config/env.js';
import { createMysqlClient } from '../db/mysql.js';
import { hashPassword } from '../utils/password.js';

/**
 * Carga datos de demostración idempotentes en MySQL local para recorrer el MVP en vivo.
 * Usuarios demo (solo desarrollo local):
 *  - Cooperativa Manos de la Quebrada: rosa@manosdelaquebrada.org / feria2026
 *  - Cooperativa Tejidos de la Puna:   carlos@tejidosdelapuna.org / feria2026
 *  - Comprador demo:                   comprador@feriaandina.org  / feria2026
 */
async function seed(): Promise<void> {
  const env = loadEnv();
  const handle = createMysqlClient(env);
  const exec = async (sql: string, params: readonly unknown[] = []): Promise<void> => {
    if (handle.client.execute) {
      await handle.client.execute(sql, params);
      return;
    }
    await handle.client.query(sql, params);
  };

  try {
    await exec(`
      CREATE TABLE IF NOT EXISTS cooperativas (
        id VARCHAR(64) NOT NULL PRIMARY KEY,
        nombre VARCHAR(150) NOT NULL,
        localidad VARCHAR(150) NOT NULL,
        activa TINYINT(1) NOT NULL DEFAULT 1
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await exec(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id VARCHAR(64) NOT NULL PRIMARY KEY,
        email VARCHAR(180) NOT NULL UNIQUE,
        nombre VARCHAR(150) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        rol VARCHAR(32) NOT NULL,
        cooperativa_id VARCHAR(64) NULL,
        CONSTRAINT fk_usuarios_cooperativa
          FOREIGN KEY (cooperativa_id) REFERENCES cooperativas(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await exec(`
      CREATE TABLE IF NOT EXISTS productos (
        id VARCHAR(64) NOT NULL PRIMARY KEY,
        cooperativa_id VARCHAR(64) NOT NULL,
        nombre VARCHAR(180) NOT NULL,
        precio_unitario DECIMAL(10, 2) NOT NULL,
        stock INT NOT NULL DEFAULT 0,
        tecnica VARCHAR(32) NOT NULL DEFAULT 'otros',
        activo TINYINT(1) NOT NULL DEFAULT 1,
        creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_productos_cooperativa
          FOREIGN KEY (cooperativa_id) REFERENCES cooperativas(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await exec(`
      CREATE TABLE IF NOT EXISTS pedidos (
        id VARCHAR(64) NOT NULL PRIMARY KEY,
        cooperativa_id VARCHAR(64) NOT NULL,
        comprador_id VARCHAR(64) NULL,
        estado VARCHAR(32) NOT NULL,
        total DECIMAL(12, 2) NOT NULL,
        creado_en VARCHAR(40) NOT NULL,
        actualizado_en VARCHAR(40) NOT NULL,
        CONSTRAINT fk_pedidos_cooperativa
          FOREIGN KEY (cooperativa_id) REFERENCES cooperativas(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await exec(`
      CREATE TABLE IF NOT EXISTS pedido_items (
        id VARCHAR(64) NOT NULL PRIMARY KEY,
        pedido_id VARCHAR(64) NOT NULL,
        producto_id VARCHAR(64) NOT NULL,
        cantidad INT NOT NULL,
        precio_unitario DECIMAL(10, 2) NOT NULL,
        descuento DECIMAL(5, 4) NOT NULL DEFAULT 0,
        CONSTRAINT fk_pedido_items_pedido
          FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
        CONSTRAINT fk_pedido_items_producto
          FOREIGN KEY (producto_id) REFERENCES productos(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Asegura columna comprador_id si la tabla pedidos existía desde M4
    const colComprador = await handle.client.query<Record<string, unknown>>(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'pedidos' AND COLUMN_NAME = 'comprador_id'`,
      [env.DB_NAME],
    );
    if (colComprador.length === 0) {
      await exec('ALTER TABLE pedidos ADD COLUMN comprador_id VARCHAR(64) NULL');
    }

    // Asegura columna tecnica si la tabla productos existía antes de v1.1.0
    const colTecnica = await handle.client.query<Record<string, unknown>>(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'productos' AND COLUMN_NAME = 'tecnica'`,
      [env.DB_NAME],
    );
    if (colTecnica.length === 0) {
      await exec("ALTER TABLE productos ADD COLUMN tecnica VARCHAR(32) NOT NULL DEFAULT 'otros'");
    }

    await exec(
      `INSERT IGNORE INTO cooperativas (id, nombre, localidad, activa) VALUES
        (?, ?, ?, 1),
        (?, ?, ?, 1)`,
      [
        'coop-quebrada',
        'Manos de la Quebrada',
        'Tilcara, Jujuy',
        'coop-puna',
        'Tejidos de la Puna',
        'Abra Pampa, Jujuy',
      ],
    );

    const passwordDemo = hashPassword('feria2026');
    await exec(
      `INSERT IGNORE INTO usuarios (id, email, nombre, password_hash, rol, cooperativa_id) VALUES
        (?, ?, ?, ?, 'cooperativa', ?),
        (?, ?, ?, ?, 'cooperativa', ?),
        (?, ?, ?, ?, 'comprador', NULL)`,
      [
        'usr-rosa',
        'rosa@manosdelaquebrada.org',
        'Rosa Vilte',
        passwordDemo,
        'coop-quebrada',
        'usr-carlos',
        'carlos@tejidosdelapuna.org',
        'Carlos Quispe',
        passwordDemo,
        'coop-puna',
        'usr-comprador',
        'comprador@feriaandina.org',
        'Lucía Compradora',
        passwordDemo,
      ],
    );

    await exec(
      `INSERT IGNORE INTO productos (id, cooperativa_id, nombre, precio_unitario, stock, tecnica, activo) VALUES
        ('prod-1', 'coop-quebrada', 'Poncho de llama', 45000.00, 6, 'telar', 1),
        ('prod-2', 'coop-quebrada', 'Quinoa orgánica 1kg', 4200.50, 15, 'alimentos', 1),
        ('prod-3', 'coop-quebrada', 'Miel de caña artesanal', 3800.00, 0, 'alimentos', 1),
        ('prod-4', 'coop-puna', 'Bufanda de alpaca', 18500.00, 8, 'tejido', 1),
        ('prod-5', 'coop-puna', 'Guantes tejidos a mano', 9200.00, 10, 'tejido', 1),
        ('prod-6', 'coop-quebrada', 'Vasija de barro cocido', 16500.00, 4, 'ceramica', 1),
        ('prod-7', 'coop-quebrada', 'Canasta de palma tejida', 11200.00, 7, 'cesteria', 1)`,
    );

    // Actualiza técnicas de productos demo ya existentes que quedaron con 'otros' tras la migración
    const tecnicasDemo: ReadonlyArray<readonly [string, string]> = [
      ['prod-1', 'telar'],
      ['prod-2', 'alimentos'],
      ['prod-3', 'alimentos'],
      ['prod-4', 'tejido'],
      ['prod-5', 'tejido'],
    ];
    for (const [id, tecnica] of tecnicasDemo) {
      await exec("UPDATE productos SET tecnica = ? WHERE id = ? AND tecnica = 'otros'", [
        tecnica,
        id,
      ]);
    }

    await exec(
      `INSERT IGNORE INTO pedidos (id, cooperativa_id, comprador_id, estado, total, creado_en, actualizado_en) VALUES
        ('ped-demo-nov', 'coop-quebrada', 'usr-comprador', 'entregado', 53401.00, '2026-11-18T14:20:00.000Z', '2026-11-19T10:00:00.000Z'),
        ('ped-demo-dic', 'coop-quebrada', 'usr-comprador', 'preparado', 45000.00, '2026-12-02T11:30:00.000Z', '2026-12-02T16:00:00.000Z')`,
    );

    await exec(
      `INSERT IGNORE INTO pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario, descuento) VALUES
        ('item-demo-1', 'ped-demo-nov', 'prod-1', 1, 45000.00, 0),
        ('item-demo-2', 'ped-demo-nov', 'prod-2', 2, 4200.50, 0),
        ('item-demo-3', 'ped-demo-dic', 'prod-1', 1, 45000.00, 0)`,
    );

    console.log('Seed de Feria Andina completado correctamente.');
  } finally {
    await handle.close();
  }
}

void seed();
