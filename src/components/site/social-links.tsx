import { Facebook, Instagram, Linkedin, MessageCircle, Phone, Youtube } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SOCIAL_LABELS, SOCIAL_LINKS, chatLink, isShown, type SocialNetwork } from '@/lib/social';

// TikTok glyph (Lucide doesn't ship one). Inline SVG so it inherits currentColor.
export function TiktokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.05z" />
    </svg>
  );
}

type Icon = (p: { className?: string }) => React.ReactNode;

const NETWORKS: Record<SocialNetwork, { icon: Icon; brand: string; style?: React.CSSProperties }> = {
  instagram: { icon: Instagram, brand: '', style: { background: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fd5949 45%, #d6249f 60%, #285AEB 90%)' } },
  facebook: { icon: Facebook, brand: 'bg-[#1877F2]' },
  tiktok: { icon: TiktokIcon, brand: 'bg-black' },
  youtube: { icon: Youtube, brand: 'bg-[#FF0000]' },
  linkedin: { icon: Linkedin, brand: 'bg-[#0A66C2]' },
};

const SHOW_PLACEHOLDERS = process.env.NODE_ENV !== 'production';
const PLACEHOLDER = 'cursor-help opacity-60';
const hint = (label: string) => `${label}: add it in src/lib/social.ts`;

/**
 * Floating stack of social and chat buttons in the bottom-right corner, as on
 * nepal-shop: brand-coloured circles, with the WhatsApp pill at the bottom.
 */
export function FloatingSocial() {
  const networks = (Object.keys(SOCIAL_LINKS) as SocialNetwork[]).filter((k) => isShown(k) && (SOCIAL_LINKS[k] || SHOW_PLACEHOLDERS));
  const viber = chatLink('viber');
  const whatsapp = chatLink('whatsapp');
  const showViber = !!viber || (SHOW_PLACEHOLDERS && isShown('viber'));
  const showWhatsapp = !!whatsapp || (SHOW_PLACEHOLDERS && isShown('whatsapp'));
  if (!networks.length && !showViber && !showWhatsapp) return null;

  const circle = 'flex h-10 w-10 items-center justify-center rounded-full text-white shadow-md ring-2 ring-white/70 transition-transform hover:scale-110';

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 print:hidden" aria-label="Contact us on social media">
      {networks.map((k) => {
        const { icon: I, brand, style } = NETWORKS[k];
        const href = SOCIAL_LINKS[k];
        return href ? (
          <a key={k} href={href} target="_blank" rel="noopener noreferrer" aria-label={SOCIAL_LABELS[k]} title={SOCIAL_LABELS[k]} className={cn(circle, brand)} style={style}>
            <I className="h-[18px] w-[18px]" />
          </a>
        ) : (
          <span key={k} aria-hidden="true" title={hint(SOCIAL_LABELS[k])} className={cn(circle, brand, PLACEHOLDER)} style={style}>
            <I className="h-[18px] w-[18px]" />
          </span>
        );
      })}
      {showViber &&
        (viber ? (
          <a href={viber} aria-label="Chat on Viber" title="Viber" className={cn(circle, 'bg-[#7360F2]')}>
            <Phone className="h-[18px] w-[18px]" />
          </a>
        ) : (
          <span aria-hidden="true" title={hint('Viber number')} className={cn(circle, 'bg-[#7360F2]', PLACEHOLDER)}>
            <Phone className="h-[18px] w-[18px]" />
          </span>
        ))}
      {showWhatsapp && (
        <a
          href={whatsapp ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
          aria-hidden={whatsapp ? undefined : true}
          title={whatsapp ? 'WhatsApp' : hint('WhatsApp number')}
          className={cn(
            'flex items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-2.5 text-sm font-semibold text-white shadow-lg ring-2 ring-white/70 transition-transform hover:scale-105',
            !whatsapp && PLACEHOLDER,
          )}
        >
          <MessageCircle className="h-[18px] w-[18px]" />
          <span className="hidden sm:inline">Chat with us</span>
        </a>
      )}
    </div>
  );
}

/** Row of outlined icons (contact page). Only networks with a link are shown. */
export function SocialLinks({ heading, className }: { heading?: string; className?: string }) {
  const networks = (Object.keys(SOCIAL_LINKS) as SocialNetwork[]).filter((k) => isShown(k) && (SOCIAL_LINKS[k] || SHOW_PLACEHOLDERS));
  if (!networks.length) return null;
  const base = 'grid h-9 w-9 place-items-center rounded-full border border-border text-foreground/80 transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground';
  return (
    <div className={className}>
      {heading && <p className="eyebrow mb-3">{heading}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {networks.map((k) => {
          const I = NETWORKS[k].icon;
          const href = SOCIAL_LINKS[k];
          return href ? (
            <a key={k} href={href} target="_blank" rel="noopener noreferrer" aria-label={SOCIAL_LABELS[k]} title={SOCIAL_LABELS[k]} className={base}>
              <I className="h-4 w-4" />
            </a>
          ) : (
            <span key={k} aria-hidden="true" title={hint(SOCIAL_LABELS[k])} className={cn(base, 'cursor-help border-dashed opacity-50')}>
              <I className="h-4 w-4" />
            </span>
          );
        })}
      </div>
    </div>
  );
}
