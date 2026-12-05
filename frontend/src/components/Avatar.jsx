import { getAssetUrl } from '../utils/formatters';

const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-20 w-20 text-2xl',
};

const Avatar = ({ src, name = 'User', size = 'md', className = '' }) => {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  if (src) {
    return (
      <img
        src={getAssetUrl(src)}
        alt={name}
        className={`${sizeClass} rounded-xl object-cover ring-2 ring-violet-500/20 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/90 to-indigo-600/90 font-semibold text-white ring-2 ring-violet-500/20 ${className}`}
    >
      {initials || 'U'}
    </div>
  );
};

export default Avatar;
