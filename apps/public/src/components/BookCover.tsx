import type { Book } from '../features/library/model';

type BookCoverProps = {
  book: Pick<Book, 'title' | 'author' | 'coverTone' | 'coverUrl'>;
  className?: string;
};

export default function BookCover({ book, className = '' }: BookCoverProps) {
  if (book.coverUrl) {
    return <img className={`book-cover book-cover-image ${className}`} src={book.coverUrl} alt={`Cover of ${book.title}`} />;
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
