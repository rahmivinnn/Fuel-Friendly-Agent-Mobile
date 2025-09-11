import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from "@shared/schema";

// Use SQLite for development, PostgreSQL for production
const isDevelopment = process.env.NODE_ENV === 'development' || !process.env.DATABASE_URL;

let db: any;

if (isDevelopment) {
  // SQLite for development
  const sqlite = new Database('./dev.db');
  db = drizzle(sqlite, { schema });
  console.log('📦 Using SQLite database for development');
} else {
  // PostgreSQL for production (Vercel)
  try {
    const { Pool, neonConfig } = await import('@neondatabase/serverless');
    const ws = await import("ws");
    
    neonConfig.webSocketConstructor = ws.default;
    
    if (!process.env.DATABASE_URL) {
      throw new Error(
        "DATABASE_URL must be set for production. Did you forget to provision a database?",
      );
    }

    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    db = drizzle({ client: pool, schema });
    console.log('🐘 Using PostgreSQL database for production');
  } catch (error) {
    console.error('❌ Failed to connect to PostgreSQL, falling back to SQLite:', error);
    // Fallback to SQLite if PostgreSQL fails
    const sqlite = new Database('./dev.db');
    db = drizzle(sqlite, { schema });
    console.log('📦 Fallback to SQLite database');
  }
}

export { db };
