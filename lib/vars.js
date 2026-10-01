const fs = require("fs-extra");
const path = require("path");
const { MasterSetting } = require("./db/master");
require("dotenv").config();

const envPath = path.resolve(__dirname, "../.env");

async function getVars() {
  const vars = {};
  // Load from process.env first
  Object.keys(process.env).forEach(key => {
    vars[key] = process.env[key];
  });

  // Load overrides from MasterSetting in SQLite
  try {
    const dbSettings = await MasterSetting.findAll();
    dbSettings.forEach(s => {
      vars[s.key.toUpperCase()] = s.value;
    });
  } catch (e) {
    console.error("[vars] Failed to fetch settings from master DB:", e.message);
  }
  return vars;
}

async function setVar(key, value) {
  key = key.toUpperCase();
  
  // Save in SQLite master DB
  try {
    await MasterSetting.upsert({ key, value });
  } catch (e) {
    console.error("[vars] Failed to upsert setting in master DB:", e.message);
  }

  // Update .env file for persistence across restarts
  updateEnvFile(key, value);

  // Update process.env for immediate effect
  process.env[key] = value;
}

async function delVar(key) {
  key = key.toUpperCase();
  try {
    await MasterSetting.destroy({ where: { key } });
  } catch (e) {
    console.error("[vars] Failed to destroy setting in master DB:", e.message);
  }

  removeEnvFile(key);
  delete process.env[key];
}

function updateEnvFile(key, value) {
  let content = "";
  if (fs.existsSync(envPath)) {
    content = fs.readFileSync(envPath, "utf8");
  }

  const lines = content.split("\n");
  let found = false;
  const newLines = lines.map(line => {
    if (line.trim().startsWith(`${key}=`)) {
      found = true;
      return `${key}=${value}`;
    }
    return line;
  });

  if (!found) {
    newLines.push(`${key}=${value}`);
  }

  fs.writeFileSync(envPath, newLines.join("\n").trim() + "\n");
}

function removeEnvFile(key) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  const lines = content.split("\n");
  const newLines = lines.filter(line => !line.trim().startsWith(`${key}=`));
  fs.writeFileSync(envPath, newLines.join("\n").trim() + "\n");
}

module.exports = {
  getVars,
  setVar,
  delVar
};
