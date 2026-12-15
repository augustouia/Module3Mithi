/**
 * MySQL Database Connection Pool
 * Uses mysql2/promise for TiDB Cloud / MySQL compatibility
 */

import mysql, { PoolOptions, Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

// Database configuration from environment variables
const poolOptions: PoolOptions = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ecommerce',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: '+00:00',
  // TiDB Cloud specific
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
};

// Create singleton pool
let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    pool = mysql.createPool(poolOptions);
  }
  return pool;
}

export function getDb(): Pool {
  return getPool();
}

export async function getConnection(): Promise<PoolConnection> {
  const pool = getPool();
  return pool.getConnection();
}

export async function query<T = RowDataPacket[]>(sql: string, params?: any[]): Promise<[T, mysql.FieldPacket[]]> {
  const pool = getPool();
  return pool.query(sql, params);
}

export async function execute<T = ResultSetHeader>(sql: string, params?: any[]): Promise<[T, mysql.FieldPacket[]]> {
  const pool = getPool();
  return pool.execute(sql, params);
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

// Transaction helper
export async function transaction<T>(
  callback: (connection: PoolConnection) => Promise<T>
): Promise<T> {
  const connection = await getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export { Pool, PoolConnection, RowDataPacket, ResultSetHeader };