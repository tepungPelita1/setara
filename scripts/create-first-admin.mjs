// Creates the first admin (auth user + occupant row). Run once per environment.
//
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... ADMIN_USERNAME=... \
//   ADMIN_FULL_NAME="..." ADMIN_TEMP_PASSWORD=... node scripts/create-first-admin.mjs
import { createClient } from "@supabase/supabase-js";

const REQUIRED = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "ADMIN_USERNAME",
  "ADMIN_FULL_NAME",
  "ADMIN_TEMP_PASSWORD",
];

const missing = REQUIRED.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`Missing environment variables: ${missing.join(", ")}`);
  process.exit(1);
}

const {
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  ADMIN_USERNAME: username,
  ADMIN_FULL_NAME: fullName,
  ADMIN_TEMP_PASSWORD: password,
} = process.env;

if (!/^[a-z0-9_.]{3,20}$/.test(username)) {
  console.error("ADMIN_USERNAME must match ^[a-z0-9_.]{3,20}$");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Returns an error message, or null on success. The caller sets process.exitCode
// instead of calling process.exit() after network use, which can crash Node on Windows.
async function main() {
  const { data, error: createError } = await supabase.auth.admin.createUser({
    email: `${username}@setara.internal`,
    password,
    email_confirm: true,
  });

  if (createError || !data?.user) {
    return `Failed to create auth user: ${createError?.message ?? "no user returned"}`;
  }

  const userId = data.user.id;

  const { error: rpcError } = await supabase.rpc("svc_create_occupant", {
    p_actor_id: null,
    p_user_id: userId,
    p_username: username,
    p_full_name: fullName,
    p_phone: null,
    p_is_admin: true,
  });

  if (rpcError) {
    // Remove the auth user so a retry starts clean.
    const { error: deleteError } = await supabase.auth.admin.deleteUser(userId);
    return (
      `Failed to create occupant: ${rpcError.message}` +
      (deleteError ? `
Rollback failed, delete auth user ${userId} manually: ${deleteError.message}` : "")
    );
  }

  return null;
}

const failure = await main();
if (failure) {
  console.error(failure);
  process.exitCode = 1;
} else {
  console.log(username);
}
