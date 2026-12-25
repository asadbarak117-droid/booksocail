import { useEffect, useState } from 'react';
import { api } from '@bookscial/auth-client';
import type { Book } from '../features/library/model';

type BookCoverProps = {
  book: Pick<Book, 'title' | 'author' | 'coverTone' | 'coverUrl'>;
  className?: string;
};

export default function BookCover({ book, className = '' }: BookCoverProps) {
  const [loadedCover, setLoadedCover] = useState<{ source: string; objectUrl: string } | null>(null);
  const apiBase = api.defaults.baseURL?.replace(/\/+$/, '');
  const isApiCover = Boolean(book.coverUrl && apiBase && book.coverUrl.startsWith(`${apiBase}/books/`) && book.coverUrl.endsWith('/cover'));

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    const source = book.coverUrl;
    if (!isApiCover || !source) {
      return () => { active = false; };
    }

    void api.get<Blob>(source, { responseType: 'blob' })
      .then(({ data }) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(data);
        setLoadedCover({ source, objectUrl });
      })
      .catch(() => { if (active) setLoadedCover(null); });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [book.coverUrl, isApiCover]);

  const privateCoverUrl = loadedCover && loadedCover.source === book.coverUrl ? loadedCover.objectUrl : null;
  if (book.coverUrl && (!isApiCover || privateCoverUrl)) {
    return <img className={`book-cover book-cover-image ${className}`} src={isApiCover ? privateCoverUrl ?? undefined : book.coverUrl} alt={`Cover of ${book.title}`} />;
  }

  return (
    <div className={`book-cover cover-${book.coverTone} ${className}`} role="img" aria-label={`Illustrated cover for ${book.title}`}>
      <span className="cover-overline">A BOOKSCIAL EDITION</span>
      <span className="cover-art" aria-hidden="true"><i /><i /><i /></span>
      <strong className="cover-title">{book.title}</strong>
      <span className="cover-author">{book.author}</span>
      <span className="cover-bottom-mark" aria-hidden="true">✳</span>
    </div>
  );
}
