// db/db.js
const mysql = require('mysql2');

// Configuración de la conexión
const conexion = mysql.createConnection({
  host: 'localhost',       // Servidor local
  user: 'root',            // Usuario de MySQL
  password: 'Aleps',            // Escribe tu contraseña si tienes
  database: 'estructura_enfermeria' // Nombre de tu base
});

// Probar la conexión
conexion.connect(err => {
  if (err) {
    console.error('❌ Error al conectar con MySQL:', err);
  } else {
    console.log('✅ Conectado correctamente a MySQL');
  }
});

module.exports = conexion;