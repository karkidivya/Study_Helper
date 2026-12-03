import 'server-only';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { contracts, offers, requests, subjects, users } from '@/lib/db/schema';
import type { ContractRowData } from '@/components/dashboard/contract-row';

export async function getUserContracts(userId: string, role: 'student' | 'helper', statuses?: ContractRowData['status'][]) {
  const mine = role === 'student' ? eq(contracts.studentId, userId) : eq(contracts.helperId, userId);
  const otherId = role === 'student' ? contracts.helperId : contracts.studentId;
  const rows = await db
    .select({
      id: contracts.id,
      number: contracts.number,
      title: requests.title,
      status: contracts.status,
      amount: contracts.amount,
      dueAt: contracts.dueAt,
      otherName: users.name,
      otherAvatar: users.avatarUrl,
    })
    .from(contracts)
    .innerJoin(requests, eq(requests.id, contracts.requestId))
    .innerJoin(users, eq(users.id, otherId))
    .where(statuses?.length ? and(mine, inArray(contracts.status, statuses)) : mine)
    .orderBy(desc(contracts.updatedAt));
  return rows satisfies ContractRowData[];
}

export async function getStudentRequests(userId: string) {
  return db
    .select({
      id: requests.id,
      title: requests.title,
      status: requests.status,
      offerCount: requests.offerCount,
      deadline: requests.deadline,
      budgetMin: requests.budgetMin,
      budgetMax: requests.budgetMax,
      createdAt: requests.createdAt,
      subjectName: subjects.name,
      contractId: contracts.id,
    })
    .from(requests)
    .leftJoin(subjects, eq(subjects.id, requests.subjectId))
    .leftJoin(contracts, eq(contracts.requestId, requests.id))
    .where(eq(requests.studentId, userId))
    .orderBy(desc(requests.createdAt));
}

export async function getHelperOffers(userId: string) {
  return db
    .select({
      id: offers.id,
      amount: offers.amount,
      deliveryDays: offers.deliveryDays,
      status: offers.status,
      createdAt: offers.createdAt,
      requestId: requests.id,
      requestTitle: requests.title,
      requestStatus: requests.status,
      deadline: requests.deadline,
      offerCount: requests.offerCount,
    })
    .from(offers)
    .innerJoin(requests, eq(requests.id, offers.requestId))
    .where(eq(offers.helperId, userId))
    .orderBy(desc(offers.createdAt));
}

export async function getHelperEarnings(userId: string) {
  const [totals] = await db
    .select({
      released: sql<number>`coalesce(sum(case when ${contracts.status} = 'completed' and ${contracts.payoutStatus} = 'released' then ${contracts.amount} end), 0)::int`,
      pendingPayout: sql<number>`coalesce(sum(case when ${contracts.status} = 'completed' and ${contracts.payoutStatus} = 'held' then ${contracts.amount} end), 0)::int`,
      inEscrow: sql<number>`coalesce(sum(case when ${contracts.status} in ('active','delivered','revision','disputed') then ${contracts.amount} end), 0)::int`,
    })
    .from(contracts)
    .where(eq(contracts.helperId, userId));

  const monthly = await db
    .select({
      month: sql<string>`to_char(date_trunc('month', ${contracts.completedAt}), 'Mon YY')`,
      m: sql<string>`date_trunc('month', ${contracts.completedAt})`,
      total: sql<number>`sum(${contracts.amount})::int`,
    })
    .from(contracts)
    .where(and(eq(contracts.helperId, userId), eq(contracts.status, 'completed'), sql`${contracts.completedAt} > now() - interval '6 months'`))
    .groupBy(sql`2`, sql`1`)
    .orderBy(sql`2`);

  const history = await db
    .select({
      id: contracts.id,
      number: contracts.number,
      title: requests.title,
      amount: contracts.amount,
      payoutStatus: contracts.payoutStatus,
      completedAt: contracts.completedAt,
    })
    .from(contracts)
    .innerJoin(requests, eq(requests.id, contracts.requestId))
    .where(and(eq(contracts.helperId, userId), eq(contracts.status, 'completed')))
    .orderBy(desc(contracts.completedAt))
    .limit(50);

  return { ...totals, monthly, history };
}
