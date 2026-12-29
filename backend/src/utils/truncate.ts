const TRUNCATION_SUFFIX = "\n... [output truncated due to size limit]";

export function truncateByBytes(value: string, maxBytes: number): string {
  if (!value) return "";
  const buf = Buffer.from(value, "utf8");
  if (buf.length <= maxBytes) return value;

  const limit = Math.max(0, maxBytes - Buffer.byteLength(TRUNCATION_SUFFIX, "utf8"));
  return buf.subarray(0, limit).toString("utf8") + TRUNCATION_SUFFIX;
}

export const SIZE_LIMITS = {
  SOURCE_CODE_BYTES: 100 * 1024, // 100 KB
  STDIN_BYTES: 16 * 1024, // 16 KB
  OUTPUT_BYTES: 32 * 1024 // 32 KB
};
