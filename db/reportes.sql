

DROP TABLE IF EXISTS inventory_snapshot_header; 

/*Cabeceras de snapshot (un registro por captura)*/

CREATE TABLE IF NOT EXISTS inventory_snapshot_header (
  snapshot_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  snapshot_date DATETIME NOT NULL,
  period_type ENUM('monthly') NOT NULL,
  description VARCHAR(200),
  created_by VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
CHARACTER SET utf8mb4
COLLATE utf8mb4_spanish_ci;


DROP Table IF EXISTS inventory_snapshot_detail;

/*Detalle por producto dentro de cada snapshot*/

CREATE TABLE IF NOT EXISTS inventory_snapshot_detail (
  snapshot_detail_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  snapshot_id BIGINT NOT NULL,

  ProductoID INT NOT NULL,
  Clasificacion VARCHAR(30),
  Presentacion VARCHAR(30),
  Sustancia_activa VARCHAR(100),
  Cantidad INT(10),
  No_pastillas INT(10),
  Sede VARCHAR(30),
  Fecha_caducidad DATE,
  Fecha_registro DATE,
  Status TINYINT,
  FOREIGN KEY (snapshot_id) REFERENCES inventory_snapshot_header(snapshot_id),
  INDEX (snapshot_id, ProductoID),
  INDEX (ProductoID, Sede)
)
CHARACTER SET utf8mb4
COLLATE utf8mb4_spanish_ci;



/*Procedimiento para tomar la captura del estado del inventario*/

DELIMITER //
CREATE PROCEDURE sp_take_snapshot (
  IN in_snapshot_date DATETIME,
  IN in_period_type VARCHAR(20),
  IN in_description VARCHAR(200),
  IN in_created_by VARCHAR(50)
)
BEGIN
  DECLARE new_id BIGINT;
  INSERT INTO inventory_snapshot_header (snapshot_date, period_type, description, created_by)
  VALUES (in_snapshot_date, in_period_type, in_description, in_created_by);
  SET new_id = LAST_INSERT_ID();

  INSERT INTO inventory_snapshot_detail (snapshot_id, ProductoID, Clasificacion, Presentacion, Sustancia_activa,
                                         Cantidad, No_pastillas, Sede, Fecha_caducidad, Fecha_registro, Status)
  SELECT new_id, ProductoID, Clasificacion, Presentacion, Sustancia_activa, Cantidad,
            No_pastillas, Sede, Fecha_caducidad, Fecha_registro, Status
  FROM productos_medicos;
  
  -- Devolver el id del snapshot creado para que el llamador lo conozca
  SELECT new_id AS snapshot_id;
END;
//
DELIMITER ;




DROP PROCEDURE IF EXISTS sp_create_temp_snapshot;

/*Procedimiento para tomar una snapshot temporal*/

DELIMITER $$
CREATE PROCEDURE sp_create_temp_snapshot(
  IN p_description VARCHAR(200),
  IN p_created_by VARCHAR(50),
  IN p_delete_persistent TINYINT(1)
)
BEGIN
  DECLARE v_temp_snapshot_id BIGINT;

  -- Crear tablas temporales en la sesión actual (si no existen)
  CREATE TEMPORARY TABLE IF NOT EXISTS temp_inventory_snapshot_header LIKE inventory_snapshot_header;
  CREATE TEMPORARY TABLE IF NOT EXISTS temp_inventory_snapshot_detail LIKE inventory_snapshot_detail;

  -- Insertar directamente en la tabla temporal header un registro con la fecha actual
  INSERT INTO temp_inventory_snapshot_header (snapshot_date, period_type, description, created_by, created_at)
    VALUES (NOW(), 'monthly', p_description, p_created_by, CURRENT_TIMESTAMP);
  SET v_temp_snapshot_id = LAST_INSERT_ID();

  -- Insertar directamente en la tabla temporal detail los productos actuales
  INSERT INTO temp_inventory_snapshot_detail (snapshot_id, ProductoID, Clasificacion, Presentacion, Sustancia_activa,
                                              Cantidad, No_pastillas, Sede, Fecha_caducidad, Fecha_registro, Status)
    SELECT v_temp_snapshot_id, ProductoID, Clasificacion, Presentacion, Sustancia_activa,
           Cantidad, No_pastillas, Sede, Fecha_caducidad, Fecha_registro, Status
    FROM productos_medicos;

  -- Nota: por compatibilidad se mantiene el parámetro p_delete_persistent, pero
  -- en este procedimiento las tablas temporales se llenan directamente y no se
  -- crea un snapshot persistente.

  -- Devolver el id de la captura temporal (autoincrement de la tabla temporal)
  SELECT v_temp_snapshot_id AS temp_snapshot_id;
END$$
DELIMITER ;




DROP PROCEDURE IF EXISTS sp_drop_temp_snapshot;

/*Procedimiento para borrar la snapshot temporal*/

DELIMITER $$
CREATE PROCEDURE sp_drop_temp_snapshot()
BEGIN
  DROP TEMPORARY TABLE IF EXISTS temp_inventory_snapshot_detail;
  DROP TEMPORARY TABLE IF EXISTS temp_inventory_snapshot_header;
END$$
DELIMITER ;
