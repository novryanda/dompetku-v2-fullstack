"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

const CAT_COLORS = [
  "#a78bfa", "#6ee7b7", "#fde68a", "#fca5a5", "#93c5fd",
  "#f9a8d4", "#fdba74", "#86efac", "#c4b5fd", "#fbbf24",
  "#67e8f9", "#fb923c", "#a5b4fc", "#fda4af", "#bef264",
];

async function getUserId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) throw new Error("Unauthorized");
  return session.user.id;
}

// ─── Fetch All Data ─────────────────────────────────────────

export async function getFinanceData() {
  const userId = await getUserId();

  const [incomeSources, categories, transactions] = await Promise.all([
    prisma.incomeSource.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    }),
    prisma.category.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    }),
    prisma.transaction.findMany({
      where: { userId },
      orderBy: { date: "desc" },
    }),
  ]);

  return {
    incomeSources: incomeSources.map((s) => ({ ...s, createdAt: s.createdAt.toISOString(), updatedAt: s.updatedAt.toISOString() })),
    categories: categories.map((c) => ({ ...c, createdAt: c.createdAt.toISOString(), updatedAt: c.updatedAt.toISOString() })),
    transactions: transactions.map((t) => ({
      ...t,
      date: t.date.toISOString().slice(0, 10),
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
    })),
  };
}

// ─── Income Sources ─────────────────────────────────────────

export async function addIncomeSource(data: { name: string; icon: string }) {
  const userId = await getUserId();
  const count = await prisma.incomeSource.count({ where: { userId } });

  await prisma.incomeSource.create({
    data: {
      name: data.name,
      icon: data.icon,
      color: CAT_COLORS[count % CAT_COLORS.length],
      userId,
    },
  });
  revalidatePath("/dashboard");
}

export async function deleteIncomeSource(id: string) {
  const userId = await getUserId();
  await prisma.transaction.deleteMany({ where: { sourceId: id, userId } });
  await prisma.incomeSource.delete({ where: { id, userId } });
  revalidatePath("/dashboard");
}

// ─── Categories ─────────────────────────────────────────────

export async function addCategory(data: { name: string; icon: string; allocated: number }) {
  const userId = await getUserId();
  const count = await prisma.category.count({ where: { userId } });

  await prisma.category.create({
    data: {
      name: data.name,
      icon: data.icon,
      allocated: data.allocated,
      color: CAT_COLORS[count % CAT_COLORS.length],
      userId,
    },
  });
  revalidatePath("/dashboard");
}

export async function updateCategory(id: string, data: { name: string; icon: string; allocated: number }) {
  const userId = await getUserId();
  await prisma.category.update({
    where: { id, userId },
    data: { name: data.name, icon: data.icon, allocated: data.allocated },
  });
  revalidatePath("/dashboard");
}

export async function deleteCategory(id: string) {
  const userId = await getUserId();
  await prisma.transaction.deleteMany({
    where: {
      userId,
      OR: [{ categoryId: id }, { fromCategoryId: id }, { toCategoryId: id }],
    },
  });
  await prisma.category.delete({ where: { id, userId } });
  revalidatePath("/dashboard");
}

// ─── Transactions ───────────────────────────────────────────

export async function addTransaction(data: {
  type: string;
  amount: number;
  description?: string;
  date: string;
  sourceId?: string;
  categoryId?: string;
  fromCategoryId?: string;
  toCategoryId?: string;
}) {
  const userId = await getUserId();

  await prisma.transaction.create({
    data: {
      type: data.type,
      amount: data.amount,
      description: data.description || null,
      date: new Date(data.date),
      sourceId: data.sourceId || null,
      categoryId: data.categoryId || null,
      fromCategoryId: data.fromCategoryId || null,
      toCategoryId: data.toCategoryId || null,
      userId,
    },
  });
  revalidatePath("/dashboard");
}

export async function deleteTransaction(id: string) {
  const userId = await getUserId();
  await prisma.transaction.delete({ where: { id, userId } });
  revalidatePath("/dashboard");
}

// ─── Reset All ──────────────────────────────────────────────

export async function resetAllData() {
  const userId = await getUserId();
  await prisma.transaction.deleteMany({ where: { userId } });
  await prisma.category.deleteMany({ where: { userId } });
  await prisma.incomeSource.deleteMany({ where: { userId } });
  revalidatePath("/dashboard");
}
