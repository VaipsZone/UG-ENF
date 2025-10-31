console.log("Hello World!")

import express from 'express';
import ejs from 'ejs';
import {dirname, join} from 'path';
import {fileURLToPath} from 'url';
// Importar rutas
import indexRoutes from './routes/index.js';

const app = express();
const __dirname = dirname(fileURLToPath(import.meta.url));
// Mostrar la diferencia entre las dos formas de concatenar rutas
console.log(__dirname, '/views');
console.log(join(__dirname, 'views'));
// CONFIGURACIÓN DE EJS
app.set('view engine', 'ejs');
app.set('views', join(__dirname, 'views'));
// Carpeta de archivos estaticos
app.use(express.static(join(__dirname, 'public')));
// ENRUTADOR
app.use(indexRoutes);

app.listen(3000);
console.log("Server is running on http://localhost:3000");