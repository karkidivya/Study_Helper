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

export const roleEnum = pgEnum('user_role', ['student', 'helper']);

// Helper verification lifecycle. Only 'approved' helpers can send offers.
export const helperStatusEnum = pgEnum('helper_status', ['none', 'pending', 'approved', 'rejected']);

export const levelEnum = pgEnum('academic_level', [
  'school',
  'plus2',
  'bachelors',
  'masters',
  'phd',
  'professional',
]);

export const helpTypeEnum = pgEnum('help_type', [
  'tutoring',
  'explanation',
  'proofreading',
  'project_guidance',
  'research',
  'exam_prep',
  'coding_help',
]);

export const requestStatusEnum = pgEnum('request_status', [
  'open',
  'hired',
  'completed',
  'cancelled',
]);

export const offerStatusEnum = pgEnum('offer_status', ['pending', 'accepted', 'declined', 'withdrawn']);

export const contractStatusEnum = pgEnum('contract_status', [
  'awaiting_payment',
  'active',
  'delivered',
  'revision',
  'completed',
  'cancelled',
  'disputed',
]);

export const paymentStatusEnum = pgEnum('payment_status', ['unpaid', 'paid', 'refunded', 'failed']);
export const paymentMethodEnum = pgEnum('payment_method', ['esewa', 'khalti', 'demo']);
export const payoutStatusEnum = pgEnum('payout_status', ['held', 'released', 'refunded']);
export const messageKindEnum = pgEnum('message_kind', ['message', 'delivery', 'system']);

export type Attachment = { url: string; name: string };

/* ───────────── Users ───────────── */

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: roleEnum('role').notNull().default('student'),
    avatarUrl: text('avatar_url'),
    phone: text('phone'),
    institution: text('institution'),
    country: text('country').default('Nepal'),
    // Helper profile
    headline: text('headline'),
    bio: text('bio'),
    education: text('education'),
    yearsExperience: integer('years_experience'),
    hourlyRate: integer('hourly_rate'), // paisa
    languages: text('languages'),
    helperStatus: helperStatusEnum('helper_status').notNull().default('none'),
    // Denormalised stats, recalculated on review / completion
    ratingAvg: real('rating_avg').notNull().default(0),
    ratingCount: integer('rating_count').notNull().default(0),
    completedCount: integer('completed_count').notNull().default(0),
    isSuspended: boolean('is_suspended').notNull().default(false),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    emailIdx: uniqueIndex('users_email_idx').on(t.email),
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

/* ───────────── Requests (what a student posts) ───────────── */

export const requests = pgTable(
  'requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id').references(() => subjects.id),
    title: text('title').notNull(),
    description: text('description').notNull(),
    level: levelEnum('level').notNull().default('bachelors'),
    helpType: helpTypeEnum('help_type').notNull().default('explanation'),
    budgetMin: integer('budget_min').notNull(), // paisa
    budgetMax: integer('budget_max').notNull(), // paisa
    deadline: timestamp('deadline', { withTimezone: true }).notNull(),
    attachments: jsonb('attachments').$type<Attachment[]>().notNull().default([]),
    status: requestStatusEnum('status').notNull().default('open'),
    offerCount: integer('offer_count').notNull().default(0),
    viewCount: integer('view_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    statusIdx: index('requests_status_idx').on(t.status, t.createdAt),
    studentIdx: index('requests_student_idx').on(t.studentId),
    subjectIdx: index('requests_subject_idx').on(t.subjectId),
  })
);

/* ───────────── Offers (helper bids) ───────────── */

export const offers = pgTable(
  'offers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    requestId: uuid('request_id')
      .notNull()
      .references(() => requests.id, { onDelete: 'cascade' }),
    helperId: uuid('helper_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    amount: integer('amount').notNull(), // paisa
    deliveryDays: integer('delivery_days').notNull(),
    message: text('message').notNull(),
    status: offerStatusEnum('status').notNull().default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    uniq: uniqueIndex('offers_request_helper_idx').on(t.requestId, t.helperId),
    helperIdx: index('offers_helper_idx').on(t.helperId),
  })
);

/* ───────────── Contracts (a hired offer: payment + workspace) ───────────── */

export const contracts = pgTable(
  'contracts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    number: text('number').notNull(),
    requestId: uuid('request_id')
      .notNull()
      .references(() => requests.id),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id),
    helperId: uuid('helper_id')
      .notNull()
      .references(() => users.id),
    amount: integer('amount').notNull(), // helper's price, paisa
    serviceFee: integer('service_fee').notNull(), // platform fee paid by student, paisa
    total: integer('total').notNull(), // amount + serviceFee
    status: contractStatusEnum('status').notNull().default('awaiting_payment'),
    paymentMethod: paymentMethodEnum('payment_method'),
    paymentStatus: paymentStatusEnum('payment_status').notNull().default('unpaid'),
    paymentReference: text('payment_reference'),
    payoutStatus: payoutStatusEnum('payout_status').notNull().default('held'),
    revisionCount: integer('revision_count').notNull().default(0),
    dueAt: timestamp('due_at', { withTimezone: true }).notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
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

/* ───────────── Relations ───────────── */

export const usersRelations = relations(users, ({ many }) => ({
  subjects: many(helperSubjects),
  requests: many(requests),
  offers: many(offers),
}));

export const helperSubjectsRelations = relations(helperSubjects, ({ one }) => ({
  helper: one(users, { fields: [helperSubjects.helperId], references: [users.id] }),
  subject: one(subjects, { fields: [helperSubjects.subjectId], references: [subjects.id] }),
}));

export const requestsRelations = relations(requests, ({ one, many }) => ({
  student: one(users, { fields: [requests.studentId], references: [users.id] }),
  subject: one(subjects, { fields: [requests.subjectId], references: [subjects.id] }),
  offers: many(offers),
}));

export const offersRelations = relations(offers, ({ one }) => ({
  request: one(requests, { fields: [offers.requestId], references: [requests.id] }),
  helper: one(users, { fields: [offers.helperId], references: [users.id] }),
}));

export const contractsRelations = relations(contracts, ({ one, many }) => ({
  request: one(requests, { fields: [contracts.requestId], references: [requests.id] }),
  offer: one(offers, { fields: [contracts.offerId], references: [offers.id] }),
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
export type Offer = typeof offers.$inferSelect;
export type Contract = typeof contracts.$inferSelect;
export type Message = typeof messages.$inferSelect;
