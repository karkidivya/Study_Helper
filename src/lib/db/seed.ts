/**
 * Demo data: subjects, tutors, international students, requests at every stage
 * of the price negotiation, and engagements in every state (with messages and reviews).
 *
 *   npm run db:seed            # adds data if the DB is empty
 *   npm run db:seed -- --reset # wipes all tables first
 *
 * Sign-in is Google-only. Outside production the login page also offers one-click
 * demo logins for student@demo.test and helper@demo.test.
 */
import { config } from 'dotenv';
config({ path: ['.env.local', '.env'] });

import { sql } from 'drizzle-orm';
import { db } from './index';
import {
  contracts, helperSubjects, inquiries, messages, notifications, problemComments, problemRatings, quotes, requests, reviews, solvedProblems, subjects, users,
} from './schema';
import { SOLVED_PROBLEMS } from './seed-problems';
import type { Currency } from './schema';

const DAY = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * DAY);
const ahead = (days: number) => new Date(Date.now() + days * DAY);

/** Rough FX from a USD base price, rounded to a friendly number, in minor units. */
const FX: Record<Currency, number> = { USD: 1, AUD: 1.5, NZD: 1.65, GBP: 0.8, EUR: 0.92, NPR: 135, INR: 85 };
const price = (usd: number, c: Currency) => Math.round((usd * FX[c]) / 5) * 5 * 100;

const SUBJECTS = [
  ['English & Writing', 'Humanities & Languages', 'PenLine', 'Essays, reports, theses, summaries, paraphrasing and referencing.'],
  ['Computer Science', 'Engineering & IT', 'Code2', 'Programming, data structures, algorithms and databases.'],
  ['Web Development', 'Engineering & IT', 'Globe', 'HTML, CSS, JavaScript, React, PHP, WordPress and deployment.'],
  ['App Development', 'Engineering & IT', 'Smartphone', 'Android, iOS, Flutter and React Native apps.'],
  ['Nursing & Health', 'Health Sciences', 'Stethoscope', 'Care plans, case studies, pharmacology, public health and anatomy.'],
  ['Child & Early Childhood Education', 'Education', 'Baby', 'Child development, early learning, play-based pedagogy and education placements.'],
  ['Education & Teaching', 'Education', 'School', 'Lesson plans, learning theories, reflective writing and curriculum.'],
  ['Business Studies', 'Business & Management', 'Briefcase', 'Management, marketing, HR, strategy and case studies.'],
  ['Mathematics', 'Sciences', 'Sigma', 'Algebra, calculus, linear algebra and discrete maths.'],
  ['Statistics', 'Sciences', 'LineChart', 'Probability, inference, regression and statistical software.'],
  ['Data Science', 'Engineering & IT', 'Database', 'Python, R, SQL, machine learning and data visualisation.'],
  ['Electrical & Electronics', 'Engineering & IT', 'Cpu', 'Circuits, signals, microprocessors and control systems.'],
  ['Civil Engineering', 'Engineering & IT', 'Building2', 'Structures, surveying, hydraulics and construction management.'],
  ['Accounting', 'Business & Management', 'Calculator', 'Financial and management accounting, auditing, taxation.'],
  ['Economics', 'Business & Management', 'LineChart', 'Micro, macro, econometrics and development economics.'],
  ['Finance', 'Business & Management', 'Landmark', 'Corporate finance, investments, banking and financial markets.'],
  ['Sociology & Psychology', 'Humanities & Languages', 'Brain', 'Social theory, research methods, developmental and cognitive psychology.'],
  ['Law', 'Humanities & Languages', 'Scale', 'Contract, constitutional, criminal and business law.'],
  ['Physics', 'Sciences', 'Atom', 'Mechanics, electromagnetism, thermodynamics, modern physics.'],
  ['Chemistry', 'Sciences', 'FlaskConical', 'Organic, inorganic and physical chemistry, lab reports.'],
  ['Biology', 'Sciences', 'Dna', 'Cell biology, genetics, ecology, human physiology.'],
  ['Environmental Science', 'Health Sciences', 'Leaf', 'Ecology, climate, environmental policy and impact assessment.'],
] as const;

type TutorSeed = { name: string; email?: string; headline: string; bio: string; education: string; years: number; subjects: string[]; institution: string; languages?: string };

/** Our tutor team: engineering graduates from Pulchowk, Thapathali and Kathmandu University. */
const TUTORS: TutorSeed[] = [
  {
    name: 'Aashish Shrestha', email: 'helper@demo.test',
    headline: 'BE Computer Engineering, Pulchowk Campus · Coding, websites & app development',
    bio: 'I graduated in Computer Engineering from Pulchowk Campus (IOE) and have spent five years as a software engineer and part-time programming tutor.\n\nI help with C, C++, Java and Python, websites (HTML, CSS, JavaScript, React, PHP) and Android/Flutter apps: finding the bug in your code, understanding data structures and algorithms, planning projects and writing documentation. I explain with small examples and traces, so you can fix and extend your own code with confidence.',
    education: 'BE Computer Engineering', years: 5, subjects: ['Computer Science', 'Web Development', 'App Development', 'Data Science'],
    institution: 'Pulchowk Campus, IOE, Tribhuvan University', languages: 'English, Nepali, Hindi',
  },
  {
    name: 'Sneha Maharjan',
    headline: 'BE Electronics & Communication, Thapathali Campus · Circuits, signals & MATLAB',
    bio: 'Electronics, communication and information engineer from Thapathali Campus (IOE). I tutor circuit analysis, signals and systems, digital logic and microcontrollers, and help students with MATLAB and lab reports.\n\nMy approach: work through one problem carefully, then you try a similar one while I watch and give hints.',
    education: 'BE Electronics, Communication & Information Engineering', years: 4, subjects: ['Electrical & Electronics', 'Physics', 'Mathematics'],
    institution: 'Thapathali Campus, IOE, Tribhuvan University',
  },
  {
    name: 'Rohan Karki',
    headline: 'BE Civil Engineering, Kathmandu University · Essays, reports, theses & presentations',
    bio: 'Civil engineer from Kathmandu University School of Engineering, Dhulikhel. Writing technical reports taught me how to structure an argument, and that’s what I teach: planning essays and reports, structuring a thesis, summarising and paraphrasing sources in your own words, referencing correctly and preparing presentations.\n\nI give detailed comments on your own drafts and explain every suggestion. I never rewrite your work for you.',
    education: 'BE Civil Engineering', years: 6, subjects: ['English & Writing', 'Business Studies', 'Civil Engineering', 'Statistics'],
    institution: 'Kathmandu University School of Engineering, Dhulikhel',
  },
];

const STUDENTS: { name: string; email?: string; institution: string; country: string; currency: Currency; timezone: string }[] = [
  { name: 'Olivia Bennett', email: 'student@demo.test', institution: 'University of Sydney', country: 'Australia', currency: 'AUD', timezone: 'Australia/Sydney' },
  { name: 'Liam Walker', institution: 'Monash University', country: 'Australia', currency: 'AUD', timezone: 'Australia/Melbourne' },
  { name: 'Aroha Ngata', institution: 'University of Auckland', country: 'New Zealand', currency: 'NZD', timezone: 'Pacific/Auckland' },
  { name: 'James Whitfield', institution: 'University of Leeds', country: 'United Kingdom', currency: 'GBP', timezone: 'Europe/London' },
  { name: 'Sophie Keller', institution: 'TU Munich', country: 'Germany', currency: 'EUR', timezone: 'Europe/Berlin' },
  { name: 'Emma Collins', institution: 'Boston University', country: 'United States', currency: 'USD', timezone: 'America/New_York' },
  { name: 'Daniel O’Brien', institution: 'Trinity College Dublin', country: 'Ireland', currency: 'EUR', timezone: 'Europe/Dublin' },
  { name: 'Chloe Martin', institution: 'University of Toronto', country: 'Canada', currency: 'USD', timezone: 'America/Toronto' },
  { name: 'Sujan Tamang', institution: 'Kathmandu University', country: 'Nepal', currency: 'NPR', timezone: 'Asia/Kathmandu' },
];

type Level = 'high_school' | 'undergraduate' | 'postgraduate' | 'phd' | 'professional';
import type { HelpType } from '../constants';
/** offerUsd: what the student offers, converted to their currency. */
type RequestSeed = { student: number; subject: string; level: Level; helpType: HelpType; offerUsd: number; postedDaysAgo: number; deadlineDays: number; title: string; description: string };

/** Requests still being priced, at each stage of the negotiation. */
const NEW_REQUESTS: RequestSeed[] = [
  { student: 1, subject: 'Computer Science', level: 'undergraduate', helpType: 'coding', offerUsd: 60, postedDaysAgo: 0.1, deadlineDays: 4,
    title: 'Code review & debugging walkthrough for my Java library project',
    description: 'My Java project compiles but the search function returns duplicates and the database connection sometimes fails. I want someone to review my code with me, explain what’s wrong, and teach me better structure. I’ll share the GitHub repo.' },
  { student: 2, subject: 'English & Writing', level: 'undergraduate', helpType: 'essay', offerUsd: 45, postedDaysAgo: 0.3, deadlineDays: 5,
    title: 'Feedback on the structure of my literature review',
    description: 'I’ve drafted a 2,500-word literature review on remote work and wellbeing. My tutor says it reads like a list of summaries. I’d like feedback on how to group the sources into themes and make it more analytical. I’ll upload my draft.' },
  { student: 3, subject: 'Electrical & Electronics', level: 'undergraduate', helpType: 'problem_set', offerUsd: 40, postedDaysAgo: 0.6, deadlineDays: 3,
    title: 'Explain Thevenin equivalents with a few worked examples',
    description: 'I can follow the lecture examples but get lost when there’s a dependent source. I need clear explanations with worked examples different from my problem set, so I can do the exercises myself.' },
  { student: 8, subject: 'Computer Science', level: 'undergraduate', helpType: 'project', offerUsd: 35, postedDaysAgo: 0.2, deadlineDays: 10,
    title: 'Guidance on database design for my semester project (library system)',
    description: 'Our semester project is a library management system in PHP and MySQL. I’ve drafted an ER diagram but I’m not sure about the relationships between members, books and loans. I’d like someone to review my design and explain normalisation so I can fix it myself.' },
];

const OFFER_NOTES = [
  'Two 60-minute live sessions: first on the concepts with worked examples, second reviewing your own attempts. Includes a one-page summary sheet.',
  'One live walkthrough plus written feedback on your approach. Your tutor will send a short plan before the session.',
];

async function main() {
  const reset = process.argv.includes('--reset');
  if (reset) {
    console.log('Resetting tables…');
    await db.execute(sql`truncate table problem_comments, problem_ratings, solved_problems, reviews, messages, contracts, quotes, requests, helper_subjects, notifications, inquiries, subjects, users restart identity cascade`);
  } else {
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
    if (n > 0) {
      console.log('Database already has data. Run with --reset to wipe and reseed.');
      return;
    }
  }

  console.log('Subjects…');
  const subjectRows = await db
    .insert(subjects)
    .values(SUBJECTS.map(([name, group, icon, description], i) => ({ name, group, icon, description, slug: name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), sortOrder: i })))
    .returning();
  const subjectId = (name: string) => subjectRows.find((s) => s.name === name)!.id;

  console.log('Tutors…');
  const tutorRows = await db
    .insert(users)
    .values(
      TUTORS.map((h, i) => ({
        name: h.name,
        email: h.email ?? `${h.name.toLowerCase().replace(/^dr\.?\s+/, '').replace(/[^a-z]+/g, '.')}@demo.test`,
        role: 'helper' as const,
        helperStatus: 'approved' as const,
        headline: h.headline,
        bio: h.bio,
        education: h.education,
        yearsExperience: h.years,
        institution: h.institution,
        languages: h.languages ?? 'English, Nepali',
        country: 'Other',
        timezone: 'Asia/Kathmandu',
        termsAcceptedAt: ago(400 - i * 25),
        createdAt: ago(400 - i * 25),
        lastSeenAt: ago(i * 0.05),
      }))
    )
    .returning();
  await db.insert(helperSubjects).values(TUTORS.flatMap((h, i) => h.subjects.map((s) => ({ helperId: tutorRows[i].id, subjectId: subjectId(s) }))));

  console.log('Students…');
  const studentRows = await db
    .insert(users)
    .values(
      STUDENTS.map((s, i) => ({
        name: s.name,
        email: s.email ?? `${s.name.toLowerCase().replace(/[^a-z]+/g, '.')}@demo.test`,
        role: 'student' as const,
        institution: s.institution,
        country: s.country,
        currency: s.currency,
        timezone: s.timezone,
        termsAcceptedAt: ago(200 - i * 10),
        createdAt: ago(200 - i * 10),
      }))
    )
    .returning();
  const cur = (student: number) => STUDENTS[student].currency;

  const insertRequest = async (r: RequestSeed, extra: Partial<typeof requests.$inferInsert> = {}) => {
    const c = cur(r.student);
    const [row] = await db
      .insert(requests)
      .values({
        studentId: studentRows[r.student].id, subjectId: subjectId(r.subject), title: r.title, description: r.description,
        level: r.level, helpType: r.helpType, currency: c, offerAmount: price(r.offerUsd, c),
        deadline: ahead(r.deadlineDays), createdAt: ago(r.postedDaysAgo), updatedAt: ago(r.postedDaysAgo),
        attachments: r.helpType === 'coding' ? [{ url: 'https://example.com/brief.pdf', name: 'assignment-brief.pdf' }] : [],
        ...extra,
      })
      .returning();
    return row;
  };
  /** The student's opening offer, which starts every negotiation thread. */
  const insertOffer = (r: { id: string; offerAmount: number; createdAt: Date }, status: 'pending' | 'accepted' | 'countered' | 'rejected', respondedDaysAgo?: number) =>
    db.insert(quotes).values({
      requestId: r.id, author: 'student', amount: r.offerAmount, turnaroundDays: 3, status, createdAt: r.createdAt,
      respondedAt: respondedDaysAgo === undefined ? null : ago(respondedDaysAgo),
    }).returning();

  console.log('Requests awaiting a quote…');
  for (const r of NEW_REQUESTS) await insertOffer(await insertRequest(r), 'pending');

  console.log('A counter-offer waiting on the team…');
  {
    const r = await insertRequest(
      { student: 4, subject: 'Chemistry', level: 'undergraduate', helpType: 'exam_prep', offerUsd: 60, postedDaysAgo: 1.2, deadlineDays: 9,
        title: 'Exam prep: organic reaction mechanisms',
        description: 'Exams are in three weeks and I keep mixing up named reactions (aldol, Cannizzaro, Diels–Alder…). I’d like a revision plan, a summary chart and practice questions with explanations.' },
      { status: 'countered', counterCount: 1 }
    );
    await insertOffer(r, 'countered', 1);
    await db.insert(quotes).values([
      { requestId: r.id, author: 'team', amount: price(95, 'EUR'), turnaroundDays: 7, note: 'A two-week revision plan, a mechanism summary chart and 20 practice questions with worked explanations, plus one live review session.', status: 'countered', createdAt: ago(1), respondedAt: ago(0.5) },
      { requestId: r.id, author: 'student', amount: price(70, 'EUR'), turnaroundDays: 7, note: 'Could we skip the live session to bring the price down?', status: 'pending', createdAt: ago(0.5) },
    ]);
  }

  console.log('A declined request (integrity)…');
  const declined = await insertRequest(
    { student: 5, subject: 'English & Writing', level: 'undergraduate', helpType: 'essay', offerUsd: 120, postedDaysAgo: 3, deadlineDays: 2,
      title: 'Write my 2,000-word essay on The Great Gatsby',
      description: 'I need a complete 2,000-word essay on the American Dream in The Great Gatsby, with references, ready to submit by Friday.' },
    { status: 'declined', declineReason: 'This asks us to write an assessed essay for submission, which our Academic Integrity Policy doesn’t allow. We’d be glad to help you plan your argument and give feedback on your own draft — submit a new request for that.' }
  );
  await insertOffer(declined, 'rejected', 2.8);

  console.log('Completed engagements & reviews…');
  const HISTORY_TYPES: Record<string, HelpType> = {
    'Computer Science': 'coding', 'Data Science': 'coding', 'Web Development': 'website', 'App Development': 'app_development',
    'English & Writing': 'essay', 'Business Studies': 'report', 'Civil Engineering': 'lab_report',
  };
  const HISTORY_TITLES: Partial<Record<HelpType, string[]>> = {
    coding: ['Debugging my Python sorting assignment', 'Understanding recursion in my C++ lab', 'Code review of my SQL queries'],
    essay: ['Feedback on my argumentative essay draft', 'Planning a report on sustainable cities', 'Harvard referencing check on my draft'],
    problem_set: ['Walkthrough of a similar problem set', 'Exam revision: worked examples', 'Explaining the method step by step'],
    lab_report: ['Discussion section feedback for my lab report', 'Structuring a surveying field report'],
    project: ['Planning my capstone milestones'], exam_prep: ['Exam revision plan'], other: ['General study help'],
    website: ['Fixing the layout of my React portfolio site', 'Understanding PHP sessions for my login page'],
    app_development: ['Debugging navigation in my Flutter app', 'Understanding RecyclerView in my Android app'],
    report: ['Feedback on my business case-study report', 'Structuring a SWOT analysis report'],
  };
  const REVIEW_TEXT: [number, string][] = [
    [5, 'Explained everything so clearly. I finally understand the method and solved the rest of the problem set myself.'],
    [5, 'Very patient and responsive across time zones. The summary notes were incredibly helpful for revision.'],
    [5, 'Went above and beyond — answered all my follow-up questions the same day.'],
    [4, 'Good explanations and on time. Would have liked one more example, but very helpful overall.'],
    [5, 'Best tutor I’ve worked with. Broke down a really confusing topic into simple steps.'],
    [5, 'Gave detailed feedback on my own draft and explained every suggestion. My writing has improved a lot.'],
    [4, 'Knowledgeable and friendly. Helped me structure my project properly.'],
  ];
  let n = 0;
  for (const [ti, t] of TUTORS.entries()) {
    const jobs = 2 + (ti % 4);
    for (let k = 0; k < jobs; k++, n++) {
      const student = (ti + k) % STUDENTS.length;
      const c = cur(student);
      const subj = t.subjects[k % t.subjects.length];
      const daysAgo = 8 + ti * 9 + k * 17;
      const usd = 50 + ((ti * 7 + k * 13) % 6) * 15;
      const amount = price(usd, c);
      const helpType = HISTORY_TYPES[subj] ?? 'problem_set';
      const [req] = await db.insert(requests).values({
        studentId: studentRows[student].id, subjectId: subjectId(subj),
        title: (HISTORY_TITLES[helpType] ?? HISTORY_TITLES.problem_set!)[k % (HISTORY_TITLES[helpType] ?? HISTORY_TITLES.problem_set!).length],
        description: 'I needed help understanding the core concepts and checking my own approach on the exercises.',
        level: 'undergraduate', helpType, currency: c, offerAmount: amount,
        deadline: ago(daysAgo - 3), status: 'completed', agreedAmount: amount, createdAt: ago(daysAgo), updatedAt: ago(daysAgo - 2),
      }).returning();
      // The team accepted the student's offer as it was.
      const [q] = await insertOffer(req, 'accepted', daysAgo - 0.2);
      const [ct] = await db.insert(contracts).values({
        number: `SB-DEMO-${1000 + n}`, requestId: req.id, quoteId: q.id, studentId: studentRows[student].id, helperId: tutorRows[ti].id,
        amount, currency: c, status: 'completed', dueAt: ago(daysAgo - 2), assignedAt: ago(daysAgo - 0.3),
        deliveredAt: ago(daysAgo - 1.8), completedAt: ago(daysAgo - 2), createdAt: ago(daysAgo - 0.2), updatedAt: ago(daysAgo - 2),
      }).returning();
      const [rating, comment] = REVIEW_TEXT[n % REVIEW_TEXT.length];
      await db.insert(reviews).values({ contractId: ct.id, studentId: ct.studentId, helperId: tutorRows[ti].id, rating, comment, createdAt: ago(daysAgo - 2.1) });
    }
  }
  await db.execute(sql`
    update users u set
      rating_avg = coalesce((select avg(rating) from reviews r where r.helper_id = u.id), 0),
      rating_count = (select count(*) from reviews r where r.helper_id = u.id),
      completed_count = (select count(*) from contracts c where c.helper_id = u.id and c.status = 'completed')
    where u.role = 'helper'`);

  console.log('Live data for the demo accounts…');
  const olivia = studentRows[0];
  const aashish = tutorRows[0];
  const rohan = tutorRows[2];
  const AUD = 'AUD' as const;

  // 1) A quote waiting for Olivia — accept or counter.
  {
    const r = await insertRequest(
      { student: 0, subject: 'Computer Science', level: 'undergraduate', helpType: 'coding', offerUsd: 40, postedDaysAgo: 0.4, deadlineDays: 4,
        title: 'Help me understand recursion and memoisation in Python',
        description: 'My dynamic-programming assignment asks for a memoised solution and I don’t understand how the recursion and the cache work together. I’d like someone to explain it with examples that aren’t from my assignment, then look at my own attempt and point out where I’m going wrong.' },
      { status: 'quoted', preferredHelperId: aashish.id }
    );
    await insertOffer(r, 'countered', 0.15);
    await db.insert(quotes).values({ requestId: r.id, author: 'team', amount: price(60, AUD), turnaroundDays: 3, note: OFFER_NOTES[0], createdAt: ago(0.1) });
    await db.insert(notifications).values({ userId: olivia.id, title: 'We replied to your offer', body: `For “${r.title}”. Accept our quote to get started, or make a counter-offer.`, href: `/dashboard/requests/${r.id}`, createdAt: ago(0.1) });
  }

  // 2) Active engagement with Aashish, agreed after one counter-offer.
  {
    const r = await insertRequest(
      { student: 0, subject: 'Computer Science', level: 'undergraduate', helpType: 'coding', offerUsd: 35, postedDaysAgo: 3, deadlineDays: 2,
        title: 'Code review: exceptions and OOP in my Java bank-account project',
        description: 'My classes work but my lecturer said my exception handling is poor and my design isn’t really object-oriented. I want a code review session where someone explains what to improve and why, so I can refactor it myself.' },
      { status: 'agreed', counterCount: 1, agreedAmount: price(55, AUD) }
    );
    await insertOffer(r, 'countered', 2.8);
    await db.insert(quotes).values([
      { requestId: r.id, author: 'team', amount: price(60, AUD), turnaroundDays: 3, note: OFFER_NOTES[1], status: 'countered', createdAt: ago(2.8), respondedAt: ago(2.6) },
      { requestId: r.id, author: 'student', amount: price(50, AUD), turnaroundDays: 3, note: 'Could we do it for a bit less? One session is enough.', status: 'countered', createdAt: ago(2.6), respondedAt: ago(2.4) },
    ]);
    const [q] = await db.insert(quotes).values({ requestId: r.id, author: 'team', amount: price(55, AUD), turnaroundDays: 3, note: 'One live code-review session plus written notes on exception handling.', status: 'accepted', createdAt: ago(2.4), respondedAt: ago(2.2) }).returning();
    const [c] = await db.insert(contracts).values({
      number: 'SB-DEMO-2001', requestId: r.id, quoteId: q.id, studentId: olivia.id, helperId: aashish.id, amount: price(55, AUD), currency: AUD,
      status: 'active', dueAt: ahead(1.2), assignedAt: ago(2), createdAt: ago(2.2), updatedAt: ago(0.2),
    }).returning();
    await db.insert(messages).values([
      { contractId: c.id, kind: 'system', body: 'Price agreed. Our team is assigning the best-matched tutor — you’ll be notified when they join.', createdAt: ago(2.2) },
      { contractId: c.id, kind: 'system', body: 'Aashish Shrestha has been assigned as your tutor and can see this conversation.', createdAt: ago(2) },
      { contractId: c.id, senderId: aashish.id, body: 'Hi Olivia! Could you share your repo or zip and the feedback your lecturer gave? Would Thursday 7 pm Sydney time work for a screen-share?', createdAt: ago(1.9) },
      { contractId: c.id, senderId: olivia.id, body: 'Hi! Here’s the zip. The comment was “catching Exception everywhere hides bugs”. Thursday 7 pm is perfect.', attachments: [{ url: 'https://example.com/bank-account-project.zip', name: 'bank-account-project.zip' }], createdAt: ago(1.8) },
      { contractId: c.id, senderId: aashish.id, body: 'Thanks! I’ve read through it. We’ll look at custom exceptions (like InsufficientFundsException), when to catch vs. throw, and how to move the balance logic into the Account class. See you Thursday.', createdAt: ago(0.2) },
    ]);
  }

  // 3) Work shared by Rohan, waiting for Olivia to mark complete.
  {
    const r = await insertRequest(
      { student: 0, subject: 'English & Writing', level: 'undergraduate', helpType: 'essay', offerUsd: 35, postedDaysAgo: 5, deadlineDays: 1,
        title: 'Feedback on my argumentative essay structure (1,500 words)',
        description: 'I want feedback on whether my thesis is clear, whether my paragraphs follow logically, and if my Harvard referencing is correct. Please comment — don’t rewrite.' },
      { status: 'agreed', agreedAmount: price(35, AUD) }
    );
    const [q] = await insertOffer(r, 'accepted', 4.6); // the team accepted Olivia's offer
    const [c] = await db.insert(contracts).values({
      number: 'SB-DEMO-2002', requestId: r.id, quoteId: q.id, studentId: olivia.id, helperId: rohan.id, amount: r.offerAmount, currency: AUD,
      status: 'delivered', dueAt: ahead(0.5), assignedAt: ago(4.4), deliveredAt: ago(0.4), createdAt: ago(4.6), updatedAt: ago(0.4),
    }).returning();
    await db.insert(messages).values([
      { contractId: c.id, kind: 'system', body: 'Rohan Karki has been assigned as your tutor and can see this conversation.', createdAt: ago(4.4) },
      { contractId: c.id, senderId: olivia.id, body: 'Here’s my draft. Please focus on structure first!', attachments: [{ url: 'https://example.com/essay-draft.docx', name: 'essay-draft.docx' }], createdAt: ago(4.3) },
      { contractId: c.id, senderId: rohan.id, kind: 'delivery', body: 'Here are my comments on your draft, with an explanation for each one. Main points: (1) your thesis is strong but appears in paragraph 2 — consider moving it to the end of your intro; (2) paragraphs 3 and 4 make the same argument; (3) four Harvard citations are missing page numbers. I’ve also added a one-page guide on topic sentences.', attachments: [{ url: 'https://example.com/essay-comments.docx', name: 'essay-comments.docx' }, { url: 'https://example.com/topic-sentences.pdf', name: 'topic-sentences-guide.pdf' }], createdAt: ago(0.4) },
    ]);
    await db.insert(notifications).values({ userId: olivia.id, title: 'Your tutor has shared their work 📬', body: 'Review it, then mark the job complete or ask for a follow-up.', href: `/dashboard/contracts/${c.id}`, createdAt: ago(0.4) });
  }

  // 4) Just agreed, waiting for the team to assign a tutor (shows in the admin queue).
  {
    const r = await insertRequest(
      { student: 0, subject: 'Statistics', level: 'undergraduate', helpType: 'problem_set', offerUsd: 40, postedDaysAgo: 1, deadlineDays: 6,
        title: 'Live tutoring: hypothesis testing and p-values',
        description: 'I understand the formulas but not when to use a t-test vs a z-test, or how to interpret p-values properly. Looking for one or two video sessions with practice problems.' },
      { status: 'agreed', agreedAmount: price(45, AUD) }
    );
    await insertOffer(r, 'countered', 0.8);
    const [q] = await db.insert(quotes).values({ requestId: r.id, author: 'team', amount: price(45, AUD), turnaroundDays: 5, note: 'Two 45-minute live sessions with practice problems.', status: 'accepted', createdAt: ago(0.8), respondedAt: ago(0.3) }).returning();
    const [c] = await db.insert(contracts).values({
      number: 'SB-DEMO-2003', requestId: r.id, quoteId: q.id, studentId: olivia.id, amount: price(45, AUD), currency: AUD, dueAt: ahead(4.7), createdAt: ago(0.3), updatedAt: ago(0.3),
    }).returning();
    await db.insert(messages).values({ contractId: c.id, kind: 'system', body: 'Price agreed. Our team is assigning the best-matched tutor — you’ll be notified when they join.', createdAt: ago(0.3) });
  }

  await db.insert(notifications).values({ userId: aashish.id, title: 'You received a 5★ review', body: 'Explained everything so clearly…', href: `/experts/${aashish.id}`, createdAt: ago(1) });

  console.log('Solved problems, ratings & comments…');
  const tutorByKey = { aashish: tutorRows[0], sneha: tutorRows[1], rohan: tutorRows[2] } as const;
  for (const [i, sp] of SOLVED_PROBLEMS.entries()) {
    const when = ago(40 - i * 6);
    const [row] = await db.insert(solvedProblems).values({
      slug: sp.slug, title: sp.title, category: sp.category, subjectId: subjectId(sp.subject), level: sp.level ?? 'undergraduate',
      summary: sp.summary, problem: sp.problem, solution: sp.solution, tutorId: tutorByKey[sp.tutor].id,
      isPublished: sp.published !== false, publishedAt: sp.published === false ? null : when, createdAt: when, updatedAt: when,
    }).returning();
    if (sp.ratings.length) {
      await db.insert(problemRatings).values(sp.ratings.map((rating, j) => ({ problemId: row.id, userId: studentRows[(i + j) % studentRows.length].id, rating, createdAt: ago(30 - i * 4 - j) })));
    }
    for (const [j, cm] of sp.comments.entries()) {
      const author = cm.by === 'tutor' ? tutorByKey[sp.tutor] : studentRows[cm.by];
      await db.insert(problemComments).values({ problemId: row.id, userId: author.id, body: cm.body, createdAt: ago(28 - i * 4 - j * 0.5) });
    }
  }
  await db.execute(sql`
    update solved_problems p set
      rating_avg = coalesce((select avg(r.rating) from problem_ratings r where r.problem_id = p.id), 0),
      rating_count = (select count(*) from problem_ratings r where r.problem_id = p.id),
      comment_count = (select count(*) from problem_comments c where c.problem_id = p.id and not c.is_hidden)`);
  await db.insert(inquiries).values({ name: 'Bishal K.', email: 'bishal@example.com', topic: 'careers', message: 'Hi, I have an MSc in Statistics and five years of teaching experience. How can I join your tutor team?' });

  console.log('\n✅ Seed complete. Outside production, use the demo buttons on /login (student@demo.test, helper@demo.test).');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
