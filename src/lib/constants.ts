/** Display labels for enums. Keep keys in sync with the pgEnums in db/schema.ts. */

export const CURRENCIES = {
  USD: { label: 'US dollar', region: 'United States' },
  AUD: { label: 'Australian dollar', region: 'Australia' },
  NZD: { label: 'New Zealand dollar', region: 'New Zealand' },
  GBP: { label: 'British pound', region: 'United Kingdom' },
  EUR: { label: 'Euro', region: 'Europe' },
  NPR: { label: 'Nepalese rupee', region: 'Nepal' },
  INR: { label: 'Indian rupee', region: 'India' },
} as const;
export type CurrencyCode = keyof typeof CURRENCIES;
export const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];

/** Countries we serve, with the currency we default to for each. */
export const COUNTRIES: { name: string; currency: CurrencyCode }[] = [
  { name: 'Nepal', currency: 'NPR' },
  { name: 'Australia', currency: 'AUD' },
  { name: 'New Zealand', currency: 'NZD' },
  { name: 'United Kingdom', currency: 'GBP' },
  { name: 'Ireland', currency: 'EUR' },
  { name: 'Germany', currency: 'EUR' },
  { name: 'France', currency: 'EUR' },
  { name: 'Netherlands', currency: 'EUR' },
  { name: 'Spain', currency: 'EUR' },
  { name: 'Italy', currency: 'EUR' },
  { name: 'Other (Europe)', currency: 'EUR' },
  { name: 'India', currency: 'INR' },
  { name: 'United States', currency: 'USD' },
  { name: 'Canada', currency: 'USD' },
  { name: 'Other', currency: 'USD' },
];

/** Smallest offer / quote we accept, in whole units of each currency. */
export const MIN_PRICE: Record<CurrencyCode, number> = { USD: 15, AUD: 20, NZD: 25, GBP: 12, EUR: 14, NPR: 2000, INR: 1200 };
/** Largest offer / quote we accept, in whole units of each currency (about US$20,000). */
export const MAX_PRICE: Record<CurrencyCode, number> = { USD: 20000, AUD: 30000, NZD: 33000, GBP: 16000, EUR: 18000, NPR: 2700000, INR: 1700000 };

export const LEVELS = {
  high_school: 'High school / A-Levels / Year 11–12',
  undergraduate: 'Undergraduate',
  postgraduate: 'Postgraduate (taught)',
  phd: 'PhD / research degree',
  professional: 'Professional / CPD',
} as const;
export type Level = keyof typeof LEVELS;

/** Assignment types: what a request is about, and the category of a solved problem. Same keys as helpTypeEnum. Order = display order. */
export const HELP_TYPES = {
  essay: { label: 'Essays', short: 'Essays', hint: 'Planning, structure, argument and feedback on your draft' },
  report: { label: 'Reports & case studies', short: 'Reports', hint: 'Structure, analysis and feedback on your report' },
  thesis: { label: 'Thesis & dissertation', short: 'Thesis', hint: 'Proposal, chapter planning, methodology and feedback on your chapters' },
  summary: { label: 'Summaries & readings', short: 'Summaries', hint: 'Understand articles and chapters and learn to summarise them' },
  paraphrasing: { label: 'Paraphrasing & referencing', short: 'Paraphrasing', hint: 'Put sources into your own words and cite them correctly' },
  presentation: { label: 'Presentations', short: 'Presentations', hint: 'Structure, slide design and speaking practice' },
  documentation: { label: 'Documentation', short: 'Documentation', hint: 'Project docs, user manuals, READMEs and technical writing' },
  coding: { label: 'Coding & programming', short: 'Coding', hint: 'Debugging, code reviews, algorithms and walkthroughs of your code' },
  website: { label: 'Websites', short: 'Websites', hint: 'HTML, CSS, JavaScript, React, PHP, WordPress and deployment' },
  app_development: { label: 'App development', short: 'Apps', hint: 'Android, iOS, Flutter and React Native apps' },
  problem_set: { label: 'Maths & problem sets', short: 'Problem sets', hint: 'Step-by-step methods with similar worked examples' },
  lab_report: { label: 'Lab reports', short: 'Lab reports', hint: 'Data analysis, structure and discussion feedback' },
  project: { label: 'Projects & capstones', short: 'Projects', hint: 'Design, milestones and reviews of your progress' },
  exam_prep: { label: 'Exam preparation', short: 'Exam prep', hint: 'Practice questions, revision plans, mock tests' },
  other: { label: 'Something else', short: 'Other', hint: 'Any other subject or task: tell us in the description' },
} as const;
export type HelpType = keyof typeof HELP_TYPES;

export const REQUEST_STATUS = {
  submitted: { label: 'Awaiting reply', tone: 'accent' },
  quoted: { label: 'Quote received', tone: 'primary' },
  countered: { label: 'Counter-offer sent', tone: 'accent' },
  agreed: { label: 'Price agreed', tone: 'success' },
  completed: { label: 'Completed', tone: 'muted' },
  declined: { label: 'Declined', tone: 'destructive' },
  cancelled: { label: 'Cancelled', tone: 'muted' },
} as const;
export type RequestStatus = keyof typeof REQUEST_STATUS;
/** Request statuses where the price is still being negotiated. */
export const NEGOTIATING: RequestStatus[] = ['submitted', 'quoted', 'countered'];

export const QUOTE_STATUS = {
  pending: { label: 'Awaiting reply', tone: 'accent' },
  accepted: { label: 'Accepted', tone: 'success' },
  countered: { label: 'Countered', tone: 'muted' },
  rejected: { label: 'Closed', tone: 'muted' },
} as const;

export const CONTRACT_STATUS = {
  awaiting_tutor: { label: 'Assigning tutor', tone: 'accent' },
  active: { label: 'In progress', tone: 'primary' },
  delivered: { label: 'Delivered — review', tone: 'accent' },
  revision: { label: 'Follow-up requested', tone: 'accent' },
  completed: { label: 'Completed', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'muted' },
  disputed: { label: 'In dispute', tone: 'destructive' },
} as const;
export type ContractStatus = keyof typeof CONTRACT_STATUS;
export const OPEN_CONTRACT: ContractStatus[] = ['awaiting_tutor', 'active', 'delivered', 'revision', 'disputed'];

export const MAX_REVISIONS = 2;
/** How many counter-offers a student can make on one request. */
export const MAX_COUNTERS = 3;
