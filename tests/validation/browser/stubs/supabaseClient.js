// Test stub for src/supabaseClient.js — a signed-in student, every table query returns empty data. Used ONLY by the browser tests.
const session = { access_token: "test-token", user: { id: "student-1", email: "student@test.dev" } };
function chain() {
  const f = () => chain();
  return new Proxy(f, {
    get(_, k) { if (k === "then") return (res) => res({ data: [], error: null, count: 0 }); return chain(); },
    apply() { return chain(); },
  });
}
export const supabase = {
  auth: {
    getSession: async () => ({ data: { session }, error: null }),
    getUser: async () => ({ data: { user: session.user }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signOut: async () => ({ error: null }), signUp: async () => ({ data: {}, error: null }), signInWithPassword: async () => ({ data: {}, error: null }),
  },
  from: () => chain(),
};
