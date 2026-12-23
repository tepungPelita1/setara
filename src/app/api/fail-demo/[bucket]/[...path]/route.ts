// Serves files kept by the demo driver. The Supabase driver returns Storage signed URLs
// instead, so this route goes away with the demo driver.
import { getRepository, type Bucket } from "@/lib/data";
import { DataError } from "@/lib/data/errors";
import { demoDb, fileKey } from "@/lib/data/demo/store";
import { FILE_RULES } from "@/lib/files";

const escapeXml = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET(_request: Request, ctx: RouteContext<"/api/fail-demo/[bucket]/[...path]">) {
  const { bucket, path } = await ctx.params;
  const name = path.join("/");
  const notFound = new Response("Tidak dijumpai", { status: 404 });
  if (!(bucket in FILE_RULES)) return notFound;
  try {
    const repo = await getRepository();
    if (!(await repo.signedUrl(bucket as Bucket, name))) return notFound;
  } catch (error) {
    if (error instanceof DataError) return notFound;
    throw error;
  }
  const file = demoDb().files.get(fileKey(bucket as Bucket, name))!;
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" };
  if ("sample" in file) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480"><rect width="360" height="480" fill="#f7f6f3"/><rect x="24" y="24" width="312" height="432" rx="20" fill="#fff" stroke="#e5e3dd"/><text x="180" y="236" font-family="sans-serif" font-size="18" font-weight="700" text-anchor="middle" fill="#14161a">${escapeXml(file.sample)}</text><text x="180" y="264" font-family="sans-serif" font-size="13" text-anchor="middle" fill="#636b77">Data demo, bukan dokumen sebenar</text></svg>`;
    return new Response(svg, { headers: { ...headers, "Content-Type": "image/svg+xml" } });
  }
  return new Response(new Uint8Array(file.bytes), { headers: { ...headers, "Content-Type": file.type } });
}
