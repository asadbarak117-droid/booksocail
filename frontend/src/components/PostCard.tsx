import { Heart, MoreHorizontal } from 'lucide-react';
import type { CommunityPost } from '../features/library/model';

type PostCardProps = {
  post: CommunityPost;
  saved: boolean;
  liked: boolean;
  onToggleFavorite: (postId: string) => void;
  onLike: (postId: string) => void;
};

export default function PostCard({ post, saved, liked, onToggleFavorite, onLike }: PostCardProps) {
  return (
    <article className="post-card">
      <div className={`post-art ${post.tone}`}>
        <span className="post-art-stamp">NOTES FROM A READER</span>
        <span className="post-art-sun" aria-hidden="true" />
        <span className="post-art-caption">{post.book ? 'A page worth keeping' : 'Little rituals, lately'}</span>
      </div>
      <div className="post-card-content">
        <div className="post-byline-row">
          <div className={`avatar avatar-${post.tone}`} aria-hidden="true">{post.initials}</div>
          <div className="post-author"><strong>{post.author}</strong><span>{post.handle} · {post.time}</span></div>
          <button className="icon-button quiet-icon" aria-label="More post options"><MoreHorizontal size={18} /></button>
        </div>
        <p className="post-body">{post.body}</p>
        {post.book && <span className="post-book-tag">Reading notes · {post.book}</span>}
        <div className="post-actions">
          <button className={`post-action ${liked ? 'is-liked' : ''}`} onClick={() => onLike(post.id)} aria-pressed={liked}>
            <Heart size={16} fill={liked ? 'currentColor' : 'none'} /> {post.likes + (liked ? 1 : 0)}
          </button>
          <button className={`post-action save-post ${saved ? 'is-saved' : ''}`} onClick={() => onToggleFavorite(post.id)} aria-pressed={saved}>
            <Heart size={16} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>
    </article>
  );
}
