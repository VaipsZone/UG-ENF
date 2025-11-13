import bcrypt from "bcrypt";
import jsonwebtoken from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

//const pass1 = "Test-Password123"
//const hashedPassword = await bcrypt.hash(pass1, 5);
//console.log(hashedPassword);

async function login (req, res) {
    const user = req.body.username;
    const password = req.body.password;

    if (!user || !password) {
        return res.status(400).json({ error: 'Se requiere que los campos sean llenados.' });
    }

    req.getConnection((err, conn) => {
        if (err) {
            console.error('Connection error:', err);
            return res.status(500).json({ error: 'DB connection error' });
        }
        const sql = 'CALL GET_USER_BY_USERNAME(?)';
        // Marcamos el callback como async
        conn.query(sql, [user], async (err, result) => {
            if (err) {
                console.error('Query error:', err);
                return res.status(500).json({ error: 'DB query error [TIMEOUT]' });
            }
            const userData = result[0][0];
            console.log(userData);
            if (!userData) {
                return res.status(400).json({ error: 'Credenciales inválidas.' });
            }
            // Aquí sí puedes usar await
            const passwordMatch = await bcrypt.compare(password, userData.U_Password);
            console.log(passwordMatch);
            if (!passwordMatch) {
                return res.status(400).json({ error: 'Credenciales inválidas.' });
            }
            ///return res.status(200).json({ message: 'Login exitoso', user: userData.U_User });
            const usernameT= userData.U_User
            const token = jsonwebtoken.sign(
                { user: usernameT},
                process.env.JWT_SECRET,
                { expiresIn: process.env.JWT_EXPIRATION });
            const cookieConfig = {
                expires: new Date(Date.now() + process.env.JWT_COOKIE_EXPIRES * 24 * 60 * 60 * 1000),
                path: '/'
            };
            res.cookie("jwt", token, cookieConfig);
            return res.send({status: 200, message: 'Login correcto', redirect: '/home'});
        });
    });
}


async function register (req, res) {
    console.log(req.body);
    const { username, password, email } = req.body;
    if (!username || !password || !email) {
        return res.status(400).json({ error: 'Se requiere que los campos sean llenados.' });
    }
    // AQUI IRIA COMPROBACION SI EL USUARIO YA EXISTE
    const salt= bcrypt.genSalt(5);
    const hashedPassword = await bcrypt.hash(password, salt);
    // AQUI IRIA EL CODIGO PARA GUARDAR EL USUARIO EN LA BASE DE DATOS
    try {
        res.status(201).json({ message: 'Usuario registrado exitosamente.' });
        req.getConnection()((err, conn) => {
            if(err) {
                console.error('Connection error:', err);
                return res.status(500).json({ error: 'DB connection error' });
            }
            const data = [username, hashedPassword, email];
            conn.query('CALL INS_USER( ?, ?, ? )', data, (err, result) => {
                if (err) {
                    console.error('Query error:', err);
                    return res.status(500).json({ error: 'DB query error' });
                }
                res.status(201).json({ message: 'Usuario registrado exitosamente.' });
            });
        });
    } catch (error) {
        res.status(500).json({ error: 'Error al registrar el usuario.' });
    }
}

export const methods = {
    login,
    register
};