import { Heart, MessageCircle } from 'lucide-react';
import type { Book } from '../features/library/model';
import { getVisibleRating } from '../features/library/model';
import BookCover from './BookCover';

type BookCardProps = {
  book: Book;
  saved: boolean;
  isAuthenticated?: boolean;
  onToggleFavorite: (bookId: string) => void;
  onOpen: (book: Book, tab?: 'details' | 'chat') => void;
};

export default function BookCard({ book, saved, isAuthenticated = true, onToggleFavorite, onOpen }: BookCardProps) {
  const rating = getVisibleRating(book);
  return (
    <article className="book-card">
      <div className="book-card-artwork">
        <button className="cover-open" onClick={() => onOpen(book)} aria-label={`Open details for ${book.title}`}>
          <BookCover book={book} />
        </button>
        {isAuthenticated && <button
          className={`save-button ${saved ? 'is-saved' : ''}`}
          onClick={() => onToggleFavorite(book.id)}
          aria-label={saved ? `Remove ${book.title} from favorites` : `Save ${book.title} to favorites`}
          aria-pressed={saved}
        >
          <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
        </button>}
      </div>
      <div className="book-card-copy">
        <div className="book-card-heading">
          <button className="book-title-button" onClick={() => onOpen(book)}>{book.title}</button>
          <span className={`rating-pill ${rating.count === 0 ? 'rating-new' : ''}`}><span aria-hidden="true">★</span> {rating.count === 0 ? 'New' : rating.average.toFixed(1)}</span>
        </div>
        <p className="book-byline">{book.author}</p>
        <div className="book-card-meta">
          <span>{book.category}</span>
          {isAuthenticated && <button className="room-link" onClick={() => onOpen(book, 'chat')}><MessageCircle size={14} /> Room</button>}
        </div>
      </div>
    </article>
  );
}
