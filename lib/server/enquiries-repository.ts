import { authDatabase } from "@/lib/auth";
import type {
  ContactEnquiry,
  Enquiry,
  EnquiryFilters,
  EnquiryNote,
  EnquiryStatus,
  EnquiryStats,
  WholesaleEnquiry,
} from "@/lib/admin/enquiries/types";

type DbRow = Record<string, unknown>;

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function rowToNote(row: DbRow): EnquiryNote {
  return {
    id: String(row.id),
    text: String(row.text ?? ""),
    adminName: String(row.admin_name ?? ""),
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

async function getNotes(enquiryId: string): Promise<EnquiryNote[]> {
  const result = await authDatabase.query(
    `SELECT * FROM enquiry_notes WHERE enquiry_id = $1 ORDER BY created_at ASC`,
    [enquiryId],
  );
  return (result.rows as DbRow[]).map(rowToNote);
}

function rowToEnquiry(row: DbRow, notes: EnquiryNote[]): Enquiry {
  const type = String(row.type) as "wholesale" | "contact";
  const base = {
    id: String(row.id),
    type,
    status: String(row.status) as EnquiryStatus,
    createdAt: new Date(String(row.created_at)).toISOString(),
    notes,
  };
  if (type === "wholesale") {
    return {
      ...base,
      type: "wholesale",
      businessName: String(row.business_name ?? ""),
      contactPerson: String(row.contact_person ?? ""),
      phone: String(row.phone ?? ""),
      email: String(row.email ?? ""),
      city: String(row.city ?? ""),
      expectedQuantity: String(row.expected_quantity ?? ""),
      message: String(row.message ?? ""),
    } as WholesaleEnquiry;
  }
  return {
    ...base,
    type: "contact",
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    phone: row.phone ? String(row.phone) : undefined,
    subject: String(row.subject ?? "General enquiry"),
    message: String(row.message ?? ""),
  } as ContactEnquiry;
}

export async function createPublicEnquiry(input: Record<string, unknown>): Promise<Enquiry> {
  const type = String(input.type ?? "").trim();
  if (type !== "wholesale" && type !== "contact") {
    throw new Error("Invalid enquiry type.");
  }

  if (type === "contact") {
    const name = String(input.name ?? "").trim();
    const email = String(input.email ?? "").trim();
    const message = String(input.message ?? "").trim();
    if (!name) throw new Error("Name is required.");
    if (!isValidEmail(email)) throw new Error("Valid email is required.");
    if (!message) throw new Error("Message is required.");
    const id = makeId("enq");
    const result = await authDatabase.query(
      `INSERT INTO enquiries (id, type, status, name, email, phone, subject, message)
       VALUES ($1, 'contact', 'New', $2, $3, $4, $5, $6) RETURNING *`,
      [id, name, email, input.phone ? String(input.phone) : null, "General enquiry", message],
    );
    const row = result.rows[0] as DbRow;
    return rowToEnquiry(row, []);
  }

  // wholesale
  const businessName = String(input.businessName ?? "").trim();
  const contactPerson = String(input.contactPerson ?? "").trim();
  const email = String(input.email ?? "").trim();
  const message = String(input.message ?? "").trim();
  if (!businessName) throw new Error("Business name is required.");
  if (!contactPerson) throw new Error("Contact person is required.");
  if (!isValidEmail(email)) throw new Error("Valid email is required.");
  if (!message) throw new Error("Message is required.");

  let finalMessage = message;
  const how = input.how ? String(input.how).trim() : "";
  if (how) finalMessage = `${message}\nHow they heard about us: ${how}`;

  const id = makeId("enq");
  const result = await authDatabase.query(
    `INSERT INTO enquiries (id, type, status, business_name, contact_person, phone, email, city, expected_quantity, subject, message)
     VALUES ($1, 'wholesale', 'New', $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [
      id,
      businessName,
      contactPerson,
      input.phone ? String(input.phone) : null,
      email,
      input.city ? String(input.city) : null,
      input.expectedQuantity ? String(input.expectedQuantity) : null,
      "Wholesale enquiry",
      finalMessage,
    ],
  );
  const row = result.rows[0] as DbRow;
  return rowToEnquiry(row, []);
}

export async function listAdminEnquiries(filters: EnquiryFilters = {}) {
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

  const where: string[] = [];
  const params: unknown[] = [];

  if (type) {
    params.push(type);
    where.push(`type = $${params.length}`);
  }
  if (status && status !== "All") {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  if (city) {
    params.push(city);
    where.push(`city = $${params.length}`);
  }
  if (search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(name ILIKE $${idx} OR email ILIKE $${idx} OR subject ILIKE $${idx} OR business_name ILIKE $${idx} OR contact_person ILIKE $${idx} OR city ILIKE $${idx} OR phone ILIKE $${idx})`);
  }
  if (from) {
    params.push(`${from}T00:00:00+05:30`);
    where.push(`created_at >= $${params.length}`);
  }
  if (to) {
    params.push(`${to}T23:59:59+05:30`);
    where.push(`created_at <= $${params.length}`);
  }

  const sql = `SELECT * FROM enquiries
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY created_at ${dir === "asc" ? "ASC" : "DESC"}`;
  const result = await authDatabase.query(sql, params);
  const rows = result.rows as DbRow[];

  const total = rows.length;
  const safePage = Math.max(1, page);
  const start = (safePage - 1) * pageSize;
  const paged = rows.slice(start, start + pageSize);

  const enquiries = await Promise.all(
    paged.map(async (row) => {
      const notes = await getNotes(String(row.id));
      return rowToEnquiry(row, notes);
    }),
  );

  return { enquiries, total, page: safePage, pageSize };
}

export async function getAdminEnquiry(id: string): Promise<Enquiry | null> {
  const result = await authDatabase.query(`SELECT * FROM enquiries WHERE id = $1 LIMIT 1`, [id]);
  const row = result.rows[0] as DbRow | undefined;
  if (!row) return null;
  const notes = await getNotes(String(row.id));
  return rowToEnquiry(row, notes);
}

export async function updateAdminEnquiryStatus(id: string, status: EnquiryStatus): Promise<Enquiry> {
  const result = await authDatabase.query(
    `UPDATE enquiries SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [id, status],
  );
  const row = result.rows[0] as DbRow | undefined;
  if (!row) throw new Error("Enquiry not found.");
  const notes = await getNotes(String(row.id));
  return rowToEnquiry(row, notes);
}

export async function addAdminEnquiryNote(id: string, text: string, adminName: string): Promise<Enquiry> {
  if (!text.trim()) throw new Error("Note cannot be empty.");
  const check = await authDatabase.query(`SELECT id FROM enquiries WHERE id = $1`, [id]);
  if (!check.rows[0]) throw new Error("Enquiry not found.");
  await authDatabase.query(
    `INSERT INTO enquiry_notes (id, enquiry_id, text, admin_name) VALUES ($1, $2, $3, $4)`,
    [makeId("note"), id, text.trim(), adminName],
  );
  const result = await authDatabase.query(`SELECT * FROM enquiries WHERE id = $1`, [id]);
  const row = result.rows[0] as DbRow;
  const notes = await getNotes(id);
  return rowToEnquiry(row, notes);
}

export async function deleteAdminEnquiry(id: string): Promise<boolean> {
  const result = await authDatabase.query(`DELETE FROM enquiries WHERE id = $1`, [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function getAdminEnquiryStats(): Promise<EnquiryStats> {
  const result = await authDatabase.query(`SELECT * FROM enquiries`);
  const rows = result.rows as DbRow[];
  const now = new Date();
  const istNow = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const istMonthStart = new Date(istNow.getFullYear(), istNow.getMonth(), 1);
  const monthStartUtc = new Date(istMonthStart.getTime() - (5 * 60 + 30) * 60 * 1000);

  let newCount = 0, repliedCount = 0, closedCount = 0, thisMonthCount = 0;
  rows.forEach((row) => {
    const status = String(row.status);
    if (status === "New") newCount++;
    if (status === "Replied") repliedCount++;
    if (status === "Closed") closedCount++;
    if (new Date(String(row.created_at)).getTime() >= monthStartUtc.getTime()) thisMonthCount++;
  });
  return { newCount, repliedCount, closedCount, thisMonthCount };
}