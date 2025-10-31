import { Router } from "express";
import { title } from "process";

const router = new Router();
// Configuración de EJS, es decir las rutas de las vistas
router.get('/', (req, res) => res.render('index', {title: 'Pagina de Inicio'}));
router.get('/about', (req, res) => res.render('about', {title: 'About Page'}));
router.get('/editar', (req,res) => res.render('editar', {title: 'Editar medicamento'}));
router.get('/admin', (req,res) => res.render('admin', {title: 'Administracion de medicamentos'}));




export default router;