
import type { Author } from '../../data/opinion';

type AuthorAvatarProps = { author: Author; size?: 'sm' | 'md' | 'lg' };

const sizes = { sm: 'h-9 w-9 text-sm', md: 'h-12 w-12 text-base', lg: 'h-20 w-20 text-2xl' };

export function AuthorAvatar({ author, size = 'sm' }: AuthorAvatarProps) {
  if (author.avatar) {
    return <img src={author.avatar} alt="" className={`shrink-0 rounded-full object-cover ${sizes[size]}`} />;
  }
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-brand/10 font-display font-bold text-brand ${sizes[size]}`}
    >
      {author.name.replace(/^(ড\.|অধ্যাপক)\s*/, '').charAt(0)}
    </span>
  );
}
