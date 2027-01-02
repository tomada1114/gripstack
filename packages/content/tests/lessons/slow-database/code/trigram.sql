CREATE INDEX ON orders
  USING gin (item gin_trgm_ops);
