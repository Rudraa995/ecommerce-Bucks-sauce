import { MOCK_SUBSCRIBERS } from "./mock-subscribers";
import type { Subscriber, SubscriberFilters, SubscriberStats, SubscriberStatus } from "./types";

const NETWORK_DELAY_MS = 150;

let subscribers = structuredClone(MOCK_SUBSCRIBERS);

function delay(ms = NETWORK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function inDateRange(iso: string, from?: string, to?: string) {
  const created = new Date(iso).getTime();
  if (from) {
    const start = new Date(`${from}T00:00:00+05:30`).getTime();
    if (created < start) return false;
  }
  if (to) {
    const end = new Date(`${to}T23:59:59+05:30`).getTime();
    if (created > end) return false;
  }
  return true;
}

export async function getSubscribers(filters: SubscriberFilters = {}) {
  await delay();
  const { search = "", status = "All", from, to, sort = "date", dir = "desc", page = 1, pageSize = 10 } = filters;

  let result = subscribers.filter((subscriber) => {
    if (status !== "All" && subscriber.status !== status) return false;
    if (search.trim() && !subscriber.email.toLowerCase().includes(normalize(search))) return false;
    if (!inDateRange(subscriber.signupDate, from, to)) return false;
    return true;
  });

  result.sort((a, b) => {
    const diff = new Date(a.signupDate).getTime() - new Date(b.signupDate).getTime();
    return dir === "asc" ? diff : -diff;
  });

  const total = result.length;
  const safePage = Math.max(1, page);
  const start = (safePage - 1) * pageSize;
  return { subscribers: result.slice(start, start + pageSize).map((item) => ({ ...item })), total, page: safePage, pageSize };
}

export async function getSubscriberStats() {
  await delay(80);
  const now = new Date();
  const istNow = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const monthStart = new Date(istNow.getFullYear(), istNow.getMonth(), 1);
  const monthStartUtc = new Date(monthStart.getTime() - (5 * 60 + 30) * 60 * 1000);

  let active = 0;
  let unsubscribed = 0;
  let newThisMonth = 0;
  subscribers.forEach((subscriber) => {
    if (subscriber.status === "Active") active += 1;
    else unsubscribed += 1;
    if (new Date(subscriber.signupDate).getTime() >= monthStartUtc.getTime()) newThisMonth += 1;
  });

  return { total: subscribers.length, active, unsubscribed, newThisMonth };
}

export async function updateSubscriberStatus(id: string, status: SubscriberStatus) {
  await delay(120);
  const subscriber = subscribers.find((entry) => entry.id === id);
  if (!subscriber) throw new Error("Subscriber not found.");
  subscriber.status = status;
  return { ...subscriber };
}

export async function deleteSubscriber(id: string) {
  await delay(120);
  const exists = subscribers.some((entry) => entry.id === id);
  if (!exists) throw new Error("Subscriber not found.");
  subscribers = subscribers.filter((entry) => entry.id !== id);
  return true;
}
