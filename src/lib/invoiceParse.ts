export interface ParsedPurchaseLine {
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface LaidText {
  str: string;
  x: number;
  y: number;
  width: number;
}

interface LaidToken {
  text: string;
  x: number;
  width: number;
}

type ColumnRole = 'name' | 'qty' | 'price';

export function readMoney(raw: string): number | null {
  const compact = raw.replace(/\s/g, '').replace(/₺/g, '').replace(/tl/gi, '');
  if (!compact) return null;
  let normalized = compact;
  if (compact.includes(',') && compact.includes('.')) {
    normalized =
      compact.lastIndexOf(',') > compact.lastIndexOf('.')
        ? compact.replace(/\./g, '').replace(',', '.')
        : compact.replace(/,/g, '');
  } else if (compact.includes(',')) {
    normalized = compact.replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(compact)) {
    normalized = compact.replace(/\./g, '');
  }
  const value = Number(normalized);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

const NUMBER_PATTERN = /(?:\d{1,3}(?:\.\d{3})+|\d+)(?:[.,]\d{1,4})?/g;

function readCellNumber(raw: string): number | null {
  const compact = raw.replace(/[^\d.,]/g, '');
  if (!compact || !/\d/.test(compact)) return null;
  const value = readMoney(compact);
  return value != null && value > 0 ? value : null;
}

function tokenNumber(text: string): number | null {
  const stripped = text
    .replace(/₺/g, ' ')
    .replace(/\b(tl|try|adet|kg|koli|kilogram|lt|litre|gr|gram|pcs|piece|ad)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!stripped || /[a-zçğıöşü]/i.test(stripped)) return null;
  return readCellNumber(stripped);
}

function numbersInText(raw: string): number[] {
  return (raw.match(NUMBER_PATTERN) ?? [])
    .map((token) => readMoney(token))
    .filter((value): value is number => value != null && value > 0);
}

function wordsInText(raw: string): string {
  return raw
    .replace(NUMBER_PATTERN, ' ')
    .replace(/₺/g, ' ')
    .replace(/\b(tl|try|adet|kg|koli|kilogram|lt|litre|gr|gram|pcs|piece)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function foldLabel(value: string): string {
  return value
    .toLocaleLowerCase('tr')
    .replace(/[^a-zçğıöşü0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function columnRole(label: string): ColumnRole | null {
  const text = foldLabel(label);
  if (!text) return null;
  if (/birim fiyat|fiyat/.test(text) && !/tutar/.test(text)) return 'price';
  if (/miktar|adet/.test(text)) return 'qty';
  if (/urun|ürün|mal|hizmet|aciklama|açıklama|stok|cins/.test(text)) return 'name';
  return null;
}

function headerTokens(tokens: LaidToken[]): LaidToken[] {
  const merged: LaidToken[] = [];
  for (let index = 0; index < tokens.length; index += 1) {
    const current = tokens[index];
    const next = tokens[index + 1];
    const pair = next ? foldLabel(`${current.text} ${next.text}`) : '';
    if (next && columnRole(pair)) {
      merged.push({ text: pair, x: current.x, width: next.x + next.width - current.x });
      index += 1;
      continue;
    }
    merged.push(current);
  }
  return merged;
}

export function placeInvoiceLines(items: LaidText[], options: { descendingY: boolean; yTolerance: number }): ParsedPurchaseLine[] {
  const rows: { y: number; tokens: LaidToken[] }[] = [];
  for (const item of items) {
    const text = item.str.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const token = { text, x: item.x, width: Math.max(item.width, 1) };
    const row = rows.find((candidate) => Math.abs(candidate.y - item.y) <= options.yTolerance);
    if (row) row.tokens.push(token);
    else rows.push({ y: item.y, tokens: [token] });
  }
  rows.sort((a, b) => (options.descendingY ? b.y - a.y : a.y - b.y));
  for (const row of rows) row.tokens.sort((a, b) => a.x - b.x);

  const lines: ParsedPurchaseLine[] = [];
  const push = (name: string, quantity: number | null, unitPrice: number | null) => {
    const clean = wordsInText(name).slice(0, 200);
    if (clean.length < 2 || columnRole(clean) || /toplam|kdv|iskonto/.test(foldLabel(clean))) return;
    if ((quantity == null || quantity <= 0) && (unitPrice == null || unitPrice <= 0)) {
      const previous = lines[lines.length - 1];
      if (previous) previous.name = `${previous.name} ${clean}`.trim().slice(0, 200);
      return;
    }
    lines.push({
      name: clean,
      quantity: quantity && quantity > 0 ? quantity : 0,
      unitPrice: unitPrice && unitPrice > 0 ? Math.round(unitPrice * 100) / 100 : 0,
    });
  };

  const readRow = (tokens: LaidToken[], columns: { role: ColumnRole; x0: number; x1: number }[] | null) => {
    const nameParts: string[] = [];
    const quantityTokens: string[] = [];
    const priceTokens: string[] = [];
    const looseWords: string[] = [];
    const looseNumbers: number[] = [];
    for (const token of tokens) {
      const value = tokenNumber(token.text);
      if (columns) {
        const probe = value != null ? token.x + token.width / 2 : token.x;
        const column = columns.find((candidate) => probe >= candidate.x0 && probe < candidate.x1);
        if (column?.role === 'qty') quantityTokens.push(token.text);
        else if (column?.role === 'price') priceTokens.push(token.text);
        else nameParts.push(token.text);
      } else if (value != null) looseNumbers.push(value);
      else looseWords.push(token.text);
    }
    if (!columns) {
      push(looseWords.join(' '), looseNumbers[0] ?? null, looseNumbers[1] ?? null);
      return;
    }
    const rawName = nameParts.join(' ');
    const embedded = numbersInText(rawName);
    let quantity = quantityTokens.map(tokenNumber).find((value): value is number => value != null) ?? null;
    let price = priceTokens.map(tokenNumber).find((value): value is number => value != null) ?? null;
    if (quantity == null && price == null && embedded.length >= 2) {
      quantity = embedded[0];
      price = embedded[1];
    } else if (quantity == null && price == null && embedded.length === 1) {
      price = embedded[0];
    } else {
      if (quantity == null) quantity = embedded[0] ?? null;
      if (price == null) price = embedded.find((value) => value !== quantity) ?? null;
    }
    push(rawName, quantity, price);
  };

  const headerIndex = rows.findIndex((row) => {
    const roles = headerTokens(row.tokens).map((token) => columnRole(token.text));
    return roles.includes('qty') && roles.includes('price');
  });

  if (headerIndex >= 0) {
    const marked = headerTokens(rows[headerIndex].tokens)
      .map((token) => ({ ...token, role: columnRole(token.text) }))
      .filter((token): token is LaidToken & { role: ColumnRole } => token.role !== null);
    const columns = marked.map((token, index) => {
      const previous = marked[index - 1];
      const next = marked[index + 1];
      return {
        role: token.role,
        x0: previous ? (previous.x + token.x) / 2 : Number.NEGATIVE_INFINITY,
        x1: next ? (token.x + next.x) / 2 : Number.POSITIVE_INFINITY,
      };
    });
    for (const row of rows.slice(headerIndex + 1)) {
      readRow(row.tokens, columns);
      if (lines.length >= 400) break;
    }
    return lines;
  }

  for (const row of rows) {
    readRow(row.tokens, null);
    if (lines.length >= 400) break;
  }
  return lines;
}
