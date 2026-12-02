/** Spreadsheet formula prefixes (CSV injection, see OWASP). Only applied to string values. */
const FORMULA_PREFIX = /^[=+\-@\t\r]/

export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  let text: string
  if (Array.isArray(value)) text = value.join(';')
  else if (typeof value === 'object') text = JSON.stringify(value)
  else text = String(value)
  if ((typeof value === 'string' || Array.isArray(value)) && FORMULA_PREFIX.test(text)) text = `'${text}`
  if (/[",\r\n;]/.test(text) || text !== text.trim()) text = `"${text.replace(/"/g, '""')}"`
  return text
}

/** UTF-8 BOM + CRLF so Excel opens accented characters correctly. */
export function toCsv(columns: readonly string[], rows: readonly Record<string, unknown>[]): string {
  const lines = [columns.join(','), ...rows.map((row) => columns.map((c) => csvCell(row[c])).join(','))]
  return `\uFEFF${lines.join('\r\n')}\r\n`
}
