const VAR_REGEX = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

export interface PreviewResult {
  text: string;
  missing: string[]; // variables que el backend no puede resolver aquí
}

export function renderTemplatePreview(
  body: string,
  vars: Record<string, string>,
): PreviewResult {
  const missing = new Set<string>();

  const text = body.replace(VAR_REGEX, (match, key: string) => {
    const value = vars[key];
    if (value === undefined || value === '') {
      missing.add(key);
      return match; // se deja {{variable}} visible
    }
    return value;
  });

  return { text: text.trim(), missing: [...missing] };
}