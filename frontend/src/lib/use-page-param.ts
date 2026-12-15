import { useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

export function usePageParam() {
  const [searchParams, setSearchParams] = useSearchParams();
  const parsedPage = Number(searchParams.get('page') ?? '1');
  const currentPage = Number.isSafeInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const setPage = useCallback(
    (nextPage: number, replace = false) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (nextPage <= 1) {
          next.delete('page');
        } else {
          next.set('page', String(nextPage));
        }
        return next;
      }, { replace });
    },
    [setSearchParams],
  );

  return { currentPage, setPage, searchParams, setSearchParams };
}

export function usePageRecovery(
  page: number,
  totalPages: number | undefined,
  setPage: (page: number, replace: boolean) => void,
) {
  useEffect(() => {
    if (totalPages !== undefined && page > Math.max(1, totalPages)) {
      setPage(Math.max(1, totalPages), true);
    }
  }, [page, totalPages, setPage]);
}
