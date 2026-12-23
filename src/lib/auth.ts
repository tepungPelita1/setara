import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getRepository, type Occupant } from "@/lib/data";

/** Signed-in occupant for a page. Redirects to login, or to the forced password change. */
export const requireUser = cache(async (): Promise<Occupant> => {
  const me = await (await getRepository()).me();
  if (!me) redirect("/log-masuk");
  if (me.mustChangePassword) redirect("/tukar-password");
  return me;
});

/** Same, for admin pages. Occupants are sent home. */
export const requireAdmin = cache(async (): Promise<Occupant> => {
  const me = await requireUser();
  if (!me.isAdmin) redirect("/");
  return me;
});
