import { useMemo, useState } from 'react';
import { Bookmark, Heart, Sparkles } from 'lucide-react';
import BookCard from '../components/BookCard';
import PostCard from '../components/PostCard';
import type { Book, CommunityPost } from '../features/library/model';

type FavoritePageProps = {
  books: Book[];
  posts: CommunityPost[];
  savedBookIds: string[];
  savedPostIds: string[];
  likedPostIds: string[];
  ratings: Record<string, number>;
  query: string;
  onToggleBook: (id: string) => void;
  onTogglePost: (id: string) => void;
  onLikePost: (id: string) => void;
  onOpenBook: (book: Book, tab?: 'details' | 'chat') => void;
};

export default function FavoritePage(props: FavoritePageProps) {
  const [shelf, setShelf] = useState<'books' | 'notes'>('books');
  const savedBooks = useMemo(() => props.books.filter((book) => props.savedBookIds.includes(book.id) && `${book.title} ${book.author}`.toLowerCase().includes(props.query.toLowerCase())), [props.books, props.savedBookIds, props.query]);
  const savedPosts = useMemo(() => props.posts.filter((post) => props.savedPostIds.includes(post.id) && `${post.author} ${post.body} ${post.book ?? ''}`.toLowerCase().includes(props.query.toLowerCase())), [props.posts, props.savedPostIds, props.query]);

  return (
    <div className="inner-page">
      <div className="page-intro-row"><div><span className="eyebrow">YOUR PERSONAL COLLECTION</span><h1>The things you <em>keep.</em></h1><p>A little shelf for the books and thoughts you want to come back to.</p></div><span className="page-intro-mark"><Heart size={27} /></span></div>
      <div className="favorite-count-row"><span><strong>{savedBooks.length + savedPosts.length}</strong> saved for later</span><span className="fine-rule" /><span className="hand-note"><Sparkles size={14} /> Collected with care</span></div>
      <div className="shelf-tabs" role="tablist" aria-label="Saved items">
        <button role="tab" aria-selected={shelf === 'books'} className={shelf === 'books' ? 'active' : ''} onClick={() => setShelf('books')}><Bookmark size={16} /> Books <span>{savedBooks.length}</span></button>
        <button role="tab" aria-selected={shelf === 'notes'} className={shelf === 'notes' ? 'active' : ''} onClick={() => setShelf('notes')}><Heart size={16} /> Reader notes <span>{savedPosts.length}</span></button>
      </div>
      {shelf === 'books' ? savedBooks.length > 0 ? <div className="book-grid favorite-grid">{savedBooks.map((book, index) => <div className={`book-grid-item book-grid-item-${index % 3}`} key={book.id}><BookCard book={book} saved personalRating={props.ratings[book.id]} onToggleFavorite={props.onToggleBook} onOpen={props.onOpenBook} /></div>)}</div> : <div className="empty-state"><span className="empty-icon"><Bookmark size={23} /></span><h2>Your book shelf is still waiting.</h2><p>Save a book from Home and it’ll find a place here.</p></div> : savedPosts.length > 0 ? <div className="post-grid">{savedPosts.map((post, index) => <div className={`post-grid-item post-grid-item-${index % 2}`} key={post.id}><PostCard post={post} saved liked={props.likedPostIds.includes(post.id)} onToggleFavorite={props.onTogglePost} onLike={props.onLikePost} /></div>)}</div> : <div className="empty-state"><span className="empty-icon"><Heart size={23} /></span><h2>No reader notes saved yet.</h2><p>Keep a thought you love by saving it from Home.</p></div>}
    </div>
  );
}
