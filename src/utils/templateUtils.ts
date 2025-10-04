// src/utils/templateUtils.ts
export function fillPlaceholders(tpl: string, ctx: Record<string, string>) {
  if (!tpl) return '';
  let out = tpl;
  // Replace [Key] placeholders.
  // The context key should be the string *inside* the brackets.
  Object.entries(ctx).forEach(([key, value]) => {
    // Create a RegExp to safely replace all occurrences of `[key]`
    // We need to escape the key in case it contains special regex characters.
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const placeholderRegex = new RegExp(`\\[${escapedKey}\\]`, 'g');
    out = out.replace(placeholderRegex, value || ''); // Use value or empty string
  });
  return out;
}