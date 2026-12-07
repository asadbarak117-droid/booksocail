import { useEffect, useState, type FormEvent } from 'react';
import { BookOpenText, Building2, CalendarDays, Languages, MessageCircle, Send, Star, Tag, Trash2, X } from 'lucide-react';
import type { Book } from '../features/library/model';
import type { LocalChatMessage } from '../lib/reader-storage';
import BookCover from './BookCover';
import { apiRequest } from '../services/api';

type BookDetailsDialogProps = {
  book: Book;
  initialTab: 'details' | 'chat';
  personalRating?: number;
  readerName: string;
  messages: LocalChatMessage[];
  onClose: () => void;
  onRate: (bookId: string, rating: number) => void;
  onSendMessage: (content: string) => void;
  onDeleteMessage: (messageId: string) => void;
};

export default function BookDetailsDialog({ book, initialTab, personalRating, readerName, messages, onClose, onRate, onSendMessage, onDeleteMessage }: BookDetailsDialogProps) {
  const [tab, setTab] = useState(initialTab);
  const [draft, setDraft] = useState('');
  const [rating, setRating] = useState({ average: book.rating, count: book.ratingCount });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) { if (event.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    void apiRequest<{ average: number; count: number }>({ method: 'GET', url: `/ratings/${encodeURIComponent(book.id)}` })
      .then((summary) => { if (active) setRating(summary); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [book.id]);

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content) return;
    onSendMessage(content);
    setDraft('');
  }

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="book-dialog" role="dialog" aria-modal="true" aria-labelledby="book-dialog-title">
        <button className="dialog-close" onClick={onClose} aria-label="Close book details"><X size={19} /></button>
        <div className="dialog-tabs" role="tablist" aria-label={`${book.title} sections`}>
          <button role="tab" aria-selected={tab === 'details'} className={tab === 'details' ? 'active' : ''} onClick={() => setTab('details')}><BookOpenText size={16} /> Details</button>
          <button role="tab" aria-selected={tab === 'chat'} className={tab === 'chat' ? 'active' : ''} onClick={() => setTab('chat')}><MessageCircle size={16} /> Chat Room</button>
        </div>
        {tab === 'details' ? <div className="detail-dialog-body">
          <div className="detail-cover-wrap"><BookCover book={book} className="detail-cover" /><span className="detail-cover-caption">SHARED BY {book.owner.toUpperCase()}</span></div>
          <div className="detail-copy">
            <span className="eyebrow">{book.category} <span className="eyebrow-dot">·</span> {book.language}</span>
            <h2 id="book-dialog-title">{book.title}</h2>
            <p className="detail-author">by {book.author}</p>
            <p className="detail-description">{book.description}</p>
            <div className="book-facts">
              <span><Building2 size={15} /><small>Publisher</small><strong>{book.publisher || 'Not listed'}</strong></span>
              <span><CalendarDays size={15} /><small>Published</small><strong>{book.publishedYear || 'Not listed'}</strong></span>
              <span><Tag size={15} /><small>Category</small><strong>{book.category}</strong></span>
              <span><Languages size={15} /><small>Language</small><strong>{book.language}</strong></span>
            </div>
            <div className="reader-rating-block">
              <div><span className="eyebrow">READER RATING</span><strong className="rating-large">{rating.count ? rating.average.toFixed(1) : '—'}<small>/ 3</small></strong><span className="rating-count">{rating.count ? `${rating.count} reader ratings` : 'Be the first to rate'}</span></div>
              <div className="rate-controls" aria-label="Rate from one to three stars">
                {[1, 2, 3].map((value) => <button key={value} className={`rate-star ${personalRating && personalRating >= value ? 'selected' : ''}`} aria-label={`Rate ${value} out of 3 stars`} aria-pressed={personalRating === value} onClick={() => onRate(book.id, value)}><Star size={21} fill={personalRating && personalRating >= value ? 'currentColor' : 'none'} /></button>)}
                <span>{personalRating ? 'Your local rating' : 'Rate this book'}</span>
              </div>
            </div>
            <button className="button button-dark detail-chat-cta" onClick={() => setTab('chat')}><MessageCircle size={16} /> Visit the book’s Chat Room</button>
          </div>
        </div> : <div className="chat-dialog-body">
          <div className="chat-room-heading"><span className="chat-room-icon"><MessageCircle size={19} /></span><div><span className="eyebrow">A ROOM FOR THIS STORY</span><h2 id="book-dialog-title">{book.title}</h2></div></div>
          <p className="chat-room-description">A thoughtful corner for readers to trade impressions, favorite passages, and questions. Messages are saved on this browser.</p>
          <div className="chat-messages" aria-live="polite">
            {messages.length === 0 ? <div className="chat-empty"><span>✳</span><strong>The conversation starts with you.</strong><p>Leave the first note about {book.title}.</p></div> : messages.map((message) => <div className="chat-message" key={message.id}><span className="avatar avatar-you">{message.user.name.slice(0, 1).toUpperCase()}</span><div><span className="chat-message-author">{message.user.name} <small>{new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(message.createdAt))}</small></span><p>{message.content}</p></div>{message.user.id === 'local-reader' && <button className="icon-button quiet-icon" onClick={() => onDeleteMessage(message.id)} aria-label="Delete your message"><Trash2 size={15} /></button>}</div>)}
          </div>
          <form className="chat-compose" onSubmit={sendMessage}><label className="sr-only" htmlFor="book-chat-message">Write a message in this book’s Chat Room</label><input id="book-chat-message" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={`Write as ${readerName}…`} /><button className="chat-send" type="submit" disabled={!draft.trim()} aria-label="Send message"><Send size={17} /></button></form>
          <p className="chat-room-guideline">A kind room makes for a good conversation.</p>
        </div>}
      </section>
    </div>
  );
}
