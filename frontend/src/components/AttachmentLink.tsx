import { attachmentUrl } from "@/lib/api";

function fileNameFromPath(path: string): string {
  return path.split("/").pop() ?? "attachment";
}

export function AttachmentLink({
  path,
  label = "Attachment",
}: {
  path?: string | null;
  label?: string;
}) {
  const url = attachmentUrl(path);
  if (!url) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 border border-paper-line bg-paper px-3 py-1.5 text-xs text-ink-soft transition hover:border-brass hover:text-brass-dark"
    >
      <span aria-hidden>📎</span>
      {label}: {fileNameFromPath(path!)}
    </a>
  );
}
