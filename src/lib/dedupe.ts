export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Deterministic dedupe key shared between `jobs` and `applications`
 * so a user can never create duplicate jobs or double-apply to the same company+role.
 */
export function makeDedupeKey(company: string, title: string): string {
  const companySlug = slugify(company);
  const titleSlug = slugify(title);
  if (!companySlug || !titleSlug) {
    throw new Error('Both company and title are required to generate a dedupe key.');
  }
  return `${companySlug}__${titleSlug}`;
}
