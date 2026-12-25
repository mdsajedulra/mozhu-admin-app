export type Opt = { key: string; label: string };

export type Me = {
  user: { id: number; name: string; email: string; role: string };
  site: { name: string; url: string; logo: string; icon: string; currency: string; hotline: string };
  can: { orders: boolean; products: boolean; suppliers: boolean; settings: boolean; profit: boolean };
  statuses: Opt[];
  tabs: Opt[];
  call_tabs: Opt[];
  zones: Opt[];
  couriers: Opt[];
  default_courier: string;
  call_outcomes: Opt[];
  quick_notes: string[];
  resched_reasons?: string[];
  geo?: boolean;
  whatsapp?: boolean;
  wa_unread?: number;
  wa_confirm_text: string;
  version: string;
};

export type OrderItem = { item_id: number; thumb: string; name: string; qty: number; unit: number; total: number; product_id: number };

export type Note = { id: number; content: string; date: string; author?: string; customer?: boolean; [k: string]: any };

export type Order = {
  id: number;
  number: string;
  date: string;
  date_short: string;
  status: string;
  status_label: string;
  name: string;
  phone: string;
  phone_bd: string;
  alt_phone: string;
  city: string;
  address_1?: string;
  geo?: null | { d: number | null; t: number | null };
  resched?: null | { ts: number; label: string; date: string; time: string; relative: string; due: boolean; note: string; count: number };
  email: string;
  address: string;
  addr_zone: string;
  customer_note: string;
  items: OrderItem[];
  item_count: number;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  cod: number;
  payment: string;
  source: any;
  courier: null | { cid: string; tracking: string; status: string; url: string; label: string; message: string; sent_at: string; provider?: string; cod?: number; invoice?: string };
  confirm: any;
  call_why: any;
  call_bucket: string;
  calls: null | { tries: number; max: number; next: string; last?: string };
  staff_notes: any[];
  dup: null | { type: string; count: number };
  fraud: null | { ratio?: number; total?: number; success?: number; cancel?: number; [k: string]: any };
  notes?: Note[];
};

export type Product = {
  id: number;
  name: string;
  type: string;
  status: string;
  sku: string;
  price: string;
  regular_price: string;
  sale_price: string;
  manage_stock: boolean;
  stock: number | null;
  stock_status: string;
  image: string;
  image_id: number;
  cost: number | null;
  supplier: string;
  is_combo: boolean;
  total_sales: number;
  link: string;
  short_description?: string;
  description?: string;
  categories?: number[];
  gallery?: { id: number; url: string }[];
};

export type WaContact = { phone: string; name: string; preview: string; dir: string; unread: number; has_wa: number | null; order: number; onum: string; ostatus: string; oslug: string; ts: number; when: string; open: boolean };
export type WaMessage = { id: number; dir: 'in' | 'out'; type: string; body: string; media: number; mime: string; filename: string; template: string; status: string; error: string; by: string; order: number; ts: number; time: string; day: string };
export type WaThread = {
  contact: WaContact;
  messages: WaMessage[];
  states: { id: string; status: string; error: string }[];
  window: number;
  orders: { id: number; number: string; status: string; slug: string; total: number; date: string; items: string }[];
  profile: { orders: number; delivered: number; cancelled: number; spent: number; score: number | null };
  quick: string[];
  maps: { id: number; name: string; trigger: string }[];
  unread: number;
};
