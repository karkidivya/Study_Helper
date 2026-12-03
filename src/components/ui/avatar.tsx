import { cn, initials } from '@/lib/utils';

const palette = [
  'bg-[hsl(222_58%_24%)]',
  'bg-[hsl(190_55%_30%)]',
  'bg-[hsl(152_45%_30%)]',
  'bg-[hsl(265_35%_38%)]',
  'bg-[hsl(14_60%_42%)]',
  'bg-[hsl(330_40%_38%)]',
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Avatar({
  name,
  src,
  size = 40,
  className,
}: {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size, fontSize: size * 0.38 };
  if (src) {
    return <img src={src} alt={name} style={style} className={cn('rounded-full object-cover shrink-0', className)} />;
  }
  return (
    <span
      aria-hidden
      style={style}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white',
        palette[hash(name) % palette.length],
        className
      )}
    >
      {initials(name)}
    </span>
  );
}
