/**
 * Utilitas teks yang aman dipakai di server maupun client component
 * (tidak mengimpor driver database).
 */

/**
 * Memotong teks pada batas kata terdekat (tidak memotong kata di tengah),
 * lalu menambahkan elipsis hanya bila memang terpotong.
 */
export function truncateAtWord(text: string, maxChars: number): string {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const cut = clean.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(" ");
  const body = (lastSpace > Math.floor(maxChars * 0.6) ? cut.slice(0, lastSpace) : cut)
    .replace(/[\s,;:.–—-]+$/g, "");
  return `${body}…`;
}
