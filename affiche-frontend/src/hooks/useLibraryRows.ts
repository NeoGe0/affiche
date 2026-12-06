import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { dashboardApi, errorMessage, libraryApi } from '../api';
import { useToast } from '../context/ToastContext';
import type { ItemStats, Library, LibraryItem } from '../types';

export const ROW_SIZE = 20;

export interface LibraryRow {
  library: Library;
  items: LibraryItem[];

  total: number;

  stats?: ItemStats;
}

interface UseLibraryRowsOptions {
  mediaServerId?: number;

  libraries: Library[];

  enabled: boolean;

  refreshKey?: number;
}

export function useLibraryRows({
  mediaServerId, libraries, enabled, refreshKey = 0,
}: UseLibraryRowsOptions) {
  const toast = useToast();

  const [loaded, setLoaded] = useState<{ listing: string; rows: LibraryRow[] } | null>(null);
  const [settled, setSettled] = useState<string | null>(null);

  const request = useRef(0);
  const libraryKey = libraries.map((l) => l.id).join(',');
  const active = Boolean(enabled && mediaServerId && libraryKey);
  const listing = `${mediaServerId}|${libraryKey}`;
  const requestKey = `${listing}#${refreshKey}`;

  const load = useEffectEvent(async (key: string) => {
    const mine = ++request.current;
    try {

      const [pages, summary] = await Promise.all([
        Promise.all(libraries.map((library) =>
          libraryApi.getLibraryItems(library.media_server_id, library.id, {
            page: 0, pageSize: ROW_SIZE, sortBy: 'added_at', sortDir: 'desc',
          }))),
        dashboardApi.getSummary().catch(() => null),
      ]);
      if (mine !== request.current) return;

      const statsByLibrary = new Map(summary?.libraries.map((row) => [row.library_id, row.stats]));
      setLoaded({
        listing,
        rows: libraries.map((library, index) => ({
          library,
          items: pages[index].items,
          total: pages[index].total,
          stats: statsByLibrary.get(library.id),
        })),
      });
    } catch (error) {
      if (mine !== request.current) return;
      toast.error(errorMessage(error, 'Could not load the libraries of this server.'),
        { title: 'Library' });
    } finally {
      if (mine === request.current) setSettled(key);
    }
  });

  useEffect(() => {
    if (!active) return;
    void load(requestKey);
  }, [active, requestKey]);

  const isLoading = active && settled !== requestKey;
  const rows = active && loaded?.listing === listing ? loaded.rows : [];

  return { rows, isLoading };
}
