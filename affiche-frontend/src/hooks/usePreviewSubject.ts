import { useEffect, useState } from 'react';

import { errorMessage, postersApi } from '../api';
import {
  parsePreviewSubject,
  serializePreviewSubject,
  type PreviewSubject,
} from '../components/settings/previewSubject';

const STORAGE_KEY = 'affiche.stylePreviewSubject';

export function usePreviewSubject(language: string) {
  const [subject, setSubject] = useState<PreviewSubject | null>(() =>
    parsePreviewSubject(localStorage.getItem(STORAGE_KEY))
  );

  const [result, setResult] = useState<{
    subject: PreviewSubject;
    language: string;
    artworkUrl: string | null;
    error: string | null;
  } | null>(null);

  const lookable = subject !== null && (subject.tmdbId !== undefined || subject.tvdbId !== undefined);

  useEffect(() => {
    if (!subject || !lookable) return;
    let cancelled = false;

    const load = async () => {
      try {
        const candidates = await postersApi.getPosters({
          tmdb_id: subject.tmdbId,
          tvdb_id: subject.tvdbId,
          media_type: subject.mediaType,
          language: language || undefined,
        });
        if (cancelled) return;

        setResult({
          subject,
          language,
          artworkUrl: candidates[0]?.url ?? null,
          error: candidates.length === 0 ? `No artwork found for ${subject.title}` : null,
        });
      } catch (err) {
        if (cancelled) return;
        setResult({
          subject, language, artworkUrl: null,
          error: errorMessage(err, 'Failed to load preview artwork'),
        });
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [subject, lookable, language]);

  const answered = result !== null && result.subject === subject && result.language === language;
  const isLoading = lookable && !answered;

  const artworkUrl = !lookable ? null : answered ? result.artworkUrl : (result?.artworkUrl ?? null);
  const error = !subject ? null
    : !lookable ? `${subject.title} has no TMDB or TVDB id to look artwork up by`
    : answered ? result.error
    : null;

  const choose = (next: PreviewSubject) => {
    localStorage.setItem(STORAGE_KEY, serializePreviewSubject(next));
    setSubject(next);
  };

  const clear = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSubject(null);
  };

  return { subject, artworkUrl, isLoading, error, choose, clear };
}
