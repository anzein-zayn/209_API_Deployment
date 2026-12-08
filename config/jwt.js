require("dotenv").config();

// Satu sumber kebenaran untuk JWT secret: login (sign) dan middleware (verify)
// harus memakai nilai yang sama.
module.exports = process.env.JWT_SECRET || "secret_key_praktikum";
