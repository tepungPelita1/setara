"use client";

import { useEffect, useId, useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { compressImage } from "@/lib/compress-image";
import type { Bucket } from "@/lib/data/types";
import { FILE_RULES, formatBytes } from "@/lib/files";

/**
 * File picker with preview. Checks type and size for the bucket and shrinks photos before
 * handing the file to `onChange`. The server checks everything again.
 */
export function FileField({ bucket, label, description, file, onChange, error, disabled }: {
  bucket: Bucket; label: string; description?: string; file: File | null; onChange: (file: File | null) => void; error?: string; disabled?: boolean;
}) {
  const id = useId();
  const [problem, setProblem] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const rule = FILE_RULES[bucket];
  const message = problem ?? error;

  async function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    event.target.value = ""; // so the same file can be picked again
    if (!picked) return;
    setProblem(null);
    if (!rule.types.includes(picked.type)) {
      setProblem(rule.types.includes("application/pdf") ? "Guna fail JPG, PNG, WebP atau PDF." : "Guna gambar JPG, PNG atau WebP.");
      return;
    }
    setPreparing(true);
    const ready = await compressImage(picked);
    setPreparing(false);
    if (ready.size > rule.maxBytes) {
      setProblem(`Fail terlalu besar (${formatBytes(ready.size)}). Maksimum ${formatBytes(rule.maxBytes)}.`);
      return;
    }
    onChange(ready);
  }

  return (
    <Field data-invalid={message ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {/* `w-px!`: Field widens sr-only children, which makes the page or dialog scroll sideways. */}
      <input id={id} type="file" accept={rule.accept} onChange={pick} disabled={disabled || preparing} className="peer sr-only w-px!" aria-invalid={message ? true : undefined} />
      {file ? (
        <div className="flex items-center gap-3 rounded-item border bg-card p-2 pr-1">
          <FilePreview file={file} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{file.name}</p>
            <p className="text-xs text-muted-foreground tabular-nums">{formatBytes(file.size)}</p>
          </div>
          <Button variant="ghost" size="icon" aria-label="Buang fail" disabled={disabled} onClick={() => onChange(null)}><X /></Button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className="flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-item border border-dashed border-input bg-card px-4 py-3 text-sm font-semibold transition-colors hover:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
        >
          {preparing ? <Spinner /> : <Upload className="size-5" aria-hidden="true" />}
          {preparing ? "Menyediakan fail…" : "Pilih fail"}
        </label>
      )}
      {message ? <FieldError>{message}</FieldError> : description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}

function FilePreview({ file }: { file: File }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file.type.startsWith("image/")) return;
    const next = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL must be created and revoked with the file
    setUrl(next);
    return () => { URL.revokeObjectURL(next); setUrl(null); };
  }, [file]);
  return (
    <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-cell bg-muted text-muted-foreground">
      {/* eslint-disable-next-line @next/next/no-img-element -- a local blob URL */}
      {url ? <img src={url} alt="Pratonton fail" className="size-full object-cover" /> : <FileText className="size-6" aria-hidden="true" />}
    </span>
  );
}
