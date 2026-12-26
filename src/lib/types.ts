/** Shared by browser and server. All money is a whole number of Tanzanian shillings. */

export type OrderType = "delivery" | "takeaway";
export type PaymentMethod = "cash";

export interface Option {
  id: string;
  name: string;
  /** Added to the item's base price. */
  price: number;
}

export interface OptionGroup {
  id: string;
  name: string;
  /** min 1 = required. max 1 = pick one. */
  min: number;
  max: number;
  options: Option[];
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  /** Price before options. Required size groups are priced relative to this. */
  basePrice: number;
  image?: string;
  popular?: boolean;
  groups: OptionGroup[];
}

export interface Category {
  id: string;
  name: string;
  note?: string;
}

export interface MenuItemView extends MenuItem {
  soldOut: boolean;
}

export interface OpenStatus {
  open: boolean;
  /** Short text for customers, such as "Open until 11:00 PM". */
  label: string;
}

export interface MenuResponse {
  categories: Category[];
  items: MenuItemView[];
  status: OpenStatus;
}

/** One choice of options for one item. Prices are never sent by the browser. */
export interface OrderLineInput {
  itemId: string;
  quantity: number;
  optionIds: string[];
  note?: string;
}

export interface CreateOrderInput {
  type: OrderType;
  payment: PaymentMethod;
  name: string;
  phone: string;
  /** Required for delivery. */
  area?: string;
  addressDetails?: string;
  note?: string;
  lines: OrderLineInput[];
  /** The total the customer saw. The server rejects the order if it differs. */
  expectedTotal: number;
}

export interface CreateOrderResponse {
  token: string;
  number: string;
}

export type OrderStatus =
  | "placed"
  | "preparing"
  | "ready"
  | "out_for_delivery"
  | "completed"
  | "cancelled";

export interface PricedLine {
  itemId: string;
  name: string;
  quantity: number;
  options: { id: string; name: string; price: number }[];
  note?: string;
  unitPrice: number;
  lineTotal: number;
}

/** What a customer sees through their private link. Contains no name, phone or address. */
export interface PublicOrder {
  number: string;
  status: OrderStatus;
  type: OrderType;
  payment: PaymentMethod;
  lines: PricedLine[];
  total: number;
  createdAt: string;
  updatedAt: string;
  canCancel: boolean;
}

export interface StaffOrder extends Omit<PublicOrder, "canCancel"> {
  id: number;
  name: string;
  phone: string;
  area?: string;
  addressDetails?: string;
  note?: string;
}

export type ApiErrorCode =
  | "INVALID"
  | "CLOSED"
  | "SOLD_OUT"
  | "PRICE_CHANGED"
  | "NOT_FOUND"
  | "NOT_ALLOWED"
  | "UNAUTHORIZED"
  | "RATE_LIMITED"
  | "SERVER";

export interface ApiError {
  error: { code: ApiErrorCode; message: string; fields?: Record<string, string> };
}
