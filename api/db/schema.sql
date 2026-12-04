-- Esquema MySQL para el catálogo de productos de Feria Andina
CREATE TABLE IF NOT EXISTS cooperativas (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  localidad VARCHAR(150) NOT NULL,
  activa TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS productos (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  cooperativa_id VARCHAR(64) NOT NULL,
  nombre VARCHAR(180) NOT NULL,
  precio_unitario DECIMAL(10, 2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_productos_cooperativa
    FOREIGN KEY (cooperativa_id) REFERENCES cooperativas(id),
  CONSTRAINT chk_productos_precio CHECK (precio_unitario >= 0),
  CONSTRAINT chk_productos_stock CHECK (stock >= 0),
  INDEX idx_productos_catalogo (cooperativa_id, activo, nombre, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
