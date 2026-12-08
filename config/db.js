const db = require('../models');

async function connectToDatabase() {
    // Jangan panic/process.exit di serverless: biarkan caller yang menangani error
    // sehingga API bisa mengembalikan response JSON 500, bukan FUNCTION_INVOCATION_FAILED.
    await db.sequelize.authenticate();
    await db.sequelize.sync({ alter: true });
}

module.exports = connectToDatabase;
