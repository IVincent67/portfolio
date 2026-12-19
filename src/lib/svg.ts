import { readFileSync } from 'node:fs';
import { join } from 'node:path';
export const inlineSvg = (file: string, cls: string) =>
  readFileSync(join(process.cwd(), 'public', file), 'utf8').replace('<svg ', `<svg class="${cls}" aria-hidden="true" `).replace(/ role="img"| aria-label="[^"]*"|<title>.*?<\/title>/g, '');
