export interface TocItemWithRange {
  id?: string;
  label?: string;
  title?: string;
  href?: string;
  cfi?: string;
  dest?: unknown;
  pageNumber?: number;
  startPage?: number;
  endPage?: number;
  subitems?: TocItemWithRange[];
  [key: string]: unknown;
}

interface FlatEntry {
  node: TocItemWithRange;
  subtreeEndIndex: number;
}

function cloneTocItems<T extends TocItemWithRange>(items: T[]): T[] {
  return items.map((item) => ({
    ...item,
    subitems: Array.isArray(item.subitems) ? cloneTocItems(item.subitems) : item.subitems,
  }));
}

/**
 * Computes `startPage` and `endPage` ranges across a TOC tree using each item's
 * resolved `startPage` and the next non-descendant item's `startPage` (or `totalPages`).
 */
export function assignTocPageRanges<T extends TocItemWithRange>(
  items: T[],
  totalPages: number
): T[] {
  const cloned = cloneTocItems(items);
  const flat: FlatEntry[] = [];

  const flatten = (nodes: TocItemWithRange[]) => {
    for (const node of nodes) {
      const idx = flat.length;
      const entry: FlatEntry = { node, subtreeEndIndex: idx };
      flat.push(entry);
      if (Array.isArray(node.subitems) && node.subitems.length > 0) {
        flatten(node.subitems);
      }
      entry.subtreeEndIndex = flat.length - 1;
    }
  };

  flatten(cloned);

  const safeTotal = Math.max(1, Math.round(totalPages));

  for (let i = 0; i < flat.length; i++) {
    const { node, subtreeEndIndex } = flat[i];
    if (typeof node.startPage !== 'number' || !Number.isFinite(node.startPage)) {
      continue;
    }

    const start = Math.max(1, Math.min(safeTotal, Math.round(node.startPage)));
    node.startPage = start;

    let nextStart: number | null = null;
    for (let j = subtreeEndIndex + 1; j < flat.length; j++) {
      const candidate = flat[j].node.startPage;
      if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate >= start) {
        nextStart = Math.min(safeTotal, Math.round(candidate));
        break;
      }
    }

    if (nextStart === null) {
      node.endPage = safeTotal;
    } else if (nextStart > start) {
      node.endPage = nextStart - 1;
    } else {
      node.endPage = start;
    }
  }

  return cloned;
}

/**
 * Formats a TOC entry's page range for compact right-aligned display (e.g. `p. 1–14` or `p. 5`).
 */
export function formatTocPageRange(startPage?: number, endPage?: number): string | null {
  if (typeof startPage !== 'number' || !Number.isFinite(startPage)) {
    return null;
  }
  if (typeof endPage === 'number' && Number.isFinite(endPage) && endPage > startPage) {
    return `p. ${startPage}–${endPage}`;
  }
  return `p. ${startPage}`;
}

export interface TocMatchContext {
  format: string;
  currentPage?: number;
  totalPages?: number;
  activeEpubLocation?: number;
  activeEpubHref?: string;
  activeSectionId?: string;
}

export interface ActiveTocSection {
  item: TocItemWithRange;
  label: string;
  page: number;
  total: number;
}

/**
 * Checks whether a single TOC node directly covers the active reading location.
 */
export function isTocItemDirectMatch(
  item: TocItemWithRange,
  ctx: TocMatchContext
): boolean {
  if (ctx.format === 'pdf') {
    return (
      typeof ctx.currentPage === 'number' &&
      typeof item.startPage === 'number' &&
      typeof item.endPage === 'number' &&
      ctx.currentPage >= item.startPage &&
      ctx.currentPage <= item.endPage
    );
  }

  if (ctx.format === 'epub') {
    if (
      typeof ctx.activeEpubLocation === 'number' &&
      typeof item.startPage === 'number' &&
      typeof item.endPage === 'number'
    ) {
      return (
        ctx.activeEpubLocation >= item.startPage &&
        ctx.activeEpubLocation <= item.endPage
      );
    }
    if (ctx.activeEpubHref && typeof item.href === 'string') {
      const currentClean = ctx.activeEpubHref.split('#')[0];
      const itemClean = item.href.split('#')[0];
      return (
        currentClean === itemClean ||
        currentClean.endsWith('/' + itemClean) ||
        itemClean.endsWith('/' + currentClean)
      );
    }
    return false;
  }

  if ((ctx.format === 'txt' || ctx.format === 'md') && ctx.activeSectionId) {
    return item.id === ctx.activeSectionId;
  }

  return false;
}

/**
 * Checks whether any descendant TOC entry covers the active reading location.
 */
export function hasMatchingTocDescendant(
  items: TocItemWithRange[] | undefined,
  ctx: TocMatchContext
): boolean {
  if (!Array.isArray(items) || items.length === 0) return false;
  return items.some(
    (sub) => isTocItemDirectMatch(sub, ctx) || hasMatchingTocDescendant(sub.subitems, ctx)
  );
}

/**
 * Resolves the deepest active chapter/section and calculates current/total pages within it.
 */
export function findActiveTocSection(
  items: TocItemWithRange[],
  ctx: TocMatchContext
): ActiveTocSection | null {
  if (!Array.isArray(items) || items.length === 0) return null;

  const findDeepestMatch = (nodes: TocItemWithRange[]): TocItemWithRange | null => {
    for (const node of nodes) {
      if (Array.isArray(node.subitems) && node.subitems.length > 0) {
        const deeper = findDeepestMatch(node.subitems);
        if (deeper) return deeper;
      }
      if (isTocItemDirectMatch(node, ctx)) {
        return node;
      }
    }
    return null;
  };

  const matched = findDeepestMatch(items);
  if (!matched) return null;

  const label = String(matched.label || matched.title || 'Untitled Section').trim();

  if (
    ctx.format === 'pdf' &&
    typeof ctx.currentPage === 'number' &&
    typeof matched.startPage === 'number' &&
    typeof matched.endPage === 'number'
  ) {
    const total = Math.max(1, matched.endPage - matched.startPage + 1);
    const page = Math.max(1, Math.min(total, ctx.currentPage - matched.startPage + 1));
    return { item: matched, label, page, total };
  }

  if (ctx.format === 'epub') {
    if (
      typeof ctx.totalPages === 'number' &&
      ctx.totalPages > 0 &&
      typeof ctx.currentPage === 'number'
    ) {
      const total = Math.max(1, ctx.totalPages);
      const page = Math.max(1, Math.min(total, ctx.currentPage));
      return { item: matched, label, page, total };
    }
    if (
      typeof ctx.activeEpubLocation === 'number' &&
      typeof matched.startPage === 'number' &&
      typeof matched.endPage === 'number'
    ) {
      const total = Math.max(1, matched.endPage - matched.startPage + 1);
      const page = Math.max(1, Math.min(total, ctx.activeEpubLocation - matched.startPage + 1));
      return { item: matched, label, page, total };
    }
  }

  if (
    (ctx.format === 'txt' || ctx.format === 'md') &&
    typeof ctx.currentPage === 'number' &&
    typeof ctx.totalPages === 'number'
  ) {
    const total = Math.max(1, ctx.totalPages);
    const page = Math.max(1, Math.min(total, ctx.currentPage));
    return { item: matched, label, page, total };
  }

  return null;
}
