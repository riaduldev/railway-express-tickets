#!/usr/bin/env node
// Minimal migration runner for plain numbered SQL files in db/migrations/.
// - `npm run db:migrate` applies each file in order via psql (requires psql on PATH and DATABASE_URL set).
// - `npm run db:migrate:check` verifies every file in db/migrations has been applied (schema_migrations table).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(__dirname, '..', 'db', 'migrations');
const checkOnly = process.argv.includes('--check');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

function listFiles() {
  return fs
    .readdirSync(dir)
    .filter((f) => /^\d+.*\.sql$/.test(f))
    .sort();
}

function psql(sql) {
  return execFileSync('psql', ['-t', '-A', '-c', sql], {
    env: process.env,
    encoding: 'utf8',
  }).trim();
}

function appliedNames() {
  try {
    const out = psql("SELECT name FROM schema_migrations");
    return new Set(out.split('\n').filter(Boolean));
  } catch (e) {
    // schema_migrations does not exist yet
    return new Set();
  }
}

const files = listFiles();

if (checkOnly) {
  const applied = appliedNames();
  const pending = files.filter((f) => !applied.has(f));
  if (pending.length > 0) {
    console.error('Pending migrations:');
    for (const f of pending) console.error('  ' + f);
    process.exit(1);
  }
  process.exit(0);
}

// Ensure the tracking table exists
execFileSync('psql', ['-c', 'CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY);'], {
  env: process.env,
  stdio: 'inherit',
});

const applied = appliedNames();
for (const f of files) {
  if (applied.has(f)) continue;
  console.log(`applying ${f}`);
  execFileSync('psql', ['-f', path.join(dir, f)], {
    env: process.env,
    stdio: 'inherit',
  });
  execFileSync('psql', ['-c', `INSERT INTO schema_migrations (name) VALUES ('${f}');`], {
    env: process.env,
    stdio: 'inherit',
  });
}
