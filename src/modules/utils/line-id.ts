/** Line IDs are 4–20 characters: letters, digits, `.`, `_`, `-`. A leading `@` is ignored. */
const LINE_ID_PATTERN = /^[a-zA-Z0-9._-]{4,20}$/;

export function normalizeLineId(value: string | null | undefined): string {
  return (value ?? '').trim().replace(/^@+/, '');
}

export function lineIdError(value: string | null | undefined): string {
  const normalized = normalizeLineId(value);
  if (!normalized) return '';
  if (!LINE_ID_PATTERN.test(normalized)) {
    return 'Line ID ต้องมี 4–20 ตัวอักษร ใช้ได้เฉพาะ a-z, ตัวเลข, จุด, _ และ -';
  }
  return '';
}
