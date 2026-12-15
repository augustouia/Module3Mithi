/**
 * WMS Permission System
 * Role-based access control for warehouse management
 */

import { StaffUser } from '@/lib/auth/auth';

// Permission definitions
export const PERMISSIONS = {
  // Warehouse
  WAREHOUSE_READ: 'warehouse:read',
  WAREHOUSE_WRITE: 'warehouse:write',
  WAREHOUSE_ALL: 'warehouse:all',

  // Inventory
  INVENTORY_READ: 'inventory:read',
  INVENTORY_WRITE: 'inventory:write',
  INVENTORY_ALL: 'inventory:all',

  // Movements
  MOVEMENTS_READ: 'movements:read',
  MOVEMENTS_WRITE: 'movements:write',
  MOVEMENTS_ALL: 'movements:all',

  // Reservations
  RESERVATIONS_READ: 'reservations:read',
  RESERVATIONS_WRITE: 'reservations:write',
  RESERVATIONS_ALL: 'reservations:all',

  // Reports
  REPORTS_READ: 'reports:read',
  REPORTS_ALL: 'reports:all',

  // Users
  USERS_READ: 'users:read',
  USERS_WRITE: 'users:write',
  USERS_ALL: 'users:all',

  // Settings
  SETTINGS_READ: 'settings:read',
  SETTINGS_WRITE: 'settings:write',
  SETTINGS_ALL: 'settings:all',
} as const;

export type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS];

export type Role = 'SUPER_ADMIN' | 'WAREHOUSE_MANAGER' | 'WAREHOUSE_PERSONNEL' | 'INVENTORY_STAFF';

// Role hierarchy (higher roles inherit lower role permissions)
export const ROLE_HIERARCHY: Record<Role, Permission[]> = {
  'SUPER_ADMIN': [
    PERMISSIONS.WAREHOUSE_ALL,
    PERMISSIONS.INVENTORY_ALL,
    PERMISSIONS.MOVEMENTS_ALL,
    PERMISSIONS.RESERVATIONS_ALL,
    PERMISSIONS.REPORTS_ALL,
    PERMISSIONS.USERS_ALL,
    PERMISSIONS.SETTINGS_ALL,
  ],
  'WAREHOUSE_MANAGER': [
    PERMISSIONS.WAREHOUSE_READ,
    PERMISSIONS.WAREHOUSE_WRITE,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_WRITE,
    PERMISSIONS.MOVEMENTS_READ,
    PERMISSIONS.MOVEMENTS_WRITE,
    PERMISSIONS.RESERVATIONS_READ,
    PERMISSIONS.RESERVATIONS_WRITE,
    PERMISSIONS.REPORTS_READ,
  ],
  'WAREHOUSE_PERSONNEL': [
    PERMISSIONS.WAREHOUSE_READ,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_WRITE,
    PERMISSIONS.MOVEMENTS_READ,
    PERMISSIONS.MOVEMENTS_WRITE,
    PERMISSIONS.RESERVATIONS_READ,
    PERMISSIONS.RESERVATIONS_WRITE,
  ],
  'INVENTORY_STAFF': [
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_WRITE,
    PERMISSIONS.MOVEMENTS_READ,
    PERMISSIONS.MOVEMENTS_WRITE,
    PERMISSIONS.REPORTS_READ,
  ],
};

// Check if user has a specific permission or role
export function can(user: StaffUser | null, permissionOrRole: Permission | Role): boolean {
  if (!user) return false;

  // Check if it's a role
  const roles: Role[] = ['SUPER_ADMIN', 'WAREHOUSE_MANAGER', 'WAREHOUSE_PERSONNEL', 'INVENTORY_STAFF'];
  if (roles.includes(permissionOrRole as Role)) {
    return user.role === permissionOrRole;
  }

  // Check direct permissions
  const permission = permissionOrRole as Permission;
  if (user.permissions.includes(permission)) return true;

  // Check if user has wildcard permission
  if (user.permissions.includes(PERMISSIONS.WAREHOUSE_ALL)) return true;
  if (user.permissions.includes(PERMISSIONS.INVENTORY_ALL)) return true;
  if (user.permissions.includes(PERMISSIONS.MOVEMENTS_ALL)) return true;
  if (user.permissions.includes(PERMISSIONS.RESERVATIONS_ALL)) return true;
  if (user.permissions.includes(PERMISSIONS.REPORTS_ALL)) return true;
  if (user.permissions.includes(PERMISSIONS.USERS_ALL)) return true;
  if (user.permissions.includes(PERMISSIONS.SETTINGS_ALL)) return true;

  return false;
}

// Check if user has a specific role
export function hasRole(user: StaffUser | null, role: Role): boolean {
  if (!user) return false;
  return user.role === role;
}

// Check if user has any of the permissions
export function canAny(user: StaffUser | null, permissions: Permission[]): boolean {
  if (!user) return false;
  return permissions.some(p => can(user, p));
}

// Check if user has all permissions
export function canAll(user: StaffUser | null, permissions: Permission[]): boolean {
  if (!user) return false;
  return permissions.every(p => can(user, p));
}

// Get all permissions for a role
export function getPermissionsForRole(role: string): Permission[] {
  return ROLE_HIERARCHY[role] || [];
}

// Check if user can access a specific warehouse
export function canAccessWarehouse(user: StaffUser | null, warehouseId: number): boolean {
  if (!user) return false;

  // Super admin and inventory staff can access all warehouses
  if (can(user, PERMISSIONS.WAREHOUSE_ALL) || can(user, PERMISSIONS.INVENTORY_ALL)) {
    return true;
  }

  // Warehouse manager can access their warehouse
  if (can(user, PERMISSIONS.WAREHOUSE_WRITE)) {
    return user.warehouseId === warehouseId;
  }

  // Warehouse personnel can only access their assigned warehouse
  return user.warehouseId === warehouseId;
}

// Check if user can manage inventory in a warehouse
export function canManageInventory(user: StaffUser | null, warehouseId: number): boolean {
  if (!user) return false;

  if (!canAccessWarehouse(user, warehouseId)) return false;

  return can(user, PERMISSIONS.INVENTORY_WRITE);
}

// Check if user can view inventory in a warehouse
export function canViewInventory(user: StaffUser | null, warehouseId: number): boolean {
  if (!user) return false;

  if (!canAccessWarehouse(user, warehouseId)) return false;

  return can(user, PERMISSIONS.INVENTORY_READ);
}

// Check if user can create movements
export function canCreateMovement(user: StaffUser | null, fromWarehouseId?: number, toWarehouseId?: number): boolean {
  if (!user) return false;

  if (!can(user, PERMISSIONS.MOVEMENTS_WRITE)) return false;

  // Check warehouse access for both warehouses
  if (fromWarehouseId && !canAccessWarehouse(user, fromWarehouseId)) return false;
  if (toWarehouseId && !canAccessWarehouse(user, toWarehouseId)) return false;

  return true;
}

// Check if user can manage reservations
export function canManageReservations(user: StaffUser | null, warehouseId: number): boolean {
  if (!user) return false;

  if (!canAccessWarehouse(user, warehouseId)) return false;

  return can(user, PERMISSIONS.RESERVATIONS_WRITE);
}

// Check if user can view reports
export function canViewReports(user: StaffUser | null): boolean {
  if (!user) return false;
  return can(user, PERMISSIONS.REPORTS_READ);
}

// Check if user can manage users
export function canManageUsers(user: StaffUser | null): boolean {
  if (!user) return false;
  return can(user, PERMISSIONS.USERS_WRITE);
}

// Check if user can manage settings
export function canManageSettings(user: StaffUser | null): boolean {
  if (!user) return false;
  return can(user, PERMISSIONS.SETTINGS_WRITE);
}