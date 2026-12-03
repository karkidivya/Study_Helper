/** Display labels for enums. Keep keys in sync with the pgEnums in db/schema.ts. */

export const LEVELS = {
  school: 'School (up to SEE)',
  plus2: '+2 / A-Levels',
  bachelors: "Bachelor's",
  masters: "Master's",
  phd: 'PhD',
  professional: 'Professional',
} as const;
export type Level = keyof typeof LEVELS;

export const HELP_TYPES = {
  explanation: { label: 'Concept explanation', hint: 'Understand the theory and how to approach it' },
  tutoring: { label: 'Live tutoring session', hint: 'One-to-one video or chat session' },
  project_guidance: { label: 'Project guidance', hint: 'Structure, milestones and feedback on your project' },
  proofreading: { label: 'Proofreading & editing', hint: 'Grammar, clarity, structure and citations' },
  research: { label: 'Research support', hint: 'Finding sources, literature review direction' },
  exam_prep: { label: 'Exam preparation', hint: 'Practice questions, revision plans, mock tests' },
  coding_help: { label: 'Code review & debugging', hint: 'Walkthroughs and reviews of your code' },
} as const;
export type HelpType = keyof typeof HELP_TYPES;

export const REQUEST_STATUS = {
  open: { label: 'Open for offers', tone: 'success' },
  hired: { label: 'Helper hired', tone: 'primary' },
  completed: { label: 'Completed', tone: 'muted' },
  cancelled: { label: 'Cancelled', tone: 'destructive' },
} as const;

export const CONTRACT_STATUS = {
  awaiting_payment: { label: 'Awaiting payment', tone: 'accent' },
  active: { label: 'In progress', tone: 'primary' },
  delivered: { label: 'Delivered — review', tone: 'accent' },
  revision: { label: 'Revision requested', tone: 'accent' },
  completed: { label: 'Completed', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'muted' },
  disputed: { label: 'In dispute', tone: 'destructive' },
} as const;
export type ContractStatus = keyof typeof CONTRACT_STATUS;

export const MAX_REVISIONS = 2;
