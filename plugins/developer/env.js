// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Environment Config Editor (.env)
//  Reads or writes values inside Nancy's local .env file.
//  Owner only.
//  Commands: .env, .environment, .config
// ─────────────────────────────────────────────────────────────────────────────

const fs = require("fs-extra");
const path = require("path");

const envPath = path.join(process.cwd(), ".env");

// Helper to parse .env file into key-value map
async function readEnv() {
  if (!fs.existsSync(envPath)) return {};
  const content = await fs.readFile(envPath, "utf8");
  const env = {};
  content.split(/\r?\n/).forEach(line => {
    const cleanLine = line.trim();
    if (!cleanLine || cleanLine.startsWith("#")) return;
    const idx = cleanLine.indexOf("=");
    if (idx === -1) return;
    const key = cleanLine.slice(0, idx).trim();
    const val = cleanLine.slice(idx + 1).trim().replace(/^['"]|['"]$/g, "");
    env[key] = val;
  });
  return env;
}

// Helper to write key-value map back to .env file
async function writeEnv(env) {
  let content = "";
  for (const [key, val] of Object.entries(env)) {
    content += `${key}=${val}\n`;
  }
  await fs.writeFile(envPath, content, "utf8");
}

module.exports = {
  name: "env",
  aliases: ["environment", "config"],
  category: "developer",
  description: "Read or write environment variables in the local .env file.",
  usage: ".env [get <key> | set <key> <value>]",
  example: ".env set PORT 5000",
  ownerOnly: true,

  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;

    if (args.length === 0) {
      return sock.sendMessage(from, {
        text: `⚙️ *Nancy Environment Config Editor*\n\n` +
              `• \`.env get <key>\` — Get a value\n` +
              `• \`.env set <key> <value>\` — Set a value\n\n` +
              `🔒 *Owner restricted.* Updates are written instantly to disk and sync'd in memory.`
      }, { quoted: raw });
    }

    const action = args[0].toLowerCase();
    const key = args[1];

    if (!["get", "set"].includes(action)) {
      return sock.sendMessage(from, { text: "❌ Invalid action. Use: `.env get` or `.env set`." }, { quoted: raw });
    }

    if (!key) {
      return sock.sendMessage(from, { text: "⚠️ Please specify an environment key." }, { quoted: raw });
    }

    try {
      const env = await readEnv();

      if (action === "get") {
        const val = env[key] !== undefined ? env[key] : process.env[key];
        if (val === undefined) {
          return sock.sendMessage(from, { text: `❌ Key \`${key}\` is not defined in \`.env\` or environment.` }, { quoted: raw });
        }
        return sock.sendMessage(from, { text: `🔑 *Environment Config*\n\n• *Key:* \`${key}\`\n• *Value:* \`${val}\`` }, { quoted: raw });
      }

      if (action === "set") {
        const val = args.slice(2).join(" ").trim();
        if (!val) {
          return sock.sendMessage(from, { text: "⚠️ Please specify a value to set." }, { quoted: raw });
        }

        env[key] = val;
        await writeEnv(env);
        process.env[key] = val; // Synchronize instantly in current running process memory

        return sock.sendMessage(from, {
          text: `✅ *Environment Config Updated*\n\n• *Key:* \`${key}\`\n• *Value:* \`${val}\`\n\n_Restart the bot if updating critical boot parameters._`
        }, { quoted: raw });
      }

    } catch (err) {
      await sock.sendMessage(from, { text: `❌ Error editing configuration: ${err.message}` }, { quoted: raw });
    }
  }
};
