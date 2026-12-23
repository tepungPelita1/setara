import "server-only";
import type { Repository } from "@/lib/data";
import type { BillingMonth, Occupant } from "@/lib/data/types";
import { buildMatrix } from "./build-matrix";

/** Everything Utama and Rumah show about one month. */
export async function loadHouseMonth(repo: Repository, me: Occupant, month: BillingMonth) {
  const [occupants, categories, bills, obligations, payments, recipient] = await Promise.all([
    repo.listOccupants(), repo.listCategories(), repo.listBills({ month }),
    repo.listObligations({ month }), repo.listPayments({ month }), repo.getRecipient(),
  ]);
  const matrix = buildMatrix({ month, me, occupants, categories, bills, obligations, payments, recipientId: recipient.occupantId });
  return { occupants, categories, bills, matrix };
}
