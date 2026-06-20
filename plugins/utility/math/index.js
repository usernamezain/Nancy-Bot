// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — Mathematical Calculator
//  Evaluates mathematical expressions and displays formula guides.
// ─────────────────────────────────────────────────────────────────────────────

const { evaluate } = require("mathjs");

const FORMULAS = {
  "pythagoras": "a² + b² = c² (Right-angled triangle theorem)",
  "circle_area": "πr² (Area calculation of a circle)",
  "quadratic": "x = [-b ± √(b² - 4ac)] / 2a (Quadratic equations)",
  "circumference": "2πr (Circumference calculation of a circle)",
  "slope": "m = (y₂ - y₁) / (x₂ - x₁) (Slope formula of a straight line)",
  "density": "ρ = m / V (Density = Mass / Volume)",
  "speed": "s = d / t (Speed = Distance / Time)",
  "force": "F = m × a (Force = Mass × Acceleration)",
  "work": "W = F × d (Work = Force × Distance)",
  "power": "P = W / t (Power = Work / Time)"
};

module.exports = {
  name: "math",
  aliases: ["calc", "calculate"],
  category: "utility",
  description: "Evaluate complex mathematical expressions and show reference formulas.",
  usage: ".math <expression> or .math list",
  example: ".math 100 * (3.5 + 4) / 2",

  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,

  async execute(sock, msg, args, config, db, settings) {
    const { chatId, raw } = msg;
    const expression = args.join(" ").trim();

    if (!expression) {
      return sock.sendMessage(chatId, {
        text: `🔢 *Nancy Math Calculator*\n\n` +
              `*Usage:*\n` +
              `• \`${config.PREFIX}math <expression>\` (Calculates answer)\n` +
              `• \`${config.PREFIX}math list\` (Show math formula lists)\n\n` +
              `*Example:* \`${config.PREFIX}math 2 * (15 ^ 2) - 4\``
      }, { quoted: raw });
    }

    if (expression.toLowerCase() === "list" || expression.toLowerCase() === "formula") {
      let formulaText = "*乂 CURATED MATH FORMULAS 乂*\n\n";
      Object.entries(FORMULAS).forEach(([name, formula], index) => {
        formulaText += `${index + 1}. *${name.toUpperCase()}*\n   └ ${formula}\n\n`;
      });
      formulaText += `_Usage: ${config.PREFIX}math <expression>_`;
      return sock.sendMessage(chatId, { text: formulaText }, { quoted: raw });
    }

    // React to start calculating
    await sock.sendMessage(chatId, { react: { text: "🔢", key: raw.key } });

    try {
      const result = evaluate(expression);
      let responseText = 
        `*乂 MATH RESULT 乂*\n\n` +
        `📝 *Expression:* ${expression}\n` +
        `🎯 *Result:* *${result}*\n\n` +
        `— _Powered by ${config.BOT_NAME}_`;

      await sock.sendMessage(chatId, { text: responseText }, { quoted: raw });
      await sock.sendMessage(chatId, { react: { text: "✅", key: raw.key } });

    } catch (err) {
      console.error("Math evaluate failure:", err.message);
      await sock.sendMessage(chatId, { react: { text: "❌", key: raw.key } });
      await sock.sendMessage(chatId, { text: "❌ *Invalid Expression:* Please check mathematical syntax." }, { quoted: raw });
    }
  }
};
