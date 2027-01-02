export type SubscriberStatus = "Active" | "Unsubscribed";

export type SubscriberSource = "Footer" | "Popup" | "Checkout";

export type Subscriber = {
  id: string;
  email: string;
  signupDate: string;
  source: SubscriberSource;
  status: SubscriberStatus;
};

export type SubscriberFilters = {
  search?: string;
  status?: SubscriberStatus | "All";
  from?: string;
  to?: string;
  sort?: "date";
  dir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};

export type SubscriberStats = {
  total: number;
  active: number;
  unsubscribed: number;
  newThisMonth: number;
};
