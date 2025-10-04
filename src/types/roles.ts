// src/types/roles.ts

export type Role = 'admin' | 'manager' | 'finance' | 'claims';

export interface Permission {
  view: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
  cards: boolean;
  send: boolean; // controls ability to send (emails/WhatsApp)
}

export interface RolePermissions {
  dashboard: Permission;
  finance:   Permission;
  invoices:  Permission;
  customers: Permission;
  users:     Permission;

  // New modules
  whatsapp?: Permission;   // WhatsApp page
  bulkEmail?: Permission;  // Bulk Email page
}

export const DEFAULT_PERMISSIONS: Record<Role, RolePermissions> = {
  manager: {
    dashboard: { view: true,  create: true,  update: true,  delete: true,  cards: true, send: false },
    finance:   { view: true,  create: true,  update: true,  delete: true,  cards: true, send: false },
    invoices:  { view: true,  create: true,  update: true,  delete: true,  cards: true, send: false },
    customers: { view: true,  create: true,  update: true,  delete: true,  cards: true, send: false },
    users:     { view: true,  create: true,  update: true,  delete: true,  cards: true, send: false },

    // NEW
    whatsapp:  { view: true, create: false, update: false, delete: false, cards: false, send: true },
    bulkEmail: { view: true, create: false, update: false, delete: false, cards: false, send: true },
  },

  admin: {
    dashboard: { view: true,  create: false, update: true,  delete: false, cards: true, send: false },
    finance:   { view: true,  create: false, update: false, delete: false, cards: true, send: false },
    invoices:  { view: true,  create: true,  update: true,  delete: true,  cards: true, send: false },
    customers: { view: true,  create: false, update: false, delete: false, cards: true, send: false },
    users:     { view: true,  create: false, update: false, delete: false, cards: true, send: false },

    // NEW
    whatsapp:  { view: true, create: false, update: false, delete: false, cards: false, send: true },
    bulkEmail: { view: true, create: false, update: false, delete: false, cards: false, send: true },
  },

  finance: {
    dashboard: { view: true,  create: false, update: false, delete: false, cards: true, send: false },
    finance:   { view: true,  create: true,  update: true,  delete: false, cards: true, send: false },
    invoices:  { view: true,  create: true,  update: true,  delete: true,  cards: true, send: false },
    customers: { view: true,  create: false, update: false, delete: false, cards: true, send: false },
    users:     { view: false, create: false, update: false, delete: false, cards: false, send: false },

    // NEW
    whatsapp:  { view: true, create: false, update: false, delete: false, cards: false, send: true },
    bulkEmail: { view: true, create: false, update: false, delete: false, cards: false, send: true },
  },

  claims: {
    dashboard: { view: true,  create: false, update: false, delete: false, cards: false, send: false },
    finance:   { view: false, create: false, update: false, delete: false, cards: false, send: false },
    invoices:  { view: true,  create: true,  update: true,  delete: true,  cards: false, send: false },
    customers: { view: true,  create: true,  update: true,  delete: false, cards: false, send: false },
    users:     { view: false, create: false, update: false, delete: false, cards: false, send: false },

    // NEW
    whatsapp:  { view: true,  create: false, update: false, delete: false, cards: false, send: false },
    bulkEmail: { view: false, create: false, update: false, delete: false, cards: false, send: false },
  },
};

export function getDefaultPermissions(role: Role): RolePermissions {
  return DEFAULT_PERMISSIONS[role];
}
