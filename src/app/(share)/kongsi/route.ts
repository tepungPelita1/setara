// Android share target (PRD 9.2): receives a receipt shared from another app.
import { getRepository } from "@/lib/data";
import { DataError } from "@/lib/data/errors";
import { FILE_RULES } from "@/lib/files";

/** The multipart wrapper adds a little to the file itself. */
const MAX_BODY_BYTES = FILE_RULES.receipts.maxBytes + 64 * 1024;

/** The address stays relative: behind the tunnel this server only knows its internal host. */
function seeOther(path: string): Response {
  return new Response(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });
}

async function sharedFile(request: Request): Promise<File> {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) throw new DataError("SETARA_FILE_TOO_LARGE");
  const file = (await request.formData()).get("resit");
  if (!(file instanceof File) || file.size === 0) throw new DataError("SETARA_FILE_MISSING");
  return file;
}

export function GET() {
  return seeOther("/");
}

export async function POST(request: Request) {
  const repo = await getRepository();
  const me = await repo.me();
  if (!me) return seeOther("/log-masuk");
  if (me.mustChangePassword) return seeOther("/tukar-password");
  try {
    const path = await repo.upload("receipts", me.id, await sharedFile(request));
    return seeOther(`/kongsi/pilih?resit=${encodeURIComponent(path)}`);
  } catch (error) {
    if (!(error instanceof DataError)) console.error(error);
    return seeOther(`/kongsi/pilih?ralat=${error instanceof DataError ? error.code : "SETARA_UNKNOWN"}`);
  }
}
