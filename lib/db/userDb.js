// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Per-User SQLite Database Factory
//  Dynamically spawns and caches Sequelize connections for isolated user DBs.
// ─────────────────────────────────────────────────────────────────────────────

const { Sequelize, DataTypes } = require("sequelize");
const path = require("path");
const fs = require("fs-extra");

const config = require("../../config");

// Cache of active database connections: phone -> Sequelize instance
const connections = new Map();

/**
 * Get the database connection and models for a specific user phone number
 * @param {string} phone 
 * @returns {Promise<{sequelize: Sequelize, UserSetting: any}>}
 */
async function getUserDb(phone) {
  if (connections.has(phone)) {
    return connections.get(phone);
  }

  const dbDir = path.resolve(config.USER_DATABASES_DIR);
  await fs.ensureDir(dbDir);
  const dbPath = path.join(dbDir, `${phone}.db`);

  const sequelize = new Sequelize({
    dialect: "sqlite",
    storage: dbPath,
    logging: false, // Suppress console query logging
  });

  // Define per-user settings table
  const UserSetting = sequelize.define("UserSetting", {
    key: {
      type: DataTypes.STRING,
      primaryKey: true,
      allowNull: false,
    },
    value: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  });

  await sequelize.authenticate();
  await sequelize.sync();

  const dbObject = { sequelize, UserSetting };
  connections.set(phone, dbObject);

  return dbObject;
}

/**
 * Close and clean connection from cache
 * @param {string} phone 
 */
async function closeUserDb(phone) {
  const dbObject = connections.get(phone);
  if (dbObject) {
    try {
      await dbObject.sequelize.close();
    } catch (e) {}
    connections.delete(phone);
  }
}

module.exports = {
  getUserDb,
  closeUserDb,
};
