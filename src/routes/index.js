import { Router } from "express";

const router = new Router();
// Configuración de EJS, es decir las rutas de las vistas
router.get('/', (req, res) => res.render('index', {title: 'Pagina de Inicio'}));
router.get('/about', (req, res) => res.render('about', {title: 'About Page'}));
router.get('/inventario', (req,res) => res.send('INVENTARIO'));
router.get('/editar', (req,res) => res.render('editar', {title: 'Editar medicamento'}));



export default router;