import { useEffect, useState, type FormEvent } from 'react';
import { BookOpenText, Building2, CalendarDays, Languages, MessageCircle, Send, Star, Tag, Trash2, X } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import type { Book } from '../features/library/model';
import BookCover from './BookCover';
import { apiRequest, getApiErrorMessage } from '../services/api';

type ChatMessage = { id: string; content: string; createdAt: string; user: { id: string; name: string } };
type BookDetailsDialogProps = {
  book: Book;
  initialTab: 'details' | 'chat';
  personalRating?: number;
  isAuthenticated: boolean;
  onClose: () => void;
  onRate: (bookId: string, rating: number) => void;
};

export default function BookDetailsDialog({ book, initialTab, personalRating, isAuthenticated, onClose, onRate }: BookDetailsDialogProps) {
  const { user } = useAuth();
  const [tab, setTab] = useState(initialTab);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [rating, setRating] = useState({ average: book.rating, count: book.ratingCount });
  const [chatError, setChatError] = useState('');
  const [loadedChat, setLoadedChat] = useState('');
  const chatLoadKey = `${book.id}:chat`;
  const chatLoading = tab === 'chat' && loadedChat !== chatLoadKey;
  const [sending, setSending] = useState(false);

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

  useEffect(() => {
    if (tab !== 'chat' || !isAuthenticated) return;
    let active = true;
    void apiRequest<{ room: { id: string } }>({ method: 'GET', url: `/chat/books/${encodeURIComponent(book.id)}/room` })
      .then(async ({ room }) => {
        if (!active) return;
        setRoomId(room.id);
        const response = await apiRequest<{ messages: ChatMessage[] }>({ method: 'GET', url: `/chat/rooms/${encodeURIComponent(room.id)}/messages?limit=100` });
        if (active) setMessages(response.messages);
      })
      .catch((error: unknown) => { if (active) setChatError(getApiErrorMessage(error, 'The discussion could not be loaded.')); })
      .finally(() => { if (active) setLoadedChat(chatLoadKey); });
    return () => { active = false; };
  }, [tab, book.id, chatLoadKey, isAuthenticated]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || !roomId || sending) return;
    setSending(true);
    setChatError('');
    try {
      const response = await apiRequest<{ message: ChatMessage }>({ method: 'POST', url: `/chat/rooms/${encodeURIComponent(roomId)}/messages`, data: { content: draft.trim() } });
      setMessages((current) => [...current, response.message]);
      setDraft('');
    } catch (error) {
      setChatError(getApiErrorMessage(error, 'Your message could not be sent.'));
    } finally {
      setSending(false);
    }
  }

  async function deleteMessage(messageId: string) {
    try {
      await apiRequest({ method: 'DELETE', url: `/chat/messages/${encodeURIComponent(messageId)}` });
      setMessages((current) => current.filter((message) => message.id !== messageId));
    } catch (error) {
      setChatError(getApiErrorMessage(error, 'The message could not be removed.'));
    }
  }

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="book-dialog" role="dialog" aria-modal="true" aria-labelledby="book-dialog-title">
        <button className="dialog-close" onClick={onClose} aria-label="Close book details"><X size={19} /></button>
        <div className="dialog-tabs" role="tablist" aria-label={`${book.title} sections`}>
          <button role="tab" aria-selected={tab === 'details'} className={tab === 'details' ? 'active' : ''} onClick={() => setTab('details')}><BookOpenText size={16} /> Details</button>
          {isAuthenticated && <button role="tab" aria-selected={tab === 'chat'} className={tab === 'chat' ? 'active' : ''} onClick={() => { setChatError(''); setTab('chat'); }}><MessageCircle size={16} /> Chat Room</button>}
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
            {isAuthenticated && <div className="reader-rating-block">
              <div><span className="eyebrow">READER RATING</span><strong className="rating-large">{rating.count ? rating.average.toFixed(1) : '—'}<small>/ 3</small></strong><span className="rating-count">{rating.count ? `${rating.count} reader ratings` : 'Be the first to rate'}</span></div>
              <div className="rate-controls" aria-label="Rate from one to three stars">
                {[1, 2, 3].map((value) => <button key={value} className={`rate-star ${personalRating && personalRating >= value ? 'selected' : ''}`} aria-label={`Rate ${value} out of 3 stars`} aria-pressed={personalRating === value} onClick={() => onRate(book.id, value)}><Star size={21} fill={personalRating && personalRating >= value ? 'currentColor' : 'none'} /></button>)}
                <span>{personalRating ? 'Your rating' : 'Rate this book'}</span>
              </div>
            </div>}
            {isAuthenticated && <button className="button button-dark detail-chat-cta" onClick={() => setTab('chat')}><MessageCircle size={16} /> Visit the book’s Chat Room</button>}
          </div>
        </div> : <div className="chat-dialog-body">
          <div className="chat-room-heading"><span className="chat-room-icon"><MessageCircle size={19} /></span><div><span className="eyebrow">A ROOM FOR THIS STORY</span><h2 id="book-dialog-title">{book.title}</h2></div></div>
          <p className="chat-room-description">A thoughtful corner for readers to trade impressions, favorite passages, and questions.</p>
          {chatError && <p className="form-error" role="alert">{chatError}</p>}
          <div className="chat-messages" aria-live="polite">
            {chatLoading ? <div className="chat-empty"><strong>Loading the conversation…</strong></div> : messages.length === 0 ? <div className="chat-empty"><span>✳</span><strong>The conversation starts with you.</strong><p>Leave the first note about {book.title}.</p></div> : messages.map((message) => <div className="chat-message" key={message.id}><span className="avatar avatar-you">{message.user.name.slice(0, 1).toUpperCase()}</span><div><span className="chat-message-author">{message.user.name} <small>{new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(message.createdAt))}</small></span><p>{message.content}</p></div>{message.user.id === user?.id && <button className="icon-button quiet-icon" onClick={() => void deleteMessage(message.id)} aria-label="Delete your message"><Trash2 size={15} /></button>}</div>)}
          </div>
          <form className="chat-compose" onSubmit={(event) => void sendMessage(event)}><label className="sr-only" htmlFor="book-chat-message">Write a message in this book’s Chat Room</label><input id="book-chat-message" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Share a thought about this book…" /><button className="chat-send" type="submit" disabled={!draft.trim() || sending || !roomId} aria-label="Send message"><Send size={17} /></button></form>
          <p className="chat-room-guideline">A kind room makes for a good conversation.</p>
        </div>}
      </section>
    </div>
  );
}
