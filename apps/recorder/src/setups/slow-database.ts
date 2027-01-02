import { type PostgresSetup, type RowsReadTest } from "../gateways/postgres-system.ts";

/**
 * Member 1 has every 20th order, 5% of them; 39,999 others share the rest. Every order
 * is 10 seconds after the one before it.
 */
const SCHEMA_AND_DATA = `
  CREATE EXTENSION pg_trgm;

  CREATE TABLE orders (
    id bigint PRIMARY KEY,
    user_id integer NOT NULL,
    item text NOT NULL,
    price integer NOT NULL,
    created_at timestamptz NOT NULL,
    memo text NOT NULL
  );

  SELECT setseed(0.5);

  INSERT INTO orders
  SELECT
    n,
    CASE WHEN n % 20 = 0 THEN 1 ELSE 2 + floor(random() * 39999)::integer END,
    'item-' || substr(md5(n::text), 1, 12),
    100 + floor(random() * 9000)::integer,
    timestamptz '2026-01-01 00:00:00+00' + n * interval '10 seconds',
    repeat('x', 120)
  FROM generate_series(1, 2000000) AS n;
`;

/** Nothing measured lies between 400 and 100,000 rows, so the limit is far from both. */
const MAX_ROWS_READ = 1000;

function latestOrdersOf(user: number): RowsReadTest {
  return {
    query: `SELECT * FROM orders WHERE user_id = ${String(user)} ORDER BY created_at DESC LIMIT 20`,
    maxRowsRead: MAX_ROWS_READ,
  };
}

export const slowDatabase: PostgresSetup = {
  version: "16.16",
  schemaAndData: SCHEMA_AND_DATA,
  tests: {
    "few-orders": latestOrdersOf(77),
    "many-orders": latestOrdersOf(1),
    "partial-item": {
      // No ORDER BY: with one, an index on (created_at) is walked in place of the full
      // scan that the lesson says a B-tree on (item) ends in.
      query: "SELECT * FROM orders WHERE item LIKE '%a9200%'",
      maxRowsRead: MAX_ROWS_READ,
    },
  },
};
