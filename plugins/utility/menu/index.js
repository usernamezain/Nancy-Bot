// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — Menu
//  Dynamically compiles and displays categorized commands.
// ─────────────────────────────────────────────────────────────────────────────

const { plugins } = require("../../../core/PluginLoader");

module.exports = {
  name: "menu",
  aliases: ["commands", "menuall"],
  category: "utility",
  description: "Displays the complete categorized command menu.",
  usage: ".menu",
  example: ".menu",

  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,

  async execute(sock, msg, args, config, db, settings) {
    const { chatId } = msg;

    await sock.sendMessage(chatId, { react: { text: "⏳", key: msg.raw.key } });

    // Group unique plugins by category
    const categories = {};
    
    plugins.forEach((plugin) => {
      // Group by category, make sure category exists
      const cat = plugin.category ? plugin.category.toLowerCase() : "other";
      if (!categories[cat]) {
        categories[cat] = new Map(); // name -> aliases
      }
      if (!categories[cat].has(plugin.name)) {
        categories[cat].set(plugin.name, plugin.aliases || []);
      }
    });

    let menuText = `╭─── *${config.BOT_NAME} MENU* ───╮\n│\n`;

    // Built-in basic commands (if not already handled in dynamic plugins)
    menuText += `│ 📁 *UTILITY:*\n`;
    menuText += `│ 🤖 *.menu* / *.help*\n`;
    menuText += `│ ⚡ *.ping*\n`;
    menuText += `│ 🕒 *.runtime*\n`;
    
    // Add dynamic plugin categories
    for (const cat in categories) {
      // Don't duplicate utility listings since we hardcode standard ones above
      if (cat === "utility") continue;
      
      menuText += `│\n│ 📁 *${cat.toUpperCase()}:*\n`;
      categories[cat].forEach((aliases, name) => {
        const aliasStr = aliases.length > 0 ? ` [${aliases.join(", ")}]` : "";
        menuText += `│ 🛠️ *.${name}${aliasStr}*\n`;
      });
    }

    menuText += `│\n╰────────────────────────╯\n\n`;
    menuText += `— _Powered by Mughal Dev_`;

    await sock.sendMessage(chatId, { text: menuText }, { quoted: msg.raw });

    await sock.sendMessage(chatId, { react: { text: "✅", key: msg.raw.key } });
  }
};
