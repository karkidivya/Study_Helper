/**
 * Demo data: subjects, verified helpers, students, open requests, offers, and
 * contracts in every state (with messages and reviews).
 *
 *   npm run db:seed            # adds data if the DB is empty
 *   npm run db:seed -- --reset # wipes all tables first
 *
 * Demo logins (password: password123):
 *   student@demo.test  ·  helper@demo.test  ·  pending-helper@demo.test
 */
import { config } from 'dotenv';
config({ path: ['.env.local', '.env'] });

import bcrypt from 'bcryptjs';
import { sql } from 'drizzle-orm';
import { db } from './index';
import { contracts, helperSubjects, messages, notifications, offers, requests, reviews, subjects, users, inquiries } from './schema';

const DAY = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * DAY);
const ahead = (days: number) => new Date(Date.now() + days * DAY);
const rs = (n: number) => Math.round(n * 100);

const SUBJECTS = [
  ['Mathematics', 'Sciences', 'Sigma', 'Algebra, calculus, statistics, linear algebra and discrete maths.'],
  ['Physics', 'Sciences', 'Atom', 'Mechanics, electromagnetism, thermodynamics, modern physics.'],
  ['Chemistry', 'Sciences', 'FlaskConical', 'Organic, inorganic and physical chemistry, lab reports.'],
  ['Biology', 'Sciences', 'Dna', 'Cell biology, genetics, ecology, human physiology.'],
  ['Computer Science', 'Engineering & IT', 'Code2', 'Programming, data structures, algorithms, databases, web development.'],
  ['Electrical & Electronics', 'Engineering & IT', 'Cpu', 'Circuits, signals, microprocessors and control systems.'],
  ['Civil Engineering', 'Engineering & IT', 'Building2', 'Structures, surveying, hydraulics and construction management.'],
  ['Data Science', 'Engineering & IT', 'Database', 'Python, R, SQL, machine learning and data visualisation.'],
  ['Accounting', 'Business & Management', 'Calculator', 'Financial and management accounting, auditing, taxation.'],
  ['Economics', 'Business & Management', 'LineChart', 'Micro, macro, econometrics and development economics.'],
  ['Business Studies', 'Business & Management', 'Briefcase', 'Management, marketing, HR, strategy and case studies.'],
  ['Finance', 'Business & Management', 'Landmark', 'Corporate finance, investments, banking and financial markets.'],
  ['English & Writing', 'Humanities & Languages', 'PenLine', 'Essays, literature, academic writing, grammar and referencing.'],
  ['Nepali', 'Humanities & Languages', 'Languages', 'Nepali grammar, literature and composition.'],
  ['Law', 'Humanities & Languages', 'Scale', 'Constitutional, contract, criminal and business law.'],
  ['Sociology & Psychology', 'Humanities & Languages', 'Brain', 'Social theory, research methods, developmental and cognitive psychology.'],
  ['Nursing & Health', 'Health Sciences', 'Stethoscope', 'Nursing care, pharmacology, public health and anatomy.'],
  ['Environmental Science', 'Health Sciences', 'Leaf', 'Ecology, climate, environmental policy and impact assessment.'],
] as const;

type HelperSeed = {
  name: string;
  email?: string;
  headline: string;
  bio: string;
  education: string;
  years: number;
  rate: number;
  subjects: string[];
  institution: string;
  languages?: string;
};

const HELPERS: HelperSeed[] = [
  {
    name: 'Dr. Prakash Adhikari', email: 'helper@demo.test', headline: 'PhD Mathematics · 12 years teaching calculus & statistics',
    bio: 'I teach mathematics at university level and have helped hundreds of students go from “I don’t get it” to confidently solving problems on their own.\n\nMy approach: we start from what you already know, work through carefully chosen examples together, and I leave you with a short summary sheet for revision. I specialise in calculus, differential equations, linear algebra and introductory statistics.',
    education: 'PhD Mathematics, Kathmandu University', years: 12, rate: 1200, subjects: ['Mathematics', 'Physics', 'Data Science'], institution: 'Kathmandu University',
  },
  {
    name: 'Nisha Gurung', headline: 'MSc Applied Maths · Patient tutor for +2 and Bachelor’s',
    bio: 'I love making maths feel approachable. I’ve tutored +2 and bachelor’s students for six years, focusing on step-by-step explanations and plenty of practice. Students tell me I’m patient — I never mind explaining something a third way.',
    education: 'MSc Applied Mathematics, Tribhuvan University', years: 6, rate: 800, subjects: ['Mathematics', 'Economics'], institution: 'Tribhuvan University',
  },
  {
    name: 'Rohan Shrestha', headline: 'Senior Software Engineer · Python, Java, DSA & web dev',
    bio: 'Software engineer with 8 years in industry. I help students understand programming concepts, debug their own code, and design clean solutions. I do code reviews and live walkthroughs — you’ll understand every line of your project.',
    education: 'BE Computer Engineering, Pulchowk Campus', years: 8, rate: 1500, subjects: ['Computer Science', 'Data Science'], institution: 'Pulchowk Campus, IOE',
  },
  {
    name: 'Sarita Thapa', headline: 'Chartered Accountant · Financial & management accounting',
    bio: 'Practising CA who enjoys teaching. I help BBS, BBA and CA foundation students with journal entries, financial statements, costing and taxation — using real-world examples from my practice.',
    education: 'Chartered Accountant (ICAN), MBS', years: 9, rate: 1300, subjects: ['Accounting', 'Finance', 'Business Studies'], institution: 'ICAN',
  },
  {
    name: 'Aayush Karki', headline: 'MA English · Academic writing, essays & referencing',
    bio: 'I teach academic writing: structuring arguments, paragraphing, clarity and APA/Harvard referencing. I give detailed, line-by-line feedback on your drafts so your writing improves with every assignment.',
    education: 'MA English Literature, Tribhuvan University', years: 7, rate: 900, subjects: ['English & Writing', 'Sociology & Psychology'], institution: 'Tribhuvan University', languages: 'English, Nepali, Hindi',
  },
  {
    name: 'Dr. Meera Joshi', headline: 'PhD Chemistry · Organic chemistry made logical',
    bio: 'Organic chemistry is a language — once you understand the grammar (mechanisms), everything clicks. I’ve taught chemistry for over a decade at +2 and university level, and I also help with lab report structure and data analysis.',
    education: 'PhD Chemistry, University of Delhi', years: 11, rate: 1400, subjects: ['Chemistry', 'Biology'], institution: 'Tri-Chandra Campus',
  },
  {
    name: 'Bikash Rai', headline: 'Civil Engineer · Structural analysis & AutoCAD',
    bio: 'Practising civil engineer and part-time lecturer. I help with structural analysis, surveying calculations, estimation and AutoCAD drawings, focusing on understanding the method rather than just the answer.',
    education: 'ME Structural Engineering, Pulchowk Campus', years: 5, rate: 1100, subjects: ['Civil Engineering', 'Mathematics'], institution: 'Pulchowk Campus, IOE',
  },
  {
    name: 'Anjali Maharjan', headline: 'Economist · Micro, macro & econometrics with Stata/R',
    bio: 'Research economist who loves teaching. I specialise in econometrics — regressions, interpreting output, and writing up results — plus intermediate micro and macro theory.',
    education: 'MA Economics, South Asian University', years: 6, rate: 1200, subjects: ['Economics', 'Data Science', 'Finance'], institution: 'Policy research institute',
  },
  {
    name: 'Sunil Poudel', headline: 'Physics lecturer · Mechanics, E&M and +2 board prep',
    bio: 'I’ve taught physics to +2 and BSc students for 10 years. Expect clear diagrams, intuition first, then the maths. I’m especially good at exam preparation and past-paper practice.',
    education: 'MSc Physics, Tribhuvan University', years: 10, rate: 900, subjects: ['Physics', 'Mathematics'], institution: 'Amrit Campus',
  },
  {
    name: 'Kritika Basnet', headline: 'Registered Nurse & educator · Nursing care plans & pharmacology',
    bio: 'Registered nurse with clinical and teaching experience. I help nursing students understand care plans, pharmacology and anatomy, and prepare for practical and licensing exams.',
    education: 'MN (Master of Nursing), BPKIHS', years: 7, rate: 1000, subjects: ['Nursing & Health', 'Biology'], institution: 'BPKIHS',
  },
  {
    name: 'Advocate Ramesh Bhattarai', headline: 'Advocate · Contract, constitutional & business law',
    bio: 'Practising advocate and visiting faculty. I help law students understand cases, structure legal arguments (IRAC), and prepare for exams and moots.',
    education: 'LLM, Kathmandu School of Law', years: 9, rate: 1500, subjects: ['Law', 'Business Studies'], institution: 'Kathmandu School of Law',
  },
  {
    name: 'Pooja Lama', headline: 'Data analyst · Python, SQL, Excel & dashboards',
    bio: 'Data analyst at a fintech company. I help students learn pandas, SQL and visualisation, and guide data projects end to end — from cleaning the dataset to presenting insights.',
    education: 'MSc Data Science, Kathmandu University', years: 4, rate: 1100, subjects: ['Data Science', 'Computer Science'], institution: 'Kathmandu University',
  },
];

const STUDENTS = [
  ['Sita Sharma', 'student@demo.test', 'Kathmandu University'],
  ['Aashma Khadka', undefined, 'Tribhuvan University'],
  ['Rajan Thapa', undefined, 'Pulchowk Campus'],
  ['Manisha Gautam', undefined, 'Pokhara University'],
  ['Kiran Bista', undefined, 'Purbanchal University'],
  ['Sneha Pandey', undefined, 'St. Xavier’s College'],
  ['Ujjwal Dahal', undefined, 'Kathmandu Model College'],
  ['Pratiksha Rana', undefined, 'Tribhuvan University'],
] as const;

type RequestSeed = {
  student: number; subject: string; title: string; description: string;
  level: 'school' | 'plus2' | 'bachelors' | 'masters' | 'phd' | 'professional';
  helpType: 'tutoring' | 'explanation' | 'proofreading' | 'project_guidance' | 'research' | 'exam_prep' | 'coding_help';
  budget: [number, number]; postedDaysAgo: number; deadlineDays: number;
};

const OPEN_REQUESTS: RequestSeed[] = [
  { student: 0, subject: 'Mathematics', level: 'bachelors', helpType: 'explanation', budget: [1500, 3000], postedDaysAgo: 0.1, deadlineDays: 3,
    title: 'Help me understand Laplace transforms for solving ODEs',
    description: 'I can do the basic transforms from the table but I get completely lost with partial fractions and applying initial conditions. I need someone to walk me through 4–5 worked examples and explain the method so I can do my problem set myself. Bonus if you can explain when to use Laplace vs. other methods.' },
  { student: 1, subject: 'Economics', level: 'bachelors', helpType: 'tutoring', budget: [2000, 4000], postedDaysAgo: 0.3, deadlineDays: 5,
    title: 'Econometrics: interpreting multiple regression output in Stata',
    description: 'I ran a regression for my project (household income vs education, age, location dummies) but I don’t know how to interpret the coefficients, p-values and R². I also don’t understand heteroskedasticity tests. Looking for 2 live sessions to understand the output and how to write it up properly.' },
  { student: 2, subject: 'Computer Science', level: 'bachelors', helpType: 'coding_help', budget: [2500, 5000], postedDaysAgo: 0.6, deadlineDays: 4,
    title: 'Code review & debugging for my Java library management project',
    description: 'My Java Swing project compiles but the search function returns duplicates and the database connection sometimes fails. I want someone to review my code with me, explain what’s wrong, and teach me better structure (I think my classes are messy). I’ll share the GitHub repo.' },
  { student: 3, subject: 'Accounting', level: 'bachelors', helpType: 'explanation', budget: [1000, 2000], postedDaysAgo: 1, deadlineDays: 2,
    title: 'Explain consolidation of financial statements (BBS 3rd year)',
    description: 'Our chapter on holding company accounts is very confusing — goodwill, minority interest, and inter-company eliminations. I need clear explanations with one full worked example so I can solve the exercises in the textbook.' },
  { student: 4, subject: 'English & Writing', level: 'masters', helpType: 'proofreading', budget: [2000, 3500], postedDaysAgo: 1.4, deadlineDays: 6,
    title: 'Feedback and proofreading on my 4,000-word thesis chapter',
    description: 'I’ve written my literature review chapter and need detailed feedback on structure, flow, academic tone, and APA 7 referencing. Please use tracked changes and comments so I can learn from the edits — I don’t want it rewritten, just improved and explained.' },
  { student: 5, subject: 'Chemistry', level: 'plus2', helpType: 'exam_prep', budget: [800, 1500], postedDaysAgo: 2, deadlineDays: 7,
    title: '+2 board exam prep: organic chemistry reactions and mechanisms',
    description: 'Board exams are in a month and I keep mixing up named reactions (Aldol, Cannizzaro, Reimer–Tiemann…). I’d like a revision plan, a summary chart, and practice questions with explanations.' },
  { student: 6, subject: 'Data Science', level: 'bachelors', helpType: 'project_guidance', budget: [3000, 6000], postedDaysAgo: 2.5, deadlineDays: 10,
    title: 'Guidance on my machine learning project (house price prediction)',
    description: 'Final-year project. I have a dataset of Kathmandu house listings. I need guidance on cleaning the data, choosing features, comparing models (linear regression vs random forest) and evaluating them properly. Weekly check-ins would be ideal.' },
  { student: 7, subject: 'Law', level: 'bachelors', helpType: 'explanation', budget: [1500, 2500], postedDaysAgo: 3, deadlineDays: 4,
    title: 'Understanding doctrine of basic structure — case analysis help',
    description: 'I have to analyse a constitutional case and I don’t fully understand the basic structure doctrine and how it has been applied in South Asian jurisprudence. I need an explanation and help structuring my analysis using IRAC.' },
  { student: 0, subject: 'Physics', level: 'bachelors', helpType: 'tutoring', budget: [1200, 2500], postedDaysAgo: 3.5, deadlineDays: 5,
    title: 'Live tutoring: Gauss’s law and electric flux problems',
    description: 'I understand the formula but not how to choose a Gaussian surface. Looking for one or two video sessions going through problems with spheres, cylinders and planes of charge.' },
  { student: 1, subject: 'Nursing & Health', level: 'bachelors', helpType: 'explanation', budget: [1000, 2000], postedDaysAgo: 4, deadlineDays: 6,
    title: 'Writing nursing care plans — NANDA diagnoses explained',
    description: 'I need help understanding how to write nursing care plans (assessment, diagnosis, goals, interventions, rationale) for a diabetic patient case study. Please explain with an example different from my case.' },
  { student: 2, subject: 'Civil Engineering', level: 'bachelors', helpType: 'explanation', budget: [1500, 3000], postedDaysAgo: 5, deadlineDays: 8,
    title: 'Moment distribution method for continuous beams',
    description: 'Our structural analysis course covers moment distribution and I keep getting the distribution factors and carry-over wrong. I want a clear explanation and a couple of solved examples.' },
  { student: 3, subject: 'Business Studies', level: 'bachelors', helpType: 'project_guidance', budget: [2000, 4000], postedDaysAgo: 6, deadlineDays: 9,
    title: 'Internship report structure and SWOT analysis guidance',
    description: 'I completed my internship at a commercial bank and need to write the report. I need guidance on structure, how to do a proper SWOT analysis, and feedback on my draft sections as I write them.' },
];

const OFFER_MESSAGES = [
  'Hi! This is exactly the kind of topic I teach every semester. I’d start by checking what you already know, then work through carefully chosen examples with you step by step. You’ll get a short summary sheet at the end so you can revise on your own.',
  'Happy to help. I’ll explain the underlying concept first, then we’ll do two or three examples together, and finally you’ll try one while I guide you. I can also do a quick video call if that’s easier for you.',
  'I have a lot of experience with this at your level. My plan: (1) clarify the theory with a simple analogy, (2) walk through a full example, (3) review your approach on the problem set and point out where you’re going wrong.',
];

async function main() {
  const reset = process.argv.includes('--reset');
  if (reset) {
    console.log('Resetting tables…');
    await db.execute(sql`truncate table reviews, messages, contracts, offers, requests, helper_subjects, notifications, inquiries, subjects, users restart identity cascade`);
  } else {
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
    if (n > 0) {
      console.log('Database already has data. Run with --reset to wipe and reseed.');
      return;
    }
  }

  const passwordHash = await bcrypt.hash('password123', 10);

  console.log('Subjects…');
  const subjectRows = await db
    .insert(subjects)
    .values(SUBJECTS.map(([name, group, icon, description], i) => ({ name, group, icon, description, slug: name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), sortOrder: i })))
    .returning();
  const subjectId = (name: string) => subjectRows.find((s) => s.name === name)!.id;

  console.log('Helpers…');
  const helperRows = await db
    .insert(users)
    .values(
      HELPERS.map((h, i) => ({
        name: h.name,
        email: h.email ?? `${h.name.toLowerCase().replace(/^(dr|advocate)\.?\s+/, '').replace(/[^a-z]+/g, '.')}@demo.test`,
        passwordHash,
        role: 'helper' as const,
        helperStatus: 'approved' as const,
        headline: h.headline,
        bio: h.bio,
        education: h.education,
        yearsExperience: h.years,
        hourlyRate: rs(h.rate),
        institution: h.institution,
        languages: h.languages ?? 'English, Nepali',
        phone: `98${String(41000000 + i * 1234567).slice(0, 8)}`,
        createdAt: ago(400 - i * 25),
        lastSeenAt: ago(i * 0.05),
      }))
    )
    .returning();
  await db.insert(helperSubjects).values(
    HELPERS.flatMap((h, i) => h.subjects.map((s) => ({ helperId: helperRows[i].id, subjectId: subjectId(s) })))
  );
  // One helper waiting for verification, to demo the admin queue.
  const [pendingHelper] = await db
    .insert(users)
    .values({
      name: 'Deepak Yadav', email: 'pending-helper@demo.test', passwordHash, role: 'helper', helperStatus: 'pending',
      headline: 'MSc Biology · Genetics and cell biology tutor',
      bio: 'I recently completed my MSc in Biology and have tutored +2 students for three years. I enjoy breaking down genetics problems into simple steps and drawing clear diagrams.',
      education: 'MSc Zoology, Tribhuvan University', yearsExperience: 3, hourlyRate: rs(700), phone: '9812345678', institution: 'Tribhuvan University',
    })
    .returning();
  await db.insert(helperSubjects).values({ helperId: pendingHelper.id, subjectId: subjectId('Biology') });

  console.log('Students…');
  const studentRows = await db
    .insert(users)
    .values(
      STUDENTS.map(([name, email, institution], i) => ({
        name,
        email: email ?? `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@demo.test`,
        passwordHash,
        role: 'student' as const,
        institution,
        createdAt: ago(200 - i * 10),
      }))
    )
    .returning();

  const helpersFor = (subject: string) => HELPERS.map((h, i) => ({ h, row: helperRows[i] })).filter((x) => x.h.subjects.includes(subject));

  console.log('Open requests & offers…');
  for (const [idx, r] of OPEN_REQUESTS.entries()) {
    const candidates = helpersFor(r.subject);
    const offerCount = Math.min(candidates.length, idx % 4);
    const [req] = await db
      .insert(requests)
      .values({
        studentId: studentRows[r.student].id,
        subjectId: subjectId(r.subject),
        title: r.title,
        description: r.description,
        level: r.level,
        helpType: r.helpType,
        budgetMin: rs(r.budget[0]),
        budgetMax: rs(r.budget[1]),
        deadline: ahead(r.deadlineDays),
        createdAt: ago(r.postedDaysAgo),
        offerCount,
        viewCount: 5 + idx * 7,
        attachments: idx % 3 === 0 ? [{ url: 'https://example.com/brief.pdf', name: 'assignment-brief.pdf' }] : [],
      })
      .returning();
    if (offerCount) {
      await db.insert(offers).values(
        candidates.slice(0, offerCount).map((c, j) => ({
          requestId: req.id,
          helperId: c.row.id,
          amount: rs(Math.round((r.budget[0] + ((r.budget[1] - r.budget[0]) * (j + 1)) / (offerCount + 1)) / 100) * 100),
          deliveryDays: 2 + j,
          message: OFFER_MESSAGES[j % OFFER_MESSAGES.length],
          createdAt: new Date(req.createdAt.getTime() + (j + 1) * 3600_000 * 0.4),
        }))
      );
    }
  }

  console.log('Completed contracts & reviews…');
  const REVIEW_TEXT: [number, string][] = [
    [5, 'Explained everything so clearly. I finally understand the method and solved the rest of the problem set myself.'],
    [5, 'Very patient and responsive. The summary notes were incredibly helpful for revision.'],
    [5, 'Went above and beyond — answered all my follow-up questions the same day.'],
    [4, 'Good explanations and delivered on time. Would have liked one more example, but very helpful overall.'],
    [5, 'Best tutor I’ve worked with. Broke down a really confusing topic into simple steps.'],
    [5, 'Gave detailed feedback on my draft and explained every suggestion. My writing has improved a lot.'],
    [4, 'Knowledgeable and friendly. Helped me structure my project properly.'],
  ];
  const completedPlan: { helper: number; student: number; subject: string; title: string; amount: number; daysAgo: number }[] = [];
  HELPERS.forEach((h, hi) => {
    const n = 2 + (hi % 4);
    for (let k = 0; k < n; k++) {
      completedPlan.push({
        helper: hi,
        student: (hi + k) % STUDENTS.length,
        subject: h.subjects[k % h.subjects.length],
        title: [`Walkthrough of ${h.subjects[k % h.subjects.length].toLowerCase()} problem set`, `Feedback session on ${h.subjects[k % h.subjects.length].toLowerCase()} coursework`, `Exam revision: ${h.subjects[k % h.subjects.length]}`][k % 3],
        amount: Math.round((h.rate * (1.5 + (k % 3))) / 100) * 100,
        daysAgo: 8 + hi * 9 + k * 17,
      });
    }
  });

  for (const [i, p] of completedPlan.entries()) {
    const [req] = await db
      .insert(requests)
      .values({
        studentId: studentRows[p.student].id, subjectId: subjectId(p.subject), title: p.title,
        description: 'I needed help understanding the core concepts and checking my approach on the exercises.',
        level: 'bachelors', helpType: 'explanation', budgetMin: rs(p.amount * 0.8), budgetMax: rs(p.amount * 1.3),
        deadline: ago(p.daysAgo - 3), status: 'completed', offerCount: 1, createdAt: ago(p.daysAgo),
      })
      .returning();
    const [offer] = await db
      .insert(offers)
      .values({ requestId: req.id, helperId: helperRows[p.helper].id, amount: rs(p.amount), deliveryDays: 2, message: OFFER_MESSAGES[0], status: 'accepted', createdAt: ago(p.daysAgo - 0.1) })
      .returning();
    const fee = Math.round(rs(p.amount) * 0.1);
    const [c] = await db
      .insert(contracts)
      .values({
        number: `SB-DEMO-${String(1000 + i)}`, requestId: req.id, offerId: offer.id, studentId: studentRows[p.student].id, helperId: helperRows[p.helper].id,
        amount: rs(p.amount), serviceFee: fee, total: rs(p.amount) + fee, status: 'completed', paymentMethod: i % 2 ? 'khalti' : 'esewa', paymentStatus: 'paid',
        paymentReference: `DEMO${100000 + i}`, payoutStatus: p.daysAgo > 12 ? 'released' : 'held', dueAt: ago(p.daysAgo - 2), paidAt: ago(p.daysAgo - 0.2),
        deliveredAt: ago(p.daysAgo - 1.8), completedAt: ago(p.daysAgo - 2), createdAt: ago(p.daysAgo - 0.2), updatedAt: ago(p.daysAgo - 2),
      })
      .returning();
    const [rating, comment] = REVIEW_TEXT[i % REVIEW_TEXT.length];
    await db.insert(reviews).values({ contractId: c.id, studentId: c.studentId, helperId: c.helperId, rating, comment, createdAt: ago(p.daysAgo - 2.1) });
  }

  // Denormalised helper stats from the seeded reviews/contracts.
  await db.execute(sql`
    update users u set
      rating_avg = coalesce((select avg(rating) from reviews r where r.helper_id = u.id), 0),
      rating_count = (select count(*) from reviews r where r.helper_id = u.id),
      completed_count = (select count(*) from contracts c where c.helper_id = u.id and c.status = 'completed')
    where u.role = 'helper'`);

  console.log('Live contracts for the demo accounts…');
  const sita = studentRows[0];
  const prakash = helperRows[0];
  // 1) Active job with a conversation
  {
    const [req] = await db.insert(requests).values({
      studentId: sita.id, subjectId: subjectId('Mathematics'), title: 'Understanding eigenvalues and eigenvectors for my linear algebra course',
      description: 'I can compute them mechanically but I don’t understand what they mean geometrically or why diagonalisation works. Need explanations and a few examples.',
      level: 'bachelors', helpType: 'explanation', budgetMin: rs(1500), budgetMax: rs(2500), deadline: ahead(2), status: 'hired', offerCount: 1, createdAt: ago(2),
    }).returning();
    const [offer] = await db.insert(offers).values({ requestId: req.id, helperId: prakash.id, amount: rs(2000), deliveryDays: 3, message: OFFER_MESSAGES[2], status: 'accepted', createdAt: ago(1.9) }).returning();
    const [c] = await db.insert(contracts).values({
      number: 'SB-DEMO-2001', requestId: req.id, offerId: offer.id, studentId: sita.id, helperId: prakash.id, amount: rs(2000), serviceFee: rs(200), total: rs(2200),
      status: 'active', paymentMethod: 'esewa', paymentStatus: 'paid', paymentReference: 'DEMO-ESEWA-1', dueAt: ahead(1.2), paidAt: ago(1.7), createdAt: ago(1.8), updatedAt: ago(0.2),
    }).returning();
    await db.insert(messages).values([
      { contractId: c.id, kind: 'system', body: 'Sita Sharma accepted the offer of Rs 2,000. Work starts once payment is secured in escrow.', createdAt: ago(1.8) },
      { contractId: c.id, kind: 'system', body: 'Payment of Rs 2,200 secured in escrow. The helper can start work now.', createdAt: ago(1.7) },
      { contractId: c.id, senderId: prakash.id, body: 'Hi Sita! Thanks for choosing me. Could you share which textbook chapter you’re on and one problem you found confusing? I’ll tailor the examples to that.', createdAt: ago(1.6) },
      { contractId: c.id, senderId: sita.id, body: 'Hi! We’re on chapter 5 (Lay’s Linear Algebra). Problem 5.3 #12 — I got the eigenvalues but have no idea what diagonalising actually does.', attachments: [{ url: 'https://example.com/problem-5-3.pdf', name: 'problem-5-3.pdf' }], createdAt: ago(1.5) },
      { contractId: c.id, senderId: prakash.id, body: 'Perfect, that’s a great one to build intuition with. I’m preparing a short visual explanation (think of the matrix as stretching space along special directions) plus three worked examples. Expect it tomorrow.', createdAt: ago(0.2) },
    ]);
  }
  // 2) Delivered job waiting for Sita's approval
  {
    const helper = helperRows[4]; // Aayush — writing
    const [req] = await db.insert(requests).values({
      studentId: sita.id, subjectId: subjectId('English & Writing'), title: 'Feedback on my argumentative essay structure (1,500 words)',
      description: 'I want feedback on whether my thesis is clear, whether my paragraphs follow logically, and if my Harvard referencing is correct.',
      level: 'bachelors', helpType: 'proofreading', budgetMin: rs(1000), budgetMax: rs(1800), deadline: ahead(1), status: 'hired', offerCount: 1, createdAt: ago(4),
    }).returning();
    const [offer] = await db.insert(offers).values({ requestId: req.id, helperId: helper.id, amount: rs(1400), deliveryDays: 2, message: OFFER_MESSAGES[1], status: 'accepted', createdAt: ago(3.9) }).returning();
    const [c] = await db.insert(contracts).values({
      number: 'SB-DEMO-2002', requestId: req.id, offerId: offer.id, studentId: sita.id, helperId: helper.id, amount: rs(1400), serviceFee: rs(140), total: rs(1540),
      status: 'delivered', paymentMethod: 'khalti', paymentStatus: 'paid', paymentReference: 'DEMO-KHALTI-1', dueAt: ahead(0.5), paidAt: ago(3.7), deliveredAt: ago(0.4), createdAt: ago(3.8), updatedAt: ago(0.4),
    }).returning();
    await db.insert(messages).values([
      { contractId: c.id, kind: 'system', body: 'Payment of Rs 1,540 secured in escrow. The helper can start work now.', createdAt: ago(3.7) },
      { contractId: c.id, senderId: sita.id, body: 'Here’s my draft. Please focus on structure first!', attachments: [{ url: 'https://example.com/essay-draft.docx', name: 'essay-draft.docx' }], createdAt: ago(3.6) },
      { contractId: c.id, senderId: helper.id, kind: 'delivery', body: 'Here’s your annotated draft with comments explaining each suggestion. Main points: (1) your thesis is strong but appears in paragraph 2 — move it to the end of your intro; (2) paragraphs 3 and 4 make the same argument and could merge; (3) four Harvard citations are missing page numbers. I’ve also added a one-page guide on topic sentences.', attachments: [{ url: 'https://example.com/essay-feedback.docx', name: 'essay-feedback-annotated.docx' }, { url: 'https://example.com/topic-sentences.pdf', name: 'topic-sentences-guide.pdf' }], createdAt: ago(0.4) },
    ]);
    await db.insert(notifications).values({ userId: sita.id, title: 'Your helper has delivered 📬', body: 'Review the delivery, then approve it or request a revision.', href: `/dashboard/contracts/${c.id}`, createdAt: ago(0.4) });
  }

  await db.insert(notifications).values([
    { userId: sita.id, title: 'New offer on “Help me understand Laplace transforms…”', body: 'Dr. Prakash Adhikari offered a price with delivery in 2 day(s).', href: '/dashboard/requests', createdAt: ago(0.05) },
    { userId: prakash.id, title: 'You received a 5★ review', body: 'Explained everything so clearly…', href: `/experts/${prakash.id}`, createdAt: ago(1) },
  ]);
  await db.insert(inquiries).values({ name: 'Bishal K.', email: 'bishal@example.com', topic: 'helper', message: 'Hi, I have an MSc in Statistics. How long does verification usually take?' });

  console.log('\n✅ Seed complete. Log in with student@demo.test / helper@demo.test (password: password123)');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
