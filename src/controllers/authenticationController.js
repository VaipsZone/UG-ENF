import bcrypt from "bcrypt";


const saltRounds = 10;
const pass1 = "Test-Password123"
function HashPassword(password) {
    return bcrypt.hash(password, saltRounds);
};

async function login (req, res) {


};

async function register (req, res) {}

export const methods = {
    login,
    register
};