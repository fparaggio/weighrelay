/** Replaces {token} placeholders. Unknown tokens are left untouched so mistakes stay visible. */
export function fill(template: string, vars: Record<string, string | undefined>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match)
}
