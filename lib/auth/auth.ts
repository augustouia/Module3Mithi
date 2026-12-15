/**
 * Authentication Utilities
 * Server-side auth for Next.js App Router
 */

import { cookies } from 'next/headers';
import { getDb } from '@/db/mysql';
import { RowDataPacket } from 'mysql2/promise';

export interface StaffUser {
  id: number;
  name: string;
  email: string;
  role: string;
  warehouseId: number | null;
  permissions: string[];
}

export interface JwtPayload {
  sub: number;
  email: string;
  role: string;
  warehouseId: number | null;
  iat: number;
  exp: number;
}

// Simple JWT secret (in production, use a proper secret from env)
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

// Get current staff user from session cookie
export async function getCurrentStaff(): Promise<StaffUser | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('wms_session');

    if (!sessionCookie?.value) {
      return null;
    }

    // Verify session (simplified - in production use proper JWT verification)
    const sessionId = sessionCookie.value;

    const db = getDb();
    const [sessions] = await db.query<RowDataPacket[]>(
      `SELECT s.*, u.id, u.name, u.email, u.role, u.warehouse_id
       FROM staff_sessions s
       JOIN users u ON s.user_id = u.id
       WHERE s.session_id = ? AND s.expires_at > NOW()`,
      [sessionId]
    );

    if (!sessions.length) {
      return null;
    }

    const session = sessions[0];

    // Get permissions based on role
    const permissions = getPermissionsForRole(session.role);

    return {
      id: session.id,
      name: session.name,
      email: session.email,
      role: session.role,
      warehouseId: session.warehouse_id,
      permissions,
    };
  } catch (error) {
    console.error('Auth error:', error);
    return null;
  }
}

// Get permissions for a role
function getPermissionsForRole(role: string): string[] {
  const rolePermissions: Record<string, string[]> = {
    'SUPER_ADMIN': [
      'warehouse:all',
      'inventory:all',
      'movements:all',
      'reservations:all',
      'reports:all',
      'users:all',
      'settings:all',
    ],
    'WAREHOUSE_MANAGER': [
      'warehouse:read',
      'warehouse:write',
      'inventory:read',
      'inventory:write',
      'movements:read',
      'movements:write',
      'reservations:read',
      'reservations:write',
      'reports:read',
    ],
    'WAREHOUSE_PERSONNEL': [
      'warehouse:read',
      'inventory:read',
      'inventory:write',
      'movements:read',
      'movements:write',
      'reservations:read',
      'reservations:write',
    ],
    'INVENTORY_STAFF': [
      'inventory:read',
      'inventory:write',
      'movements:read',
      'movements:write',
      'reports:read',
    ],
  };

  return rolePermissions[role] || [];
}

// Check if user has permission
export function hasPermission(user: StaffUser | null, permission: string): boolean {
  if (!user) return false;
  return user.permissions.includes(permission) || user.permissions.includes('warehouse:all');
}

// Create session for user
export async function createSession(userId: number): Promise<string> {
  const db = getDb();
  const sessionId = generateSessionId();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await db.query(
    `INSERT INTO staff_sessions (session_id, user_id, expires_at) VALUES (?, ?, ?)`,
    [sessionId, userId, expiresAt]
  );

  return sessionId;
}

// Delete session
export async function deleteSession(sessionId: string): Promise<void> {
  const db = getDb();
  await db.query(`DELETE FROM staff_sessions WHERE session_id = ?`, [sessionId]);
}

function generateSessionId(): string {
  return Math.random().toString(36).substring(2, 15) +
         Math.random().toString(36).substring(2, 15);
}

// Verify password (simplified - use bcrypt in production)
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  // In production, use bcrypt.compare(password, hash)
  return password === hash; // Simplified for demo
}

// Hash password (simplified - use bcrypt in production)
export async function hashPassword(password: string): Promise<string> {
  // In production, use bcrypt.hash(password, 10)
  return password; // Simplified for demo
}