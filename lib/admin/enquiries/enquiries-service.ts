import { MOCK_ENQUIRIES } from "./mock-enquiries";
import type {
  Enquiry,
  EnquiryFilters,
  EnquiryNote,
  EnquiryStats,
  EnquiryStatus,
} from "./types";

const NETWORK_DELAY_MS = 160;

let enquiries: Enquiry[] = structuredClone(MOCK_ENQUIRIES);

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

function matchesSearch(enquiry: Enquiry, query: string) {
  if (!query) return true;
  const q = normalize(query);
  if (enquiry.type === "wholesale") {
    return (
      enquiry.businessName.toLowerCase().includes(q) ||
      enquiry.contactPerson.toLowerCase().includes(q) ||
      enquiry.email.toLowerCase().includes(q) ||
      enquiry.phone.replace(/\s+/g, "").toLowerCase().includes(q) ||
      enquiry.city.toLowerCase().includes(q)
    );
  }
  return (
    enquiry.name.toLowerCase().includes(q) ||
    enquiry.email.toLowerCase().includes(q) ||
    enquiry.subject.toLowerCase().includes(q) ||
    (enquiry.phone ?? "").replace(/\s+/g, "").toLowerCase().includes(q)
  );
}

export async function getEnquiries(filters: EnquiryFilters = {}) {
  await delay();
  const {
    type,
    search = "",
    status = "All",
    from,
    to,
    city,
    sort = "date",
    dir = "desc",
    page = 1,
    pageSize = 10,
  } = filters;

  let result = enquiries.filter((enquiry) => {
    if (type && enquiry.type !== type) return false;
    if (!matchesSearch(enquiry, search)) return false;
    if (status !== "All" && enquiry.status !== status) return false;
    if (!inDateRange(enquiry.createdAt, from, to)) return false;
    if (city && enquiry.type === "wholesale" && enquiry.city !== city) return false;
    return true;
  });

  result.sort((a, b) => {
    const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    return dir === "asc" ? diff : -diff;
  });

  const total = result.length;
  const safePage = Math.max(1, page);
  const start = (safePage - 1) * pageSize;
  const paged = result.slice(start, start + pageSize);

  return { enquiries: paged.map((enquiry) => ({ ...enquiry, notes: [...enquiry.notes] })), total, page: safePage, pageSize };
}

export async function getEnquiry(id: string) {
  await delay(120);
  const enquiry = enquiries.find((entry) => entry.id === id);
  return enquiry ? { ...enquiry, notes: [...enquiry.notes] } : null;
}

export async function updateStatus(id: string, status: EnquiryStatus) {
  await delay(120);
  const enquiry = enquiries.find((entry) => entry.id === id);
  if (!enquiry) throw new Error("Enquiry not found.");
  enquiry.status = status;
  return { ...enquiry, notes: [...enquiry.notes] };
}

export async function addNote(id: string, text: string, adminName: string) {
  await delay(120);
  const enquiry = enquiries.find((entry) => entry.id === id);
  if (!enquiry) throw new Error("Enquiry not found.");
  if (!text.trim()) throw new Error("Note cannot be empty.");
  const note: EnquiryNote = {
    id: `note-${enquiry.notes.length + 1}`,
    text: text.trim(),
    adminName,
    createdAt: new Date().toISOString(),
  };
  enquiry.notes = [...enquiry.notes, note];
  return { ...enquiry, notes: [...enquiry.notes] };
}

export async function deleteEnquiry(id: string) {
  await delay(120);
  const exists = enquiries.some((entry) => entry.id === id);
  if (!exists) throw new Error("Enquiry not found.");
  enquiries = enquiries.filter((entry) => entry.id !== id);
  return true;
}

export async function getEnquiryStats() {
  await delay(80);
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  // Use IST month boundary.
  const istNow = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const istMonthStart = new Date(istNow.getFullYear(), istNow.getMonth(), 1);
  // Convert IST midnight to UTC by subtracting 5:30.
  const monthStartUtc = new Date(istMonthStart.getTime() - (5 * 60 + 30) * 60 * 1000);

  let newCount = 0;
  let repliedCount = 0;
  let closedCount = 0;
  let thisMonthCount = 0;

  enquiries.forEach((enquiry) => {
    if (enquiry.status === "New") newCount += 1;
    if (enquiry.status === "Replied") repliedCount += 1;
    if (enquiry.status === "Closed") closedCount += 1;
    if (new Date(enquiry.createdAt).getTime() >= monthStartUtc.getTime()) thisMonthCount += 1;
  });

  return { newCount, repliedCount, closedCount, thisMonthCount };
}
