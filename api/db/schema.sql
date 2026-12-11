-- Esquema MySQL completo para el MVP de Feria Andina (RF1-RF5)
CREATE TABLE IF NOT EXISTS cooperativas (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  localidad VARCHAR(150) NOT NULL,
  activa TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS usuarios (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  email VARCHAR(180) NOT NULL UNIQUE,
  nombre VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  rol VARCHAR(32) NOT NULL,
  cooperativa_id VARCHAR(64) NULL,
  CONSTRAINT fk_usuarios_cooperativa
    FOREIGN KEY (cooperativa_id) REFERENCES cooperativas(id),
  CONSTRAINT chk_usuarios_rol CHECK (rol IN ('cooperativa', 'comprador'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
    FOREIGN KEY (cooperativa_id) REFERENCES cooperativas(id),
  CONSTRAINT chk_productos_precio CHECK (precio_unitario >= 0),
  CONSTRAINT chk_productos_stock CHECK (stock >= 0),
  CONSTRAINT chk_productos_tecnica
    CHECK (tecnica IN ('telar', 'tejido', 'ceramica', 'cesteria', 'alimentos', 'otros')),
  INDEX idx_productos_catalogo (cooperativa_id, activo, nombre, id),
  INDEX idx_productos_catalogo_tecnica (cooperativa_id, activo, tecnica, nombre, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pedidos (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  cooperativa_id VARCHAR(64) NOT NULL,
  comprador_id VARCHAR(64) NULL,
  estado VARCHAR(32) NOT NULL,
  total DECIMAL(12, 2) NOT NULL,
  creado_en VARCHAR(40) NOT NULL,
  actualizado_en VARCHAR(40) NOT NULL,
  CONSTRAINT fk_pedidos_cooperativa
    FOREIGN KEY (cooperativa_id) REFERENCES cooperativas(id),
  CONSTRAINT fk_pedidos_comprador
    FOREIGN KEY (comprador_id) REFERENCES usuarios(id),
  CONSTRAINT chk_pedidos_total CHECK (total >= 0),
  INDEX idx_pedidos_cooperativa_fecha (cooperativa_id, creado_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
    FOREIGN KEY (producto_id) REFERENCES productos(id),
  CONSTRAINT chk_pedido_items_cantidad CHECK (cantidad >= 1),
  CONSTRAINT chk_pedido_items_descuento CHECK (descuento >= 0 AND descuento <= 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
