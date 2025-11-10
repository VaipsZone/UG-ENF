import { Router } from "express";
import productController from '../controllers/productsController.js';

const router = new Router();
// Configuración de EJS, es decir las rutas de las vistas
router.get('/', (req, res) => res.render('index', {title: 'Pagina de Inicio'}));
router.get('/about', (req, res) => res.render('about', {title: 'About Page'}));
// RUTAS DEL CRUD
//router.get('/editar', (req,res) => res.render('editar', {title: 'Editar medicamento'}));
router.get('/inventario', productController.list);
router.post('/create', productController.create);
router.get('/delete/:id', productController.delete);
router.get('/editar/:id', productController.edit);
router.post('/update/:id', productController.update);

// Rutas para productos


export default router;