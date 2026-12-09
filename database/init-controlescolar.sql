CREATE DATABASE IF NOT EXISTS controlescolarbd;
USE controlescolarbd;

CREATE TABLE IF NOT EXISTS alumnos (
    alu_id INT AUTO_INCREMENT PRIMARY KEY,
    alu_codigo VARCHAR(20) NOT NULL UNIQUE,
    alu_dni CHAR(8) NOT NULL UNIQUE,
    alu_nombres VARCHAR(100) NOT NULL,
    alu_apellidos VARCHAR(150) NOT NULL,
    alu_carrera VARCHAR(100) NOT NULL,
    alu_correo VARCHAR(150) NOT NULL,
    alu_fecha_ingreso TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO alumnos (alu_codigo, alu_dni, alu_nombres, alu_apellidos, alu_carrera, alu_correo)
VALUES ('ALU2026001', '71234567', 'Ana María', 'Torres Gómez', 'Computación e Informática', 'ana.torres@utp.edu.pe');