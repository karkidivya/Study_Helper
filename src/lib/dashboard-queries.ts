import 'server-only';
import { aliasedTable, and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { contracts, quotes, requests, subjects, users } from '@/lib/db/schema';
import type { ContractRowData } from '@/components/dashboard/contract-row';

/** A user's engagements. Students see their tutor (null until assigned); tutors see the student. */
export async function getUserContracts(userId: string, role: 'student' | 'helper', statuses?: ContractRowData['status'][]) {
  const mine = role === 'student' ? eq(contracts.studentId, userId) : eq(contracts.helperId, userId);
  const other = aliasedTable(users, 'other');
  const otherId = role === 'student' ? contracts.helperId : contracts.studentId;
  const rows = await db
    .select({
      id: contracts.id,
      number: contracts.number,
      title: requests.title,
      status: contracts.status,
      amount: contracts.amount,
      currency: contracts.currency,
      dueAt: contracts.dueAt,
      otherName: other.name,
      otherAvatar: other.avatarUrl,
    })
    .from(contracts)
    .innerJoin(requests, eq(requests.id, contracts.requestId))
    .leftJoin(other, eq(other.id, otherId))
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
      currency: requests.currency,
      deadline: requests.deadline,
      offerAmount: requests.offerAmount,
      agreedAmount: requests.agreedAmount,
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

/** The negotiation history for a request, oldest first. */
export async function getQuotes(requestId: string) {
  return db.select().from(quotes).where(eq(quotes.requestId, requestId)).orderBy(asc(quotes.createdAt));
}
