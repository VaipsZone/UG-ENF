import { Router } from "express";
import productController from '../controllers/productsController.js';
import {methods as authentication} from '../controllers/authenticationController.js';
import {methods as auth} from '../middlewares/authorization.js';


const router = new Router();
// Configuración de EJS, es decir las rutas de las vistas
router.get('/', (req, res) => res.redirect("/login"));
router.get('/login', (req, res) => res.render('login',{title: 'Login'}));
router.get('/home',auth.loggedOnly, (req, res) => res.render('index', {title: 'Pagina de Inicio'}));
router.get('/about',auth.loggedOnly, (req, res) => res.render('about', {title: 'About Page'}));
router.get('/reportes', auth.loggedOnly, (req, res) => {res.render('reportes', { title: 'Panel de Reportes' });});
// RUTAS DEL CRUD
//router.get('/editar', (req,res) => res.render('editar', {title: 'Editar medicamento'}));
router.get('/inventario', auth.loggedOnly, productController.list);
router.post('/create', auth.loggedOnly, productController.create);
router.get('/delete/:id', auth.loggedOnly,productController.delete);
router.get('/editar/:id', auth.loggedOnly,productController.edit);
router.post('/update/:id', auth.loggedOnly,productController.update);

// Rutas para productos

//API
router.post('/api/register', auth.adminOnly, authentication.register);
router.post('/api/login', authentication.login);
//
export default router;