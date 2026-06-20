// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Plugin Loader
//  Recursively scans the plugins directory and loads all plugin modules.
// ─────────────────────────────────────────────────────────────────────────────

const fs = require("fs-extra");
const path = require("path");

const plugins = new Map();
const pluginsDir = path.join(__dirname, "../plugins");

/**
 * Recursively load all plugin files under the target directory
 * @param {string} dir 
 */
async function loadPluginsFromDir(dir) {
  if (!fs.existsSync(dir)) return;
  const files = await fs.readdir(dir);

  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = await fs.stat(fullPath);

    if (stat.isDirectory()) {
      await loadPluginsFromDir(fullPath);
    } else if (file === "index.js" || (file.endsWith(".js") && !stat.isDirectory())) {
      try {
        // Clear require cache to allow dynamic reloading in the future
        delete require.cache[require.resolve(fullPath)];
        const pluginExport = require(fullPath);
        const pluginsArray = Array.isArray(pluginExport) ? pluginExport : [pluginExport];
        
        for (const plugin of pluginsArray) {
          if (plugin && plugin.name && typeof plugin.execute === "function") {
            plugins.set(plugin.name.toLowerCase(), plugin);
            
            // Set aliases
            if (Array.isArray(plugin.aliases)) {
              plugin.aliases.forEach((alias) => {
                plugins.set(alias.toLowerCase(), plugin);
              });
            }
            console.log(`[PLUGINS] Loaded plugin: ${plugin.name} (${plugin.category})`);
          }
        }
      } catch (err) {
        console.error(`[PLUGINS] Failed to load plugin at ${fullPath}:`, err.message);
      }
    }
  }
}

/**
 * Initialize and load all plugins
 */
async function loadAllPlugins() {
  plugins.clear();
  await fs.ensureDir(pluginsDir);
  await loadPluginsFromDir(pluginsDir);
  console.log(`[PLUGINS] Plugin loading complete. Total active commands/aliases: ${plugins.size}`);
}

module.exports = {
  plugins,
  loadAllPlugins
};
