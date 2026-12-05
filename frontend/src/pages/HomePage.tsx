import { useMemo, useState, type FormEvent } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Feather, Send, Sparkles } from 'lucide-react';
import BookCard from '../components/BookCard';
import BookCover from '../components/BookCover';
import PostCard from '../components/PostCard';
import { categories, type Book, type CommunityPost } from '../features/library/model';

type HomePageProps = {
  books: Book[];
  posts: CommunityPost[];
  savedBookIds: string[];
  savedPostIds: string[];
  likedPostIds: string[];
  ratings: Record<string, number>;
  query: string;
  readerName: string;
  onToggleBook: (id: string) => void;
  onTogglePost: (id: string) => void;
  onLikePost: (id: string) => void;
  onOpenBook: (book: Book, tab?: 'details' | 'chat') => void;
  onCreatePost: (body: string) => void;
};

export default function HomePage(props: HomePageProps) {
  const [category, setCategory] = useState('All books');
  const [draft, setDraft] = useState('');
  const featuredBook = props.books[0];
  const filteredBooks = useMemo(() => props.books.filter((book) => {
    const matchesCategory = category === 'All books' || book.category.toLowerCase().includes(category.toLowerCase());
    const matchesQuery = `${book.title} ${book.author} ${book.category}`.toLowerCase().includes(props.query.toLowerCase());
    return matchesCategory && matchesQuery;
  }), [props.books, props.query, category]);
  const filteredPosts = useMemo(() => props.posts.filter((post) => `${post.author} ${post.body} ${post.book ?? ''}`.toLowerCase().includes(props.query.toLowerCase())), [props.posts, props.query]);

  function shareThought(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    props.onCreatePost(text);
    setDraft('');
  }

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="hero-copy">
          <span className="eyebrow eyebrow-light"><Sparkles size={13} /> YOUR READER’S COMMON</span>
          <h1>Make yourself<br />at home in a <em>story.</em></h1>
          <p>Good books have a way of bringing us together. Find your next read, then find your people.</p>
          <button className="button button-lime" onClick={() => document.getElementById('discover')?.scrollIntoView({ behavior: 'smooth' })}>Wander the shelves <ArrowDownRight size={16} /></button>
          <div className="hero-footnote"><span className="hero-spark">✳</span> A little more wonder, one page at a time.</div>
        </div>
        {featuredBook && <button className="hero-feature" onClick={() => props.onOpenBook(featuredBook)} aria-label={`Explore featured book ${featuredBook.title}`}>
          <span className="feature-label">ON THE READING TABLE <ArrowUpRight size={14} /></span>
          <BookCover book={featuredBook} className="feature-cover" />
          <span className="feature-caption"><span>THIS WEEK’S LITTLE GEM</span><strong>{featuredBook.title}</strong><small>by {featuredBook.author}</small></span>
          <span className="feature-orbit" aria-hidden="true">✳</span>
        </button>}
        <span className="hero-edition">VOL. 01 &nbsp;·&nbsp; A LIBRARY IN GOOD COMPANY</span>
      </section>

      <section className="section-block" id="discover">
        <div className="section-heading-row">
          <div><span className="eyebrow">A SHELF WORTH WANDERING</span><h2>Find your next <em>favorite.</em></h2></div>
          <span className="section-side-note">Picked by readers, kept for readers <ArrowDownRight size={16} /></span>
        </div>
        <div className="category-row" role="group" aria-label="Filter books by category">
          {categories.map((item) => <button key={item} className={`category-chip ${category === item ? 'selected' : ''}`} onClick={() => setCategory(item)}>{item}</button>)}
        </div>
        {filteredBooks.length > 0 ? <div className="book-grid">
          {filteredBooks.map((book, index) => <div className={`book-grid-item book-grid-item-${index % 3}`} key={book.id}>
            <BookCard book={book} saved={props.savedBookIds.includes(book.id)} personalRating={props.ratings[book.id]} onToggleFavorite={props.onToggleBook} onOpen={props.onOpenBook} />
          </div>)}
        </div> : <div className="empty-state compact-empty"><span className="empty-icon"><Feather size={22} /></span><h3>No books on this shelf just yet.</h3><p>Try another search or category.</p></div>}
      </section>

      <section className="section-block community-section">
        <div className="section-heading-row community-heading">
          <div><span className="eyebrow">PAGES FROM THE COMMUNITY</span><h2>What readers are <em>keeping.</em></h2></div>
          <span className="reader-count-note"><span className="online-dot" /> NOTES FROM YOUR READER CIRCLE</span>
        </div>
        <form className="share-note-card" onSubmit={shareThought}>
          <span className="share-note-avatar">{props.readerName.slice(0, 1).toUpperCase()}</span>
          <div className="share-note-fields"><label className="sr-only" htmlFor="share-note">Share a reading thought</label><textarea id="share-note" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="What’s on your mind, reader? Share a passage, a feeling, a little discovery…" rows={2} /><div className="share-note-actions"><span><Feather size={14} /> Keep it kind. Keep it curious.</span><button className="button button-dark button-small" type="submit" disabled={!draft.trim()}><Send size={14} /> Share a note</button></div></div>
        </form>
        {filteredPosts.length > 0 ? <div className="post-grid">
          {filteredPosts.map((post, index) => <div className={`post-grid-item post-grid-item-${index % 2}`} key={post.id}>
            <PostCard post={post} saved={props.savedPostIds.includes(post.id)} liked={props.likedPostIds.includes(post.id)} onToggleFavorite={props.onTogglePost} onLike={props.onLikePost} />
          </div>)}
        </div> : <div className="empty-state compact-empty"><span className="empty-icon"><Feather size={22} /></span><h3>No reader notes found.</h3><p>Be the first to leave one on this shelf.</p></div>}
        <div className="community-endnote"><span />THE BEST STORIES ARE BETTER SHARED<span /></div>
      </section>

      <footer className="app-footer"><span>BOOKSCIAL</span><span>Read. Share. Discuss. Connect.</span><button className="footer-back-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Back to top <ArrowRight size={14} /></button></footer>
    </div>
  );
}
