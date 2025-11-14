#DROP TABLE ATENCION_PRODUCTO;
#DROP TABLE PRODUCTO_MEDICO;
#DROP TABLE RECIBE_ATENCION;
#DROP TABLE ENFERMERA;
#DROP TABLE PACIENTE;
#ALTER TABLE PRODUCTO_MEDICO AUTO_INCREMENT = 1;

CHARACTER SET utf8mb4
COLLATE utf8mb4_spanish_ci;
# =========================================
CREATE TABLE IF NOT EXISTS USERS(
	U_ID INT PRIMARY KEY AUTO_INCREMENT,
	U_EID INT,
	U_User varchar(30) NOT NULL,
	U_Password CHAR(60) NOT NULL,
	U_ImgPath VARCHAR(30) DEFAULT ("default-user.png") NOT NULL,
	
	FOREIGN KEY (U_EID) REFERENCES ENFERMERA(EnfermeraID)
);

CREATE TABLE IF NOT EXISTS PRODUCTOS_MEDICOS(
    ProductoID INT PRIMARY KEY AUTO_INCREMENT,
    Status int(1) DEFAULT 1 not null check (Status in (0,1,2)),
    Clasificacion VARCHAR(30),
    Presentacion VARCHAR(30),
    Sustancia_activa VARCHAR(100),
    Cantidad INT(10),
    No_pastillas INT(10),
    Sede VARCHAR(30),
    Fecha_caducidad DATE,
    Fecha_registro DATE
);
/*  MIGRACION A NUEVA TABLA
INSERT INTO PRODUCTOS_MEDICOS (ProductoID, Status, Clasificacion, Presentacion, 
Sustancia_activa, Cantidad, No_pastillas, Sede, Fecha_caducidad, Fecha_registro) SELECT ProductoID, Status, Clasificacion, Presentacion, 
Sustancia_activa, Cantidad, No_pastillas, Sede, Fecha_caducidad, Fecha_registro FROM PRODUCTO_MEDICO;
SELECT * FROM PRODUCTOS_MEDICOS;
DROP TABLE PRODUCTO_MEDICO_TEMP;
*/


CREATE TABLE IF NOT EXISTS ENFERMERA(
    EnfermeraID INT AUTO_INCREMENT PRIMARY KEY,
    Apellido_pat VARCHAR(30),
    Apellido_mat VARCHAR(30),
    Nombre VARCHAR(30),
    Telefono VARCHAR(10)
)
CHARACTER SET utf8mb4
COLLATE utf8mb4_spanish_ci;

CREATE TABLE IF NOT EXISTS PACIENTE(
    PacienteID INT AUTO_INCREMENT PRIMARY KEY,
    NUA INT(6),
    Nombre VARCHAR(30),
    Apellido_pat VARCHAR (30),
    Apellido_mat VARCHAR (30),
    Historia_clinica VARCHAR(80)
)
CHARACTER SET utf8mb4
COLLATE utf8mb4_spanish_ci;

CREATE TABLE IF NOT EXISTS RECIBE_ATENCION(
    AtencionID INT AUTO_INCREMENT PRIMARY KEY,
    Diagnostico VARCHAR(60),
    Tipo_atencion VARCHAR(50),
    Fecha_hora DATETIME,
    EnfermeraID INT,
    PacienteID INT,
    FOREIGN KEY (EnfermeraID) REFERENCES ENFERMERA(EnfermeraID),
    FOREIGN KEY (PacienteID) REFERENCES PACIENTE(PacienteID)
)
CHARACTER SET utf8mb4
COLLATE utf8mb4_spanish_ci;

CREATE TABLE IF NOT EXISTS ATENCION_PRODUCTO(
    Atencion_productoID INT AUTO_INCREMENT PRIMARY KEY,
    AtencionID INT,
    ProductoID INT,
    FOREIGN KEY (AtencionID) REFERENCES RECIBE_ATENCION(AtencionID),
    FOREIGN KEY (ProductoID) REFERENCES PRODUCTO_MEDICO(ProductoID)
)
CHARACTER SET utf8mb4
COLLATE utf8mb4_spanish_ci;

SHOW TABLES;

CREATE USER 'webclient'@'%' IDENTIFIED BY '[PASSWORD]';
GRANT EXECUTE ON PROCEDURE `UG-ENF`.`DEL_Product` TO 'webclient'@'%';
GRANT EXECUTE ON PROCEDURE `UG-ENF`.`EDIT_PRODUCT` TO 'webclient'@'%';
GRANT EXECUTE ON PROCEDURE `UG-ENF`.`INS_PRODUCT` TO 'webclient'@'%';
GRANT EXECUTE ON PROCEDURE `UG-ENF`.`SHOW_PRODUCTS` TO 'webclient'@'%';
GRANT EXECUTE ON PROCEDURE `UG-ENF`.`GET_PRODUCT` TO 'webclient'@'%';
GRANT EXECUTE ON PROCEDURE `UG-ENF`.`GET_USER_BY_USERNAME` TO 'webclient'@'%';
GRANT EXECUTE ON PROCEDURE `UG-ENF`.`GET_PRODUCT` TO 'webclient'@'%';
FLUSH PRIVILEGES;