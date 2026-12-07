/* A narrow PostgREST test adapter. The production function and migration run unchanged. */
const path = require('node:path');
const fs = require('node:fs/promises');
const http = require('node:http');
const { PGlite } = require('@electric-sql/pglite');
const { pgcrypto } = require('@electric-sql/pglite/contrib/pgcrypto');

const root = path.resolve(__dirname, '..');
const tables = new Set(['colonial_matches', 'colonial_teams', 'colonial_quota_rosters']);
const rpc = new Set(['colonial_create_quota', 'colonial_change_quota']);
const jsonColumns = new Set(['quota_config', 'player_names', 'scores', 'golfers']);
const assets = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'],
  '/quota.js': ['quota.js', 'text/javascript'], '/quota-ui.js': ['quota-ui.js', 'text/javascript'],
  '/styles.css': ['styles.css', 'text/css'] };
const noCache = 'no-cache, no-store, must-revalidate';

function identifier(value) {
  if (!/^[a-z][a-z_]*$/.test(value)) throw new Error(`Invalid test adapter identifier ${value}`);
  return `"${value}"`;
}

async function rest(db, input, options = {}) {
  const url = new URL(input);
  const object = JSON.parse(options.body || 'null');
  const [, , , name, functionName] = url.pathname.split('/');
  const args = [];
  const bind = (value, json = false) => {
    args.push(json ? JSON.stringify(value) : value);
    return `$${args.length}`;
  };
  try {
    if (name === 'rpc' && rpc.has(functionName)) {
      const call = Object.entries(object).map(([key, value]) =>
        `${identifier(key)} => ${bind(value, ['config', 'scores_arg'].includes(key))}`).join(', ');
      const result = await db.query(`select public.${identifier(functionName)}(${call}) as value`, args);
      return Response.json(result.rows[0].value);
    }
    if (!tables.has(name)) return Response.json({ message: 'Unknown test table' }, { status: 404 });
    const columns = url.searchParams.get('select');
    const select = !columns || columns === '*' ? '*' : columns.split(',').map(identifier).join(', ');
    const filters = [...url.searchParams].filter(([key]) => !['select', 'order'].includes(key));
    const where = filters.length ? ' where ' + filters.map(([key, filter]) => {
      const value = filter.slice(3);
      return filter === 'is.null' ? `${identifier(key)} is null` : `${identifier(key)} = ${bind(value)}`;
    }).join(' and ') : '';
    const table = `public.${identifier(name)}`;
    let statement;
    switch (options.method) {
      case 'POST': {
        const rows = Array.isArray(object) ? object : [object];
        const keys = Object.keys(rows[0]);
        const values = rows.map(row => `(${keys.map(key => bind(row[key], jsonColumns.has(key))).join(', ')})`);
        statement = `insert into ${table} (${keys.map(identifier).join(', ')}) values ${values.join(', ')} returning ${select}`;
        break;
      }
      case 'PATCH': {
        const fields = Object.entries(object).map(([key, value]) => `${identifier(key)} = ${bind(value, jsonColumns.has(key))}`);
        statement = `update ${table} set ${fields.join(', ')}${where} returning ${select}`;
        break;
      }
      case 'DELETE':
        await db.query(`delete from ${table}${where}`, args);
        return new Response(null, { status: 204 });
      default:
        statement = `select ${select} from ${table}${where}`;
        if (url.searchParams.get('order') === 'slot_number.asc') statement += ' order by slot_number';
    }
    const { rows } = await db.query(`with matches as (${statement}) select coalesce(jsonb_agg(to_jsonb(matches)), '[]') as value from matches`, args);
    return Response.json(rows[0].value);
  } catch (error) {
    return Response.json({ code: error.code, message: error.message }, { status: error.code === '23505' ? 409 : 400 });
  }
}

async function startBackend(beforeMigration = async () => {}) {
  const db = await PGlite.create({ extensions: { pgcrypto } });
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated, service_role;`);
  for (const file of ['supabase-shared-match.sql', 'supabase-cancel-match-migration.sql', 'supabase-game-type-migration.sql']) {
    await db.exec(await fs.readFile(path.join(root, file), 'utf8'));
  }
  await beforeMigration(db);
  const migration = await fs.readFile(path.join(root, 'supabase-quota-migration.sql'), 'utf8');
  await db.exec(migration);
  await db.exec(migration);
  await db.exec('set role service_role');
  const fetch = globalThis.fetch;
  process.env.SUPABASE_URL = 'https://colonial-test.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'local-test-only';
  globalThis.fetch = (url, options) => String(url).startsWith('https://colonial-test.invalid/') ?
    rest(db, url, options) : fetch(url, options);
  const { handler } = require('../netlify/functions/shared-match');
  const api = async body => {
    const result = await handler({ httpMethod: 'POST', body: JSON.stringify(body) });
    return { status: result.statusCode, payload: JSON.parse(result.body), headers: result.headers };
  };
  let server;
  return {
    db, api,
    async listen() {
      server = http.createServer(async (req, res) => {
        const route = new URL(req.url, 'http://localhost').pathname;
        if (route === '/.netlify/functions/shared-match') {
          let body = '';
          for await (const part of req) body += part;
          const result = await handler({ httpMethod: req.method, body });
          res.writeHead(result.statusCode, result.headers).end(result.body);
        } else if (Object.hasOwn(assets, route)) {
          const [file, type] = assets[route];
          res.writeHead(200, { 'Content-Type': type, 'Cache-Control': noCache });
          res.end(await fs.readFile(path.join(root, file)));
        } else res.writeHead(404).end();
      });
      await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
      return `http://127.0.0.1:${server.address().port}`;
    },
    async close() {
      globalThis.fetch = fetch;
      if (server) await new Promise(resolve => {
        server.close(resolve);
        server.closeAllConnections();
      });
      await db.close();
    }
  };
}

module.exports = { startBackend };
