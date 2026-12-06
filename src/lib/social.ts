/**
 * Social media and chat links, shown as the floating buttons in the bottom-right
 * corner of every public page and on the contact page. Profiles are also listed
 * for search engines (Organization `sameAs`).
 *
 * Only the networks in SHOWN get a button. Of those, an empty link is hidden in
 * production; in development it shows faded so you can see where it will go.
 */

/** Full profile URLs, e.g. https://www.facebook.com/yourpage */
export const SOCIAL_LINKS = {
  instagram: '',
  facebook: '',
  tiktok: '',
  youtube: '',
  linkedin: '',
} as const;

/** Chat numbers: full international number, digits only, e.g. 9779800000000 */
export const CHAT_NUMBERS = {
  viber: '',
  whatsapp: '9779863867235', // +977 9863867235
} as const;

/** Pre-filled first message when a student opens WhatsApp. */
export const WHATSAPP_MESSAGE = 'Hi StudyBridge! I’d like some help understanding my assignment.';

export type SocialNetwork = keyof typeof SOCIAL_LINKS;
export type ChatApp = keyof typeof CHAT_NUMBERS;

/**
 * Buttons shown for now. To show another one later, add 'facebook', 'tiktok',
 * 'linkedin' or 'viber' here and fill in its link or number above.
 */
export const SHOWN: readonly (SocialNetwork | ChatApp)[] = ['instagram', 'youtube', 'whatsapp'];

export const isShown = (k: SocialNetwork | ChatApp) => SHOWN.includes(k);

export const SOCIAL_LABELS: Record<SocialNetwork | ChatApp, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  linkedin: 'LinkedIn',
  viber: 'Viber',
  whatsapp: 'WhatsApp',
};

const digits = (n: string) => n.replace(/[^0-9]/g, '');

/** Link that opens a chat with us, or null when the number isn't set. */
export function chatLink(app: ChatApp): string | null {
  const n = isShown(app) ? digits(CHAT_NUMBERS[app]) : '';
  if (!n) return null;
  return app === 'whatsapp' ? `https://wa.me/${n}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}` : `viber://chat?number=%2B${n}`;
}

/** Profiles that have a link, in display order. */
export const socialProfiles = () =>
  (Object.keys(SOCIAL_LINKS) as SocialNetwork[]).filter((k) => isShown(k) && SOCIAL_LINKS[k]).map((k) => SOCIAL_LINKS[k] as string);
