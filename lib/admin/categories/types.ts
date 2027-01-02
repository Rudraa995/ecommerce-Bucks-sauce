export type CategoryStatus = "Active" | "Hidden";

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  status: CategoryStatus;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type CategoryFilters = {
  search?: string;
  status?: CategoryStatus | "All";
};

export type CategoryFormInput = {
  name: string;
  slug: string;
  description: string;
  image: string;
  status: CategoryStatus;
  displayOrder: string;
  productIds: string[];
};
