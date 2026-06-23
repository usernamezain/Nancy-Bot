// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Master Database (Sequelize + SQLite)
//  Manages registered users, approval statuses, and expirations.
// ─────────────────────────────────────────────────────────────────────────────

const { Sequelize, DataTypes } = require("sequelize");
const path = require("path");
const fs = require("fs-extra");

const config = require("../../config");

// Ensure the databases directory exists
const dbPath = path.resolve(config.MASTER_DB_PATH);
fs.ensureDirSync(path.dirname(dbPath));

const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: dbPath,
  logging: false, // Suppress console query logging
});

// User model definition
const User = sequelize.define("User", {
  phone: {
    type: DataTypes.STRING,
    primaryKey: true,
    allowNull: false,
    unique: true,
    validate: {
      isNumeric: true,
    },
  },
  status: {
    type: DataTypes.ENUM("pending", "active", "rejected", "banned"),
    defaultValue: "pending",
    allowNull: false,
  },
  accessType: {
    type: DataTypes.ENUM("free", "paid"),
    defaultValue: "free",
    allowNull: false,
  },
  pairedPhone: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  registeredAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    allowNull: false,
  },
  approvedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
});

// Message model definition
const Message = sequelize.define("Message", {
  msgId: {
    type: DataTypes.STRING,
    primaryKey: true,
    allowNull: false,
    unique: true,
  },
  chatId: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  sender: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  text: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  mediaType: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  mediaBuffer: {
    type: DataTypes.BLOB,
    allowNull: true,
  },
  timestamp: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
});

// Initialize database schema
async function initDatabase() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    // Safely add column if not exists in SQLite
    await sequelize.query("ALTER TABLE Users ADD COLUMN pairedPhone TEXT;").catch(() => {});
    console.log("\x1b[32m%s\x1b[0m", "[DATABASE] SQLite master database synced successfully.");
  } catch (err) {
    console.error("\x1b[31m[DATABASE] Sync failure:\x1b[0m", err.message);
  }
}

module.exports = {
  sequelize,
  User,
  Message,
  initDatabase,
};

