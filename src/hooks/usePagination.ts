"use client";

import { useEffect, useMemo, useState } from "react";

const DEFAULT_PAGE_SIZE = 10;

export function usePagination<T>(items: T[], resetKey?: string) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  useEffect(() => {
    setPage((currentPage) => Math.min(currentPage, totalPages));
  }, [totalPages]);

  const paginatedItems = useMemo(() => {
    const firstItemIndex = (page - 1) * pageSize;
    return items.slice(firstItemIndex, firstItemIndex + pageSize);
  }, [items, page, pageSize]);

  function changePageSize(nextPageSize: number) {
    setPageSize(nextPageSize);
    setPage(1);
  }

  return {
    page,
    pageSize,
    paginatedItems,
    setPage,
    setPageSize: changePageSize
  };
}
