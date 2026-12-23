import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDemoRepository } from "@/lib/data/demo/repository";
import { DEMO_PASSWORD, fileKey, seedDemoDb, type DemoDb } from "@/lib/data/demo/store";
import type { Repository } from "@/lib/data/repository";
import { FILE_RULES } from "@/lib/files";
import { GET, POST } from "../route";

let db: DemoDb;
let repo: Repository;
vi.mock("@/lib/data", () => ({ getRepository: async () => repo }));

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

/** Posts like Chrome does for the share target, and returns where the browser is sent next. */
async function share(file?: File, headers?: HeadersInit) {
  const body = new FormData();
  if (file) body.set("resit", file);
  const response = await POST(new Request("http://internal-host:3000/kongsi", { method: "POST", body, headers }));
  expect(response.status).toBe(303);
  return response.headers.get("location")!;
}

beforeEach(() => {
  db = seedDemoDb();
  let token: string | null = null;
  repo = createDemoRepository(db, { get: async () => token, set: async (t) => { token = t; }, clear: async () => { token = null; } });
});

describe("share target", () => {
  it("sends a signed-out sharer to login and stores nothing", async () => {
    const stored = db.files.size;
    expect(await share(new File([PNG], "resit.png"))).toBe("/log-masuk");
    expect(db.files.size).toBe(stored);
  });

  it("asks for the new password first at first login", async () => {
    await repo.signIn("raj", DEMO_PASSWORD);
    expect(await share(new File([PNG], "resit.png"))).toBe("/tukar-password");
  });

  it("stores the file in the sharer's folder and keeps the address relative", async () => {
    const me = await repo.signIn("ali", DEMO_PASSWORD);
    const location = await share(new File([PNG], "resit.png", { type: "image/png" }));
    expect(location).toMatch(/^\/kongsi\/pilih\?resit=/);
    const path = new URLSearchParams(location.split("?")[1]).get("resit")!;
    expect(path.startsWith(`${me.id}/`)).toBe(true);
    expect(db.files.has(fileKey("receipts", path))).toBe(true);
  });

  it("reports a missing, unsupported or oversized file by code", async () => {
    await repo.signIn("ali", DEMO_PASSWORD);
    expect(await share()).toBe("/kongsi/pilih?ralat=SETARA_FILE_MISSING");
    expect(await share(new File(["hello"], "resit.png", { type: "image/png" }))).toBe("/kongsi/pilih?ralat=SETARA_FILE_TYPE");
    const huge = { "content-length": String(FILE_RULES.receipts.maxBytes * 2) };
    expect(await share(new File([PNG], "resit.png"), huge)).toBe("/kongsi/pilih?ralat=SETARA_FILE_TOO_LARGE");
  });

  it("sends a plain visit home", () => {
    expect(GET().headers.get("location")).toBe("/");
  });
});
