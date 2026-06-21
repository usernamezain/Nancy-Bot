// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Developer Tools
//  dns, github, npm, stackoverflow, httpstatus, compile (ownerOnly), whois
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");
const dns = require("node:dns").promises;
const util = require("util");
const { STATUS_CODES } = require("http");
const moment = require("moment-timezone");

// ── DNS Lookup ─────────────────────────────────────────────────────────────
const dnsPlugin = {
  name: "dns",
  category: "developer",
  description: "Lookup DNS records for a domain.",
  async execute(sock, m, args) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const domain = args[0];
    if (!domain) {
      return sock.sendMessage(from, {
        text: "*❌ Error:* No domain provided.\n\n*Usage:* `.dns <domain>`\n*Example:* `.dns google.com`"
      }, { quoted: raw });
    }

    try {
      await sock.sendMessage(from, { text: `🌐 Looking up DNS records for *${domain}*...` }, { quoted: raw });
      const results = {};
      try { results.A = await dns.resolve4(domain); } catch (e) {}
      try { results.AAAA = await dns.resolve6(domain); } catch (e) {}
      try { results.MX = await dns.resolveMx(domain); } catch (e) {}
      try { results.NS = await dns.resolveNs(domain); } catch (e) {}
      try { results.TXT = await dns.resolveTxt(domain); } catch (e) {}

      let output = `*DNS Records for ${domain}:*\n\n`;
      for (const [type, data] of Object.entries(results)) {
        if (data && data.length > 0) output += `*${type}:*\n${util.inspect(data)}\n\n`;
      }
      if (output === `*DNS Records for ${domain}:*\n\n`) output = `*❌ No DNS records found for ${domain}.*`;

      await sock.sendMessage(from, { text: output.trim() }, { quoted: raw });
    } catch (err) {
      await sock.sendMessage(from, { text: `*❌ DNS Lookup Failed:*\n${err.message}` }, { quoted: raw });
    }
  }
};

// ── GitHub User/Repo ──────────────────────────────────────────────────────
const githubPlugin = {
  name: "github",
  aliases: ["gh", "repo", "gitrepo"],
  category: "developer",
  description: "Search for a GitHub user or repository.",
  async execute(sock, m, args) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const query = args[0];
    if (!query) {
      return sock.sendMessage(from, {
        text: "🐙 *GitHub Search*\n\n*Usage:*\n• `.github <username>`\n• `.github <username>/<repo>`\n\n*Example:* `.github ZainMughal`"
      }, { quoted: raw });
    }

    try {
      await sock.sendMessage(from, { react: { text: "🔍", key: raw.key } });
      let text = "", imageUrl = "";

      if (query.includes("/")) {
        const { data } = await axios.get(`https://api.github.com/repos/${query}`);
        text = `*乂 GITHUB REPO 乂*\n\n`;
        text += `📛 *Name:* ${data.name}\n`;
        text += `⭐ *Stars:* ${data.stargazers_count.toLocaleString()}\n`;
        text += `🍴 *Forks:* ${data.forks_count.toLocaleString()}\n`;
        text += `🕒 *Created:* ${moment(data.created_at).format("DD/MM/YY")}\n`;
        text += `🔗 *URL:* ${data.html_url}`;
        imageUrl = data.owner.avatar_url;
      } else {
        const { data } = await axios.get(`https://api.github.com/users/${query}`);
        text = `*乂 GITHUB USER 乂*\n\n`;
        text += `👤 *Username:* ${data.login}\n`;
        text += `📛 *Name:* ${data.name || "N/A"}\n`;
        text += `📝 *Bio:* ${data.bio || "No bio."}\n`;
        text += `📦 *Public Repos:* ${data.public_repos}\n`;
        text += `👥 *Followers:* ${data.followers.toLocaleString()}\n`;
        text += `🔗 *Profile:* ${data.html_url}`;
        imageUrl = data.avatar_url;
      }

      await sock.sendMessage(from, { react: { text: "✅", key: raw.key } });
      if (imageUrl) {
        await sock.sendMessage(from, { image: { url: imageUrl }, caption: text }, { quoted: raw });
      } else {
        await sock.sendMessage(from, { text }, { quoted: raw });
      }
    } catch (error) {
      await sock.sendMessage(from, { react: { text: "❌", key: raw.key } });
      await sock.sendMessage(from, { text: `❌ ${query.includes("/") ? "Repository" : "User"} *${query}* not found.` }, { quoted: raw });
    }
  }
};

// ── NPM Package Search ────────────────────────────────────────────────────
const npmPlugin = {
  name: "npm",
  aliases: ["package", "npminfo"],
  category: "developer",
  description: "Search for a package on the NPM registry.",
  async execute(sock, m, args) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const packageName = args[0];
    if (!packageName) {
      return sock.sendMessage(from, {
        text: "📦 *NPM Package Search*\n\n*Usage:* `.npm <package_name>`\n*Example:* `.npm axios`"
      }, { quoted: raw });
    }

    try {
      await sock.sendMessage(from, { react: { text: "🔍", key: raw.key } });
      const { data } = await axios.get(`https://registry.npmjs.org/${packageName}`, { timeout: 15000 });
      const latestVersion = data["dist-tags"].latest;
      const versionInfo = data.versions[latestVersion];

      let text = `📦 *NPM: ${data.name}*\n\n`;
      text += `📝 *Description:* ${data.description || "N/A"}\n`;
      text += `🏷️ *Latest Version:* ${latestVersion}\n`;
      text += `👤 *Author:* ${data.author?.name || "Unknown"}\n`;
      text += `⚖️ *License:* ${data.license || "None"}\n`;
      text += `🔗 *Homepage:* ${data.homepage || "N/A"}\n\n`;
      text += `*Installation:*\n\`npm install ${data.name}\``;

      await sock.sendMessage(from, { react: { text: "✅", key: raw.key } });
      await sock.sendMessage(from, { text }, { quoted: raw });
    } catch (error) {
      await sock.sendMessage(from, { react: { text: "❌", key: raw.key } });
      await sock.sendMessage(from, { text: `❌ Package *${packageName}* not found.` }, { quoted: raw });
    }
  }
};

// ── StackOverflow Search ──────────────────────────────────────────────────
const stackPlugin = {
  name: "stackoverflow",
  aliases: ["sof", "stack"],
  category: "developer",
  description: "Search for coding solutions on StackOverflow.",
  async execute(sock, m, args) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const query = args.join(" ");
    if (!query) {
      return sock.sendMessage(from, {
        text: "👨‍💻 *StackOverflow Search*\n\n*Usage:* `.sof <query>`\n*Example:* `.sof javascript array filter`"
      }, { quoted: raw });
    }

    try {
      await sock.sendMessage(from, { react: { text: "⏳", key: raw.key } });
      const { data } = await axios.get("https://api.stackexchange.com/2.3/search/advanced", {
        params: { order: "desc", sort: "relevance", q: query, site: "stackoverflow", pagesize: 3 },
        timeout: 15000
      });

      if (!data.items || data.items.length === 0) {
        await sock.sendMessage(from, { react: { text: "❌", key: raw.key } });
        return sock.sendMessage(from, { text: `❌ No results found for "${query}".` }, { quoted: raw });
      }

      let text = `👨‍💻 *StackOverflow: "${query}"*\n\n`;
      data.items.forEach((item, index) => {
        const title = item.title.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
        text += `*${index + 1}. ${title}*\n`;
        text += `👀 Views: ${item.view_count} | ✅ Answered: ${item.is_answered ? "Yes" : "No"}\n`;
        text += `🔗 ${item.link}\n\n`;
      });

      await sock.sendMessage(from, { react: { text: "✅", key: raw.key } });
      await sock.sendMessage(from, { text: text.trim() }, { quoted: raw });
    } catch (error) {
      await sock.sendMessage(from, { react: { text: "❌", key: raw.key } });
      await sock.sendMessage(from, { text: "❌ Failed to search StackOverflow." }, { quoted: raw });
    }
  }
};

// ── HTTP Status Code ──────────────────────────────────────────────────────
const httpStatusPlugin = {
  name: "httpstatus",
  aliases: ["http", "statuscode"],
  category: "developer",
  description: "Get visual info for HTTP status codes.",
  async execute(sock, m, args) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const code = args[0];
    if (!code) {
      return sock.sendMessage(from, {
        text: "🌐 *HTTP Status Helper*\n\n*Usage:* `.http <code>`\n*Example:* `.http 404`"
      }, { quoted: raw });
    }

    try {
      const imageUrl = `https://http.cat/${code}.jpg`;
      const description = STATUS_CODES[code] || "Unknown Status";
      try {
        await axios.head(imageUrl, { timeout: 10000 });
      } catch (e) {
        return sock.sendMessage(from, { text: `❌ Invalid or unsupported HTTP status code: ${code}` }, { quoted: raw });
      }

      await sock.sendMessage(from, {
        image: { url: imageUrl },
        caption: `🌐 *HTTP ${code}: ${description}*`
      }, { quoted: raw });
    } catch (error) {
      await sock.sendMessage(from, { text: "❌ Failed to fetch status code info." }, { quoted: raw });
    }
  }
};

// ── JS Compiler/Eval (owner only) ────────────────────────────────────────
const compilePlugin = {
  name: "compile",
  aliases: ["run", "js", "eval"],
  category: "developer",
  ownerOnly: true,
  description: "Run JavaScript code and return the output. (Owner only)",
  async execute(sock, m, args) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const code = args.join(" ");
    if (!code) return sock.sendMessage(from, { text: "Please provide JavaScript code to run." }, { quoted: raw });

    let logs = [];
    const customConsole = {
      log: (...a) => logs.push(a.map(x => (typeof x === "object" ? util.inspect(x) : x)).join(" ")),
      error: (...a) => logs.push("ERROR: " + a.map(x => (typeof x === "object" ? util.inspect(x) : x)).join(" ")),
      warn: (...a) => logs.push("WARN: " + a.map(x => (typeof x === "object" ? util.inspect(x) : x)).join(" ")),
    };

    try {
      const context = { sock, m: raw, args, console: customConsole, require, process, fs: require("fs-extra"), path: require("path"), util, Buffer };
      const fn = new Function(...Object.keys(context), `return (async () => { ${code} })()`);
      const result = await fn(...Object.values(context));

      let finalOutput = "";
      if (logs.length > 0) finalOutput += `*Console:*\n${logs.join("\n")}\n\n`;
      if (result !== undefined) finalOutput += `*Result:*\n${util.inspect(result)}`;
      if (!finalOutput) finalOutput = "Executed successfully with no output.";

      await sock.sendMessage(from, { text: finalOutput }, { quoted: raw });
    } catch (err) {
      let msg = `*Error:*\n${err.stack || err.message}`;
      if (logs.length > 0) msg = `*Console (before error):*\n${logs.join("\n")}\n\n` + msg;
      await sock.sendMessage(from, { text: msg }, { quoted: raw });
    }
  }
};

module.exports = [dnsPlugin, githubPlugin, npmPlugin, stackPlugin, httpStatusPlugin, compilePlugin];
