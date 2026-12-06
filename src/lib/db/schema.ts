import {
  pgTable,
  text,
  integer,
  timestamp,
  boolean,
  jsonb,
  uuid,
  pgEnum,
  index,
  uniqueIndex,
  primaryKey,
  real,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

/* ───────────── Enums ───────────── */

// 'helper' = a tutor on our team. Tutor accounts are created by an admin.
export const roleEnum = pgEnum('user_role', ['student', 'helper']);

// Kept for tutor accounts: only 'approved' tutors are listed and can be assigned.
export const helperStatusEnum = pgEnum('helper_status', ['none', 'pending', 'approved', 'rejected']);

export const currencyEnum = pgEnum('currency', ['USD', 'AUD', 'NZD', 'GBP', 'EUR', 'NPR', 'INR']);

export const levelEnum = pgEnum('academic_level', [
  'high_school',
  'undergraduate',
  'postgraduate',
  'phd',
  'professional',
]);

/** The kind of assignment a student needs help with (also the category of a solved problem). */
export const helpTypeEnum = pgEnum('help_type', [
  'coding',
  'essay',
  'problem_set',
  'lab_report',
  'project',
  'exam_prep',
  'other',
  'report',
  'thesis',
  'summary',
  'paraphrasing',
  'presentation',
  'documentation',
  'website',
  'app_development',
]);

/**
 * submitted → quoted ⇄ countered → agreed → completed
 * (or declined by the team / cancelled by the student before agreement)
 */
export const requestStatusEnum = pgEnum('request_status', [
  'submitted',
  'quoted',
  'countered',
  'agreed',
  'completed',
  'declined',
  'cancelled',
]);

export const quoteAuthorEnum = pgEnum('quote_author', ['team', 'student']);
export const quoteStatusEnum = pgEnum('quote_status', ['pending', 'accepted', 'countered', 'rejected']);

export const contractStatusEnum = pgEnum('contract_status', [
  'awaiting_tutor',
  'active',
  'delivered',
  'revision',
  'completed',
  'cancelled',
  'disputed',
]);

export const messageKindEnum = pgEnum('message_kind', ['message', 'delivery', 'system']);

export type Attachment = { url: string; name: string };

/* ───────────── Users ───────────── */

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    email: text('email').notNull(), // always lower-case
    // Sign-in is Google-only. Set on first Google sign-in; tutors added by an
    // admin are linked by their (verified) email the first time they sign in.
    googleId: text('google_id'),
    role: roleEnum('role').notNull().default('student'),
    avatarUrl: text('avatar_url'),
    phone: text('phone'),
    institution: text('institution'),
    country: text('country'),
    currency: currencyEnum('currency').notNull().default('USD'),
    timezone: text('timezone'), // IANA name from the browser, e.g. Australia/Sydney
    // Tutor profile
    headline: text('headline'),
    bio: text('bio'),
    education: text('education'),
    yearsExperience: integer('years_experience'),
    languages: text('languages'),
    helperStatus: helperStatusEnum('helper_status').notNull().default('none'),
    // Denormalised stats, recalculated on review / completion
    ratingAvg: real('rating_avg').notNull().default(0),
    ratingCount: integer('rating_count').notNull().default(0),
    completedCount: integer('completed_count').notNull().default(0),
    isSuspended: boolean('is_suspended').notNull().default(false),
    // Null until the user finishes onboarding (country, currency, terms & integrity policy).
    termsAcceptedAt: timestamp('terms_accepted_at', { withTimezone: true }),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    emailIdx: uniqueIndex('users_email_idx').on(t.email),
    googleIdx: uniqueIndex('users_google_idx').on(t.googleId),
    roleIdx: index('users_role_idx').on(t.role, t.helperStatus),
  })
);

/* ───────────── Subjects ───────────── */

export const subjects = pgTable(
  'subjects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description'),
    icon: text('icon').notNull().default('BookOpen'), // lucide icon name
    group: text('group').notNull().default('Other'),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ slugIdx: uniqueIndex('subjects_slug_idx').on(t.slug) })
);

export const helperSubjects = pgTable(
  'helper_subjects',
  {
    helperId: uuid('helper_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
  },
  (t) => ({ pk: primaryKey({ columns: [t.helperId, t.subjectId] }) })
);

/* ───────────── Requests (what a student submits; private to them and the team) ───────────── */

export const requests = pgTable(
  'requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id').references(() => subjects.id),
    preferredHelperId: uuid('preferred_helper_id').references(() => users.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    description: text('description').notNull(),
    level: levelEnum('level').notNull().default('undergraduate'),
    helpType: helpTypeEnum('help_type').notNull().default('other'),
    currency: currencyEnum('currency').notNull().default('USD'),
    // What the student offers to pay (minor units). Always negotiable: it is also the first quote in the thread.
    offerAmount: integer('offer_amount').notNull(),
    deadline: timestamp('deadline', { withTimezone: true }).notNull(),
    attachments: jsonb('attachments').$type<Attachment[]>().notNull().default([]),
    status: requestStatusEnum('status').notNull().default('submitted'),
    counterCount: integer('counter_count').notNull().default(0),
    agreedAmount: integer('agreed_amount'), // minor units
    declineReason: text('decline_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    statusIdx: index('requests_status_idx').on(t.status, t.createdAt),
    studentIdx: index('requests_student_idx').on(t.studentId),
    subjectIdx: index('requests_subject_idx').on(t.subjectId),
  })
);

/* ───────────── Quotes (the price negotiation: team quotes ⇄ student counter-offers) ───────────── */

export const quotes = pgTable(
  'quotes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    requestId: uuid('request_id')
      .notNull()
      .references(() => requests.id, { onDelete: 'cascade' }),
    author: quoteAuthorEnum('author').notNull(),
    amount: integer('amount').notNull(), // minor units, in the request's currency
    turnaroundDays: integer('turnaround_days').notNull(),
    note: text('note'),
    status: quoteStatusEnum('status').notNull().default('pending'),
    respondedAt: timestamp('responded_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ requestIdx: index('quotes_request_idx').on(t.requestId, t.createdAt) })
);

/* ───────────── Contracts (an agreed request: tutor assignment + workspace) ───────────── */

export const contracts = pgTable(
  'contracts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    number: text('number').notNull(),
    requestId: uuid('request_id')
      .notNull()
      .references(() => requests.id),
    quoteId: uuid('quote_id')
      .notNull()
      .references(() => quotes.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id),
    helperId: uuid('helper_id').references(() => users.id), // null until the team assigns a tutor
    amount: integer('amount').notNull(), // agreed price, minor units
    currency: currencyEnum('currency').notNull(),
    status: contractStatusEnum('status').notNull().default('awaiting_tutor'),
    revisionCount: integer('revision_count').notNull().default(0),
    dueAt: timestamp('due_at', { withTimezone: true }).notNull(),
    assignedAt: timestamp('assigned_at', { withTimezone: true }),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    disputeReason: text('dispute_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    numberIdx: uniqueIndex('contracts_number_idx').on(t.number),
    requestIdx: uniqueIndex('contracts_request_idx').on(t.requestId),
    studentIdx: index('contracts_student_idx').on(t.studentId),
    helperIdx: index('contracts_helper_idx').on(t.helperId),
  })
);

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contractId: uuid('contract_id')
      .notNull()
      .references(() => contracts.id, { onDelete: 'cascade' }),
    senderId: uuid('sender_id').references(() => users.id),
    kind: messageKindEnum('kind').notNull().default('message'),
    body: text('body').notNull(),
    attachments: jsonb('attachments').$type<Attachment[]>().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ contractIdx: index('messages_contract_idx').on(t.contractId, t.createdAt) })
);

export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contractId: uuid('contract_id')
      .notNull()
      .references(() => contracts.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id),
    helperId: uuid('helper_id')
      .notNull()
      .references(() => users.id),
    rating: integer('rating').notNull(),
    comment: text('comment').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    contractIdx: uniqueIndex('reviews_contract_idx').on(t.contractId),
    helperIdx: index('reviews_helper_idx').on(t.helperId),
  })
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    body: text('body'),
    href: text('href'),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ userIdx: index('notifications_user_idx').on(t.userId, t.createdAt) })
);

export const inquiries = pgTable('inquiries', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  topic: text('topic').notNull(),
  message: text('message').notNull(),
  isResolved: boolean('is_resolved').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

/* ───────────── Solved problems (public worked examples, managed in /admin/problems) ───────────── */

export const solvedProblems = pgTable(
  'solved_problems',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    category: helpTypeEnum('category').notNull(),
    subjectId: uuid('subject_id').references(() => subjects.id, { onDelete: 'set null' }),
    level: levelEnum('level').notNull().default('undergraduate'),
    summary: text('summary'), // one or two lines for cards and meta description
    problem: text('problem').notNull(), // light markdown: paragraphs, headings, lists, `code`, ``` fences
    solution: text('solution').notNull(),
    tutorId: uuid('tutor_id').references(() => users.id, { onDelete: 'set null' }), // credited author
    isPublished: boolean('is_published').notNull().default(false),
    // Denormalised, recalculated after every rating / comment change
    ratingAvg: real('rating_avg').notNull().default(0),
    ratingCount: integer('rating_count').notNull().default(0),
    commentCount: integer('comment_count').notNull().default(0),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    slugIdx: uniqueIndex('solved_problems_slug_idx').on(t.slug),
    listIdx: index('solved_problems_list_idx').on(t.isPublished, t.publishedAt),
  })
);

/** One rating per user per problem (re-rating updates it). */
export const problemRatings = pgTable(
  'problem_ratings',
  {
    problemId: uuid('problem_id')
      .notNull()
      .references(() => solvedProblems.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.problemId, t.userId] }) })
);

export const problemComments = pgTable(
  'problem_comments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    problemId: uuid('problem_id')
      .notNull()
      .references(() => solvedProblems.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    isHidden: boolean('is_hidden').notNull().default(false), // hidden by an admin
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ problemIdx: index('problem_comments_problem_idx').on(t.problemId, t.createdAt) })
);

/* ───────────── Relations ───────────── */

export const usersRelations = relations(users, ({ many }) => ({
  subjects: many(helperSubjects),
  requests: many(requests),
}));

export const helperSubjectsRelations = relations(helperSubjects, ({ one }) => ({
  helper: one(users, { fields: [helperSubjects.helperId], references: [users.id] }),
  subject: one(subjects, { fields: [helperSubjects.subjectId], references: [subjects.id] }),
}));

export const requestsRelations = relations(requests, ({ one, many }) => ({
  student: one(users, { fields: [requests.studentId], references: [users.id] }),
  subject: one(subjects, { fields: [requests.subjectId], references: [subjects.id] }),
  quotes: many(quotes),
}));

export const quotesRelations = relations(quotes, ({ one }) => ({
  request: one(requests, { fields: [quotes.requestId], references: [requests.id] }),
}));

export const contractsRelations = relations(contracts, ({ one, many }) => ({
  request: one(requests, { fields: [contracts.requestId], references: [requests.id] }),
  quote: one(quotes, { fields: [contracts.quoteId], references: [quotes.id] }),
  student: one(users, { fields: [contracts.studentId], references: [users.id], relationName: 'student' }),
  helper: one(users, { fields: [contracts.helperId], references: [users.id], relationName: 'helper' }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  contract: one(contracts, { fields: [messages.contractId], references: [contracts.id] }),
  sender: one(users, { fields: [messages.senderId], references: [users.id] }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  student: one(users, { fields: [reviews.studentId], references: [users.id] }),
  helper: one(users, { fields: [reviews.helperId], references: [users.id] }),
  contract: one(contracts, { fields: [reviews.contractId], references: [contracts.id] }),
}));

export type User = typeof users.$inferSelect;
export type Subject = typeof subjects.$inferSelect;
export type Request = typeof requests.$inferSelect;
export type Quote = typeof quotes.$inferSelect;
export type Contract = typeof contracts.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Currency = (typeof currencyEnum.enumValues)[number];
export type SolvedProblem = typeof solvedProblems.$inferSelect;
