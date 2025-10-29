USE estructura_enfermeria;

ALTER DATABASE estructura_enfermeria
CHARACTER SET utf8mb4
COLLATE utf8mb4_spanish_ci;

CREATE TABLE IF NOT EXISTS PRODUCTO_MEDICO(
    ProductoID INT AUTO_INCREMENT PRIMARY KEY,
    Nombre VARCHAR(30),
    Clasificacion VARCHAR(30),
    Presentacion VARCHAR(30),
    Sustancia_activa VARCHAR(50),
    Cantidad INT(10),
    No_pastillas INT(10),
    Sede VARCHAR(30),
    Fecha_caducidad DATE,
    Fecha_registro DATE
)
CHARACTER SET utf8mb4
COLLATE utf8mb4_spanish_ci;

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
