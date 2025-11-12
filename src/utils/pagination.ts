export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginationResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  pages: {
    first: number;
    prev: number | null;
    current: number;
    next: number | null;
    last: number;
    window: number[];
  };
}

export function calculatePagination(
  page: number,
  pageSize: number,
  total: number
): PaginationResult<never>['pages'] {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.max(1, Math.min(page, totalPages));
  const first = 1;
  const last = totalPages;
  const prev = current > 1 ? current - 1 : null;
  const next = current < totalPages ? current + 1 : null;

  // Window: [current-2, current-1, current, current+1, current+2]
  const window: number[] = [];
  for (let i = Math.max(1, current - 2); i <= Math.min(totalPages, current + 2); i++) {
    window.push(i);
  }

  return { first, prev, current, next, last, window };
}

export function createPaginationResult<T>(
  items: T[],
  page: number,
  pageSize: number,
  total: number
): PaginationResult<T> {
  return {
    items,
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    pages: calculatePagination(page, pageSize, total),
  };
}

