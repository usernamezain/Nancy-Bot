// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Per-User Database (Supabase)
//  Replaces the per-user SQLite databases with Supabase tables.
//  All user data is stored in shared Supabase tables, keyed by phone number.
// ─────────────────────────────────────────────────────────────────────────────

const supabase = require("./supabase");

// Cache of per-user DB objects: phone -> dbObject
const connections = new Map();

function check(res) {
  if (res.error) throw new Error(res.error.message);
  return res;
}

/**
 * Get Supabase-backed user DB object for a specific phone number.
 * Returns { UserSetting, BusinessCatalog, AutoReply, PortfolioLink }
 * scoped to that user's phone number.
 * @param {string} phone 
 */
async function getUserDb(phone) {
  if (connections.has(phone)) {
    return connections.get(phone);
  }

  // UserSetting — scoped key-value store per user
  const UserSetting = {
    async findByPk(key) {
      const res = await supabase
        .from("user_settings")
        .select("*")
        .eq("phone", phone)
        .eq("key", key)
        .maybeSingle();
      check(res);
      return res.data ? { key: res.data.key, value: res.data.value } : null;
    },

    async upsert(data) {
      const arr = Array.isArray(data) ? data : [data];
      const rows = arr.map(d => ({ phone, key: d.key, value: d.value }));
      const res = await supabase
        .from("user_settings")
        .upsert(rows, { onConflict: "phone,key" });
      check(res);
    },

    async findAll() {
      const res = await supabase
        .from("user_settings")
        .select("*")
        .eq("phone", phone);
      check(res);
      return (res.data || []).map(r => ({ key: r.key, value: r.value }));
    },

    async destroy({ where } = {}) {
      let query = supabase.from("user_settings").delete().eq("phone", phone);
      if (where?.key) query = query.eq("key", where.key);
      const res = await query;
      check(res);
    },
  };

  // BusinessCatalog — per-user catalog items
  const BusinessCatalog = {
    async findAll() {
      const res = await supabase
        .from("user_business_catalog")
        .select("*")
        .eq("phone", phone)
        .order("id");
      check(res);
      return res.data || [];
    },

    async create(data) {
      const res = await supabase
        .from("user_business_catalog")
        .insert({ ...data, phone })
        .select()
        .single();
      check(res);
      return res.data;
    },

    async destroy({ where } = {}) {
      let query = supabase.from("user_business_catalog").delete().eq("phone", phone);
      if (where?.id) query = query.eq("id", where.id);
      const res = await query;
      check(res);
    },
  };

  // AutoReply — per-user auto replies
  const AutoReply = {
    async findAll() {
      const res = await supabase
        .from("user_auto_replies")
        .select("*")
        .eq("phone", phone);
      check(res);
      return res.data || [];
    },

    async findByPk(trigger) {
      const res = await supabase
        .from("user_auto_replies")
        .select("*")
        .eq("phone", phone)
        .eq("trigger", trigger)
        .maybeSingle();
      check(res);
      return res.data;
    },

    async upsert(data) {
      const arr = Array.isArray(data) ? data : [data];
      const rows = arr.map(d => ({ ...d, phone }));
      const res = await supabase
        .from("user_auto_replies")
        .upsert(rows, { onConflict: "phone,trigger" });
      check(res);
    },

    async create(data) {
      const res = await supabase
        .from("user_auto_replies")
        .insert({ ...data, phone })
        .select()
        .single();
      check(res);
      return res.data;
    },

    async destroy({ where } = {}) {
      let query = supabase.from("user_auto_replies").delete().eq("phone", phone);
      if (where?.trigger) query = query.eq("trigger", where.trigger);
      const res = await query;
      check(res);
    },
  };

  // PortfolioLink — per-user portfolio links
  const PortfolioLink = {
    async findAll() {
      const res = await supabase
        .from("user_portfolio_links")
        .select("*")
        .eq("phone", phone)
        .order("id");
      check(res);
      return res.data || [];
    },

    async create(data) {
      const res = await supabase
        .from("user_portfolio_links")
        .insert({ ...data, phone })
        .select()
        .single();
      check(res);
      return res.data;
    },

    async destroy({ where } = {}) {
      let query = supabase.from("user_portfolio_links").delete().eq("phone", phone);
      if (where?.id) query = query.eq("id", where.id);
      const res = await query;
      check(res);
    },
  };

  const dbObject = { UserSetting, BusinessCatalog, AutoReply, PortfolioLink };
  connections.set(phone, dbObject);
  return dbObject;
}

/**
 * Remove user from connection cache
 * @param {string} phone 
 */
async function closeUserDb(phone) {
  connections.delete(phone);
}

module.exports = {
  getUserDb,
  closeUserDb,
};
