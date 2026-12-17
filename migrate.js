const db = require('./db');
async function migrate() {
  await db.query(`CREATE TABLE IF NOT EXISTS public.simulacao_fraldas (
    id integer PRIMARY KEY CHECK (id = 1),
    version integer NOT NULL DEFAULT 0,
    edits jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`);
  await db.query(`INSERT INTO public.simulacao_fraldas (id, edits)
    VALUES (1, '[{},{},{},{},{},{},{},{}]') ON CONFLICT (id) DO NOTHING`);
}
migrate().catch(error => {
  console.error('Falha na migração', error.code);
  process.exitCode = 1;
}).finally(() => db.end());