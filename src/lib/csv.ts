import type { AppData } from './types';
import { formatDate, formatDateTime } from './format';
import { purchasesOf } from './purchases';
import { sessionsForStash } from './stashStats';

export function exportCsv(data: AppData): string {
  const lines: string[] = [];
  lines.push('type,id,stash_id,name,grams,price_zar,cost_per_gram_zar,purchased,finished,at,note');
  for (const s of data.stashes) {
    lines.push(
      [
        'stash',
        s.id,
        '',
        csvCell(s.name),
        s.grams,
        (s.priceCents / 100).toFixed(2),
        (s.costPerGramCents / 100).toFixed(2),
        formatDate(s.purchasedAt),
        s.finishedAt ? formatDate(s.finishedAt) : '',
        '',
        '',
      ].join(','),
    );
  }
  for (const s of data.stashes) {
    for (const p of purchasesOf(s)) {
      lines.push(
        [
          'purchase',
          p.id,
          s.id,
          csvCell(s.name),
          p.grams,
          (p.priceCents / 100).toFixed(2),
          p.grams > 0 ? (p.priceCents / p.grams / 100).toFixed(2) : '0.00',
          formatDate(p.at),
          '',
          '',
          '',
        ].join(','),
      );
    }
  }
  for (const s of data.sessions) {
    lines.push(
      [
        'session',
        s.id,
        s.stashId,
        '',
        '',
        '',
        '',
        '',
        '',
        formatDateTime(s.at),
        csvCell(s.note ?? ''),
      ].join(','),
    );
  }
  return lines.join('\n');
}

function csvCell(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function stashSessionCount(data: AppData, stashId: string): number {
  return sessionsForStash(data.sessions, stashId).length;
}