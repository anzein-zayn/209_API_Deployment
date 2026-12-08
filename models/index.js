'use strict';

const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');
const pg = require('pg');
const process = require('process');
const basename = path.basename(__filename);
const env = process.env.NODE_ENV || 'development';
const config = require(__dirname + '/../config/config.js')[env] || {};
const db = {};

let sequelize;

if (config.use_env_variable && process.env[config.use_env_variable]) {
  // Production (Vercel): koneksi memakai connection string dari env var.
  const url = new URL(process.env[config.use_env_variable]);

  url.searchParams.delete("sslmode");

  sequelize = new Sequelize(url.toString(), {
    ...config,
    dialect: "postgres",
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false
      }
    }
  });
} else {
  // Fallback ke DB_* agar module tidak crash saat env var production belum di-set.
  // Error koneksi akan ditangani saat request oleh auth/db middleware.
  if (config.use_env_variable) {
    console.error(`[DB] Environment variable ${config.use_env_variable} belum di-set, fallback ke DB_* variables.`);
  }

  sequelize = new Sequelize(
    config.database || process.env.DB_NAME,
    config.username || process.env.DB_USER,
    config.password || process.env.DB_PASS,
    {
      ...config,
      host: config.host || process.env.DB_HOST,
      port: config.port || process.env.DB_PORT || 5432,
      dialect: config.dialect || process.env.DB_DIALECT || "postgres",
      dialectOptions: config.use_env_variable
        ? { ssl: { require: true, rejectUnauthorized: false } }
        : config.dialectOptions
    }
  );
}

fs
  .readdirSync(__dirname)
  .filter(file => {
    return (
      file.indexOf('.') !== 0 &&
      file !== basename &&
      file.slice(-3) === '.js' &&
      file.indexOf('.test.js') === -1
    );
  })
  .forEach(file => {
    const model = require(path.join(__dirname, file))(sequelize, Sequelize.DataTypes);
    db[model.name] = model;
  });

Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;