export function extractFirstEmailAddress(value: string | null | undefined) {
  if (!value) return null;
  const match = value.match(/([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i);
  return match ? match[1].toLowerCase() : value.trim().toLowerCase() || null;
}

export function normalizeSubjectForMatch(value: string | null | undefined) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}
