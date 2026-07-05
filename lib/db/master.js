// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Master Database (Supabase)
//  Drop-in replacement for the SQLite/Sequelize master.db.
//  Exports identical API: { User, Message, MasterSetting, BusinessCatalog,
//  AutoReply, PortfolioLink, initDatabase }
//  All other files require('./db/master') without any changes needed.
// ─────────────────────────────────────────────────────────────────────────────

const supabase = require("./supabase");

// ── Helper: throw on Supabase error ─────────────────────────────────────────
function check(res) {
  if (res.error) throw new Error(res.error.message);
  return res;
}

// ─────────────────────────────────────────────────────────────────────────────
//  USER MODEL
//  Maps to the `users` table in Supabase.
//  Mimics Sequelize Model with: findOne, findAll, findByPk, create, upsert,
//  count, save() on returned row objects.
// ─────────────────────────────────────────────────────────────────────────────

function wrapUser(row) {
  if (!row) return null;
  return {
    ...row,
    // Sequelize-compatible save()
    async save() {
      const { phone, ...fields } = this;
      // Convert camelCase back to snake_case for DB
      const update = {};
      if (fields.status      !== undefined) update.status       = fields.status;
      if (fields.accessType  !== undefined) update.access_type  = fields.accessType;
      if (fields.pairedPhone !== undefined) update.paired_phone = fields.pairedPhone;
      if (fields.approvedAt  !== undefined) update.approved_at  = fields.approvedAt;
      if (fields.expiresAt   !== undefined) update.expires_at   = fields.expiresAt;

      const res = await supabase.from("users").update(update).eq("phone", phone).select().single();
      check(res);
      Object.assign(this, mapUser(res.data));
    },
  };
}

function mapUser(row) {
  if (!row) return null;
  return {
    phone:        row.phone,
    status:       row.status,
    accessType:   row.access_type,
    pairedPhone:  row.paired_phone,
    registeredAt: row.registered_at,
    approvedAt:   row.approved_at,
    expiresAt:    row.expires_at,
  };
}

const User = {
  async findByPk(phone) {
    const res = await supabase.from("users").select("*").eq("phone", phone).maybeSingle();
    check(res);
    return res.data ? wrapUser(mapUser(res.data)) : null;
  },

  async findOne({ where }) {
    let query = supabase.from("users").select("*");

    // Handle Op.or equivalent: [{ phone: x }, { pairedPhone: y }]
    if (where) {
      // Sequelize Op.or passed as array
      const orConditions = where[Symbol.for("or")] || where["$or"];
      if (orConditions && Array.isArray(orConditions)) {
        // Build or filter: phone=x OR paired_phone=y
        const orParts = orConditions.map(cond => {
          if (cond.phone)       return `phone.eq.${cond.phone}`;
          if (cond.pairedPhone) return `paired_phone.eq.${cond.pairedPhone}`;
          return null;
        }).filter(Boolean);
        if (orParts.length) {
          query = query.or(orParts.join(","));
        }
      } else {
        // Simple equality conditions
        for (const [key, val] of Object.entries(where)) {
          const col = camelToSnake(key);
          query = query.eq(col, val);
        }
      }
    }

    const res = await query.limit(1).maybeSingle();
    check(res);
    return res.data ? wrapUser(mapUser(res.data)) : null;
  },

  async findAll({ where } = {}) {
    let query = supabase.from("users").select("*");

    if (where) {
      for (const [key, val] of Object.entries(where)) {
        if (key === "$or" || key === Symbol.for("or")) continue;

        const col = camelToSnake(key);

        if (val && typeof val === "object") {
          // Handle Sequelize Op comparisons
          const opLt    = val[Symbol.for("lt")]      || val["$lt"];
          const opBetween = val[Symbol.for("between")] || val["$between"];
          const isNull  = val[Symbol.for("is")]      === null || val["$is"] === null;

          if (opLt !== undefined) {
            query = query.lt(col, typeof opLt === "object" ? opLt.toISOString() : opLt);
          } else if (opBetween !== undefined) {
            query = query.gte(col, opBetween[0] instanceof Date ? opBetween[0].toISOString() : opBetween[0])
                         .lte(col, opBetween[1] instanceof Date ? opBetween[1].toISOString() : opBetween[1]);
          } else if (isNull) {
            query = query.is(col, null);
          }
        } else {
          query = query.eq(col, val);
        }
      }
    }

    const res = await query;
    check(res);
    return (res.data || []).map(r => wrapUser(mapUser(r)));
  },

  async create(data) {
    const row = {
      phone:        data.phone,
      status:       data.status       || "pending",
      access_type:  data.accessType   || "free",
      paired_phone: data.pairedPhone  || null,
      registered_at: data.registeredAt || new Date().toISOString(),
      approved_at:  data.approvedAt   ? new Date(data.approvedAt).toISOString() : null,
      expires_at:   data.expiresAt    ? new Date(data.expiresAt).toISOString()  : null,
    };

    const res = await supabase.from("users").insert(row).select().single();
    check(res);
    return wrapUser(mapUser(res.data));
  },

  async upsert(data) {
    const row = {
      phone:        data.phone,
      status:       data.status       || "pending",
      access_type:  data.accessType   || "free",
      paired_phone: data.pairedPhone  || null,
      approved_at:  data.approvedAt   ? new Date(data.approvedAt).toISOString() : null,
      expires_at:   data.expiresAt    ? new Date(data.expiresAt).toISOString()  : null,
    };
    const res = await supabase.from("users").upsert(row, { onConflict: "phone" }).select().single();
    check(res);
    return wrapUser(mapUser(res.data));
  },

  async count({ where } = {}) {
    let query = supabase.from("users").select("*", { count: "exact", head: true });
    if (where) {
      for (const [key, val] of Object.entries(where)) {
        if (typeof val !== "object") query = query.eq(camelToSnake(key), val);
      }
    }
    const res = await query;
    check(res);
    return res.count || 0;
  },

  async destroy({ where } = {}) {
    let query = supabase.from("users").delete();
    if (where) {
      for (const [key, val] of Object.entries(where)) {
        query = query.eq(camelToSnake(key), val);
      }
    }
    const res = await query;
    check(res);
  },
};

// ─────────────────────────────────────────────────────────────────────────────
//  MESSAGE MODEL
//  Maps to the `messages` table.
// ─────────────────────────────────────────────────────────────────────────────

function mapMessage(row) {
  if (!row) return null;
  return {
    msgId:      row.msg_id,
    chatId:     row.chat_id,
    sender:     row.sender,
    text:       row.text,
    mediaType:  row.media_type,
    mediaBuffer: row.media_buffer ? Buffer.from(row.media_buffer) : null,
    timestamp:  row.timestamp,
  };
}

const Message = {
  async findByPk(msgId) {
    const res = await supabase.from("messages").select("*").eq("msg_id", msgId).maybeSingle();
    check(res);
    return mapMessage(res.data);
  },

  async create(data) {
    // Try with media_buffer first; if column missing, retry without it
    const row = {
      msg_id:       data.msgId,
      chat_id:      data.chatId,
      sender:       data.sender,
      text:         data.text        || null,
      media_type:   data.mediaType   || null,
      media_buffer: data.mediaBuffer ? data.mediaBuffer.toString("base64") : null,
      timestamp:    data.timestamp,
    };

    let res = await supabase.from("messages").insert(row).select().single();

    // If media_buffer column doesn't exist yet, retry without it
    if (res.error && res.error.message && res.error.message.includes("media_buffer")) {
      const { media_buffer, ...rowWithout } = row;
      res = await supabase.from("messages").insert(rowWithout).select().single();
    }

    // Ignore duplicate key errors silently
    if (res.error && res.error.code !== "23505") throw new Error(res.error.message);
    return mapMessage(res.data || row);
  },

  async destroy({ where } = {}) {
    let query = supabase.from("messages").delete();
    if (where) {
      for (const [key, val] of Object.entries(where)) {
        if (val && typeof val === "object") {
          const opLt = val[Symbol.for("lt")] || val["$lt"];
          if (opLt !== undefined) {
            query = query.lt(camelToSnake(key), opLt);
          }
        } else {
          query = query.eq(camelToSnake(key), val);
        }
      }
    }
    const res = await query;
    if (res.error) console.warn("[Message.destroy] Non-fatal error:", res.error.message);
  },
};

// ─────────────────────────────────────────────────────────────────────────────
//  MASTER SETTING MODEL
//  Maps to the `master_settings` table. Key-value store.
// ─────────────────────────────────────────────────────────────────────────────

function wrapSetting(row) {
  if (!row) return null;
  return { key: row.key, value: row.value };
}

const MasterSetting = {
  async findByPk(key) {
    const res = await supabase.from("master_settings").select("*").eq("key", key).maybeSingle();
    check(res);
    return wrapSetting(res.data);
  },

  async upsert(data, options) {
    // data can be { key, value } or array
    const arr = Array.isArray(data) ? data : [data];
    const res = await supabase.from("master_settings").upsert(arr, { onConflict: "key" });
    check(res);
  },

  async create(data) {
    const res = await supabase.from("master_settings").insert(data).select().single();
    check(res);
    return wrapSetting(res.data);
  },

  async destroy({ where } = {}) {
    let query = supabase.from("master_settings").delete();
    if (where?.key) query = query.eq("key", where.key);
    const res = await query;
    check(res);
  },

  async findAll() {
    const res = await supabase.from("master_settings").select("*");
    check(res);
    return (res.data || []).map(wrapSetting);
  },
};

// ─────────────────────────────────────────────────────────────────────────────
//  BUSINESS CATALOG MODEL
//  Maps to the `business_catalog` table.
// ─────────────────────────────────────────────────────────────────────────────

const BusinessCatalog = {
  async findAll() {
    const res = await supabase.from("business_catalog").select("*").order("id");
    check(res);
    return res.data || [];
  },

  async create(data) {
    const res = await supabase.from("business_catalog").insert(data).select().single();
    check(res);
    return res.data;
  },

  async destroy({ where } = {}) {
    let query = supabase.from("business_catalog").delete();
    if (where?.id) query = query.eq("id", where.id);
    const res = await query;
    check(res);
  },
};

// ─────────────────────────────────────────────────────────────────────────────
//  AUTO REPLY MODEL
//  Maps to the `auto_replies` table.
// ─────────────────────────────────────────────────────────────────────────────

const AutoReply = {
  async findAll() {
    const res = await supabase.from("auto_replies").select("*");
    check(res);
    return res.data || [];
  },

  async findByPk(trigger) {
    const res = await supabase.from("auto_replies").select("*").eq("trigger", trigger).maybeSingle();
    check(res);
    return res.data;
  },

  async upsert(data, options) {
    const arr = Array.isArray(data) ? data : [data];
    const res = await supabase.from("auto_replies").upsert(arr, { onConflict: "trigger" });
    check(res);
  },

  async create(data) {
    const res = await supabase.from("auto_replies").insert(data).select().single();
    check(res);
    return res.data;
  },

  async destroy({ where } = {}) {
    let query = supabase.from("auto_replies").delete();
    if (where?.trigger) query = query.eq("trigger", where.trigger);
    const res = await query;
    check(res);
  },
};

// ─────────────────────────────────────────────────────────────────────────────
//  PORTFOLIO LINK MODEL
//  Maps to the `portfolio_links` table.
// ─────────────────────────────────────────────────────────────────────────────

const PortfolioLink = {
  async findAll() {
    const res = await supabase.from("portfolio_links").select("*").order("id");
    check(res);
    return res.data || [];
  },

  async create(data) {
    const res = await supabase.from("portfolio_links").insert(data).select().single();
    check(res);
    return res.data;
  },

  async destroy({ where } = {}) {
    let query = supabase.from("portfolio_links").delete();
    if (where?.id) query = query.eq("id", where.id);
    const res = await query;
    check(res);
  },
};

// ─────────────────────────────────────────────────────────────────────────────
//  initDatabase
//  Called once on startup — verifies Supabase connection is alive.
// ─────────────────────────────────────────────────────────────────────────────

async function initDatabase() {
  try {
    const res = await supabase.from("users").select("phone").limit(1);
    if (res.error) throw new Error(res.error.message);
    console.log("\x1b[32m%s\x1b[0m", "[DATABASE] Supabase connection verified ✅");
  } catch (err) {
    console.error("\x1b[31m[DATABASE] Supabase connection failed:\x1b[0m", err.message);
    // Don't crash the process — let it retry on next operation
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  Utility: convert camelCase → snake_case for column mapping
// ─────────────────────────────────────────────────────────────────────────────

function camelToSnake(str) {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

// sequelize-like Op shim (used by expiryChecker.js)
const Op = {
  lt:      Symbol.for("lt"),
  lte:     Symbol.for("lte"),
  gt:      Symbol.for("gt"),
  gte:     Symbol.for("gte"),
  between: Symbol.for("between"),
  or:      Symbol.for("or"),
  is:      Symbol.for("is"),
};

module.exports = {
  supabase,
  User,
  Message,
  MasterSetting,
  BusinessCatalog,
  AutoReply,
  PortfolioLink,
  initDatabase,
  Op,
  // Shim so any code doing `const { Op } = require('sequelize')` that
  // imports Op from master still works
  sequelize: { query: async () => [] }, // no-op shim for developer/db.js plugin
};
