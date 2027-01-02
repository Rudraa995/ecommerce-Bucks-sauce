import type { ContactEnquiry, Enquiry, WholesaleEnquiry } from "./types";

export const MOCK_WHOLESALE_ENQUIRIES: WholesaleEnquiry[] = [];
export const MOCK_CONTACT_ENQUIRIES: ContactEnquiry[] = [];

export const MOCK_ENQUIRIES: Enquiry[] = [
  ...MOCK_WHOLESALE_ENQUIRIES,
  ...MOCK_CONTACT_ENQUIRIES,
];
