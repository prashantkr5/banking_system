
import pg from "pg";
import { env } from "./env.js";

const { Pool } = pg;

// Create PostgreSQL connection pool
const pool = new Pool({
  connectionString: env.DATABASE_URL,

  max: 10,

  idleTimeoutMillis: 30000,

  connectionTimeoutMillis: 5000,
});

// Handle unexpected pool errors
pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

// Test database connection
export const connectDatabase = async () => {
  try {
    const client = await pool.connect();

    console.log("Auth Service connected to PostgreSQL");

    client.release();

    return true;
  } catch (error) {
    console.error("PostgreSQL connection failed:", error.message);
    throw error;
  }
};

// Execute database queries
export const query = (text, params) => {
  return pool.query(text, params);
};

// Close all database connections
export const closeDatabase = async () => {
  await pool.end();
  console.log("PostgreSQL connection pool closed");
};

export default pool;
