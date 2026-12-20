// Test stub for src/supabaseClient.js — a signed-in user; table-aware so role/link tests behave like the real database.
// Test knobs (set by the harness): window.__testRole (profiles.role, or null), window.__testLinked (educator_students row exists).
// Writes are recorded in window.__dbWrites so tests can assert exactly what the app would persist.
const session = { access_token: "test-token", user: { id: "student-1", email: "student@test.dev" } };
function chain(table, st = { single: false, op: null }) {
  return new Proxy(function () {}, {
    get(_, k) {
      if (k === "then") return (res) => {
        let data;
        if (st.op) data = null;
        else if (table === "profiles" && st.single) data = { role: window.__testRole ?? null };
        else if (table === "educator_students" && st.single) data = window.__testLinked ? { id: "link-1" } : null;
        else data = st.single ? null : [];
        res({ data, error: null, count: 0 });
      };
      if (k === "single" || k === "maybeSingle") return () => chain(table, { ...st, single: true });
      if (k === "update" || k === "insert" || k === "upsert" || k === "delete") return (...a) => { (window.__dbWrites = window.__dbWrites || []).push({ table, op: String(k), args: JSON.stringify(a[0]) }); if (table === "profiles" && k === "update" && a[0] && "role" in a[0]) window.__testRole = a[0].role;  /* mimic the DB so later reads see the new role */ return chain(table, { ...st, op: String(k) }); };
      return () => chain(table, st);
    },
    apply() { return chain(table, st); },
  });
}
export const supabase = {
  auth: {
    getSession: async () => ({ data: { session }, error: null }),
    getUser: async () => ({ data: { user: session.user }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signOut: async () => ({ error: null }), signUp: async () => ({ data: {}, error: null }), signInWithPassword: async () => ({ data: {}, error: null }),
  },
  from: (t) => chain(t),
};
