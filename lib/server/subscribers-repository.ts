import { authDatabase } from "@/lib/auth";
import type { Subscriber, SubscriberFilters, SubscriberStats, SubscriberSource, SubscriberStatus } from "@/lib/admin/subscribers/types";

type DbRow = Record<string, unknown>;

function makeId() {
  return `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function rowToSubscriber(row: DbRow): Subscriber {
  return {
    id: String(row.id),
    email: String(row.email ?? ""),
    signupDate: new Date(String(row.signup_date)).toISOString(),
    source: String(row.source ?? "Footer") as SubscriberSource,
    status: String(row.status ?? "Active") as SubscriberStatus,
  };
}

export async function subscribePublic(email: string, source: SubscriberSource = "Footer"): Promise<Subscriber> {
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw new Error("Valid email is required.");
  const existing = await authDatabase.query(`SELECT * FROM subscribers WHERE lower(email) = $1`, [clean]);
  if (existing.rows[0]) {
    return rowToSubscriber(existing.rows[0] as DbRow);
  }
  const id = makeId();
  const result = await authDatabase.query(
    `INSERT INTO subscribers (id, email, source, status) VALUES ($1, $2, $3, 'Active') RETURNING *`,
    [id, clean, source],
  );
  return rowToSubscriber(result.rows[0] as DbRow);
}

export async function listAdminSubscribers(filters: SubscriberFilters = {}) {
  const { search = "", status = "All", from, to, sort = "date", dir = "desc", page = 1, pageSize = 10 } = filters;
  const where: string[] = [];
  const params: unknown[] = [];
  if (status && status !== "All") {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  if (search.trim()) {
    params.push(`%${search.trim()}%`);
    where.push(`email ILIKE $${params.length}`);
  }
  if (from) {
    params.push(`${from}T00:00:00+05:30`);
    where.push(`signup_date >= $${params.length}`);
  }
  if (to) {
    params.push(`${to}T23:59:59+05:30`);
    where.push(`signup_date <= $${params.length}`);
  }
  const sql = `SELECT * FROM subscribers ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY signup_date ${dir === "asc" ? "ASC" : "DESC"}`;
  const result = await authDatabase.query(sql, params);
  const rows = result.rows as DbRow[];
  const total = rows.length;
  const safePage = Math.max(1, page);
  const start = (safePage - 1) * pageSize;
  const subscribers = rows.slice(start, start + pageSize).map(rowToSubscriber);
  return { subscribers, total, page: safePage, pageSize };
}

export async function updateAdminSubscriberStatus(id: string, status: SubscriberStatus) {
  const result = await authDatabase.query(
    `UPDATE subscribers SET status = $2 WHERE id = $1 RETURNING *`,
    [id, status],
  );
  const row = result.rows[0] as DbRow | undefined;
  if (!row) throw new Error("Subscriber not found.");
  return rowToSubscriber(row);
}

export async function deleteAdminSubscriber(id: string) {
  const result = await authDatabase.query(`DELETE FROM subscribers WHERE id = $1`, [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function getAdminSubscriberStats(): Promise<SubscriberStats> {
  const result = await authDatabase.query(`SELECT * FROM subscribers`);
  const rows = result.rows as DbRow[];
  const now = new Date();
  const istNow = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const monthStart = new Date(istNow.getFullYear(), istNow.getMonth(), 1);
  const monthStartUtc = new Date(monthStart.getTime() - (5 * 60 + 30) * 60 * 1000);
  let active = 0, unsubscribed = 0, newThisMonth = 0;
  rows.forEach((row) => {
    if (String(row.status) === "Active") active++;
    else unsubscribed++;
    if (new Date(String(row.signup_date)).getTime() >= monthStartUtc.getTime()) newThisMonth++;
  });
  return { total: rows.length, active, unsubscribed, newThisMonth };
}