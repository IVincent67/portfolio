import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Inline a logo from public/ so currentColor follows the theme. Decorative: the link carries the label.
export function inlineSvg(file: string, cls: string): string {
  const raw = readFileSync(join(process.cwd(), 'public', file), 'utf8');
  return raw
    .replace(/ role="img"| aria-label="[^"]*"/g, '')
    .replace(/<title>[^<]*<\/title>/, '')
    .replace('<svg ', `<svg class="${cls}" aria-hidden="true" focusable="false" `);
}
