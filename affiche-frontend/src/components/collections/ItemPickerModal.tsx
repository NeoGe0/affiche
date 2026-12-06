import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Search } from 'lucide-react';

import { errorMessage, libraryApi } from '../../api';
import { useToast } from '../../context/ToastContext';
import type { LibraryItem } from '../../types';
import { Modal } from '../common';
import styles from './ItemPickerModal.module.css';

const PAGE_SIZE = 40;
const SEARCH_DEBOUNCE_MS = 300;

interface ItemPickerModalProps {
  title: string;
  confirmLabel: string;
  mediaServerId: number;
  libraryId: number;

  excludedIds?: ReadonlySet<number>;
  isBusy?: boolean;
  onConfirm: (itemIds: number[]) => void;
  onClose: () => void;
}

export function ItemPickerModal({
  title,
  confirmLabel,
  mediaServerId,
  libraryId,
  excludedIds,
  isBusy = false,
  onConfirm,
  onClose,
}: ItemPickerModalProps) {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');

  const [loaded, setLoaded] = useState<{ query: string; items: LibraryItem[] } | null>(null);
  const latestRequest = useRef(0);
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchItems = useEffectEvent(async (query: string) => {
    const request = ++latestRequest.current;
    try {
      const page = await libraryApi.getLibraryItems(mediaServerId, libraryId, {
        search: query || undefined,
        pageSize: PAGE_SIZE,
      });
      if (request === latestRequest.current) setLoaded({ query, items: page.items });
    } catch (error) {
      if (request !== latestRequest.current) return;
      toast.error(errorMessage(error, 'Failed to load items.'), { title: 'Items' });
      setLoaded({ query, items: [] });
    }
  });

  useEffect(() => {
    void fetchItems(debounced);
  }, [debounced]);

  const isLoading = loaded?.query !== debounced;
  const items = loaded?.items ?? [];

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <Modal
      size="wide"
      label={title}
      isBusy={isBusy}
      onClose={onClose}
      footer={
        <>
          <button className={styles.secondary} onClick={onClose} disabled={isBusy}>Cancel</button>
          <button
            className={styles.primary}
            onClick={() => onConfirm([...selected])}
            disabled={isBusy || selected.size === 0}
          >
            {confirmLabel} ({selected.size})
          </button>
        </>
      }
    >
      <div className={styles.content}>
        <h2 className={styles.heading}>{title}</h2>

        <div className={styles.searchBox}>
          <Search size={16} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search this library…"
            aria-label="Search this library"
            autoFocus
          />
        </div>

        {isLoading ? (
          <p className={styles.empty}>Loading…</p>
        ) : items.length === 0 ? (
          <p className={styles.empty}>No items match.</p>
        ) : (
          <ul className={styles.list}>
            {items.map((item) => {
              const already = excludedIds?.has(item.id) ?? false;
              return (
                <li key={item.id}>
                  <label className={`${styles.row} ${already ? styles.disabled : ''}`}>
                    <input
                      type="checkbox"
                      checked={already || selected.has(item.id)}
                      disabled={already || isBusy}
                      onChange={() => toggle(item.id)}
                    />
                    <span className={styles.rowTitle}>{item.title}</span>
                    {item.year && <span className={styles.rowYear}>{item.year}</span>}
                    {already && <span className={styles.rowNote}>already in</span>}
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
}
