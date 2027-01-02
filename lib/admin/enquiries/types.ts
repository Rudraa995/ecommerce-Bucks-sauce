export type EnquiryStatus = "New" | "Replied" | "Closed";

export type EnquiryNote = {
  id: string;
  text: string;
  adminName: string;
  createdAt: string;
};

export type WholesaleEnquiry = {
  type: "wholesale";
  id: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  expectedQuantity: string;
  message: string;
  createdAt: string;
  status: EnquiryStatus;
  notes: EnquiryNote[];
};

export type ContactEnquiry = {
  type: "contact";
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  createdAt: string;
  status: EnquiryStatus;
  notes: EnquiryNote[];
};

export type Enquiry = WholesaleEnquiry | ContactEnquiry;

export type EnquiryFilters = {
  type?: "wholesale" | "contact";
  search?: string;
  status?: EnquiryStatus | "All";
  from?: string;
  to?: string;
  city?: string;
  sort?: "date";
  dir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};

export type EnquiryStats = {
  newCount: number;
  repliedCount: number;
  closedCount: number;
  thisMonthCount: number;
};
