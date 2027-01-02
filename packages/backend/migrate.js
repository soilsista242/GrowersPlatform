const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

exports.handler = async (event) => {
  const action = (event && event.action) || 'migrate';
  if (action !== 'migrate') {
    return { statusCode: 400, body: JSON.stringify({ error: `Unsupported action: ${action}` }) };
  }

  const prisma = new PrismaClient();
  try {
    const migrationsDir = path.join(__dirname, 'prisma', 'migrations');
    const folders = fs
      .readdirSync(migrationsDir)
      .filter((f) => fs.existsSync(path.join(migrationsDir, f, 'migration.sql')))
      .sort();

    const applied = new Set(
      (await prisma.$queryRaw`SELECT migration_name FROM _prisma_migrations`).map((r) => r.migration_name),
    );

    const results = [];
    for (const folder of folders) {
      if (applied.has(folder)) continue;
      const sql = fs.readFileSync(path.join(migrationsDir, folder, 'migration.sql'), 'utf8');
      for (const raw of sql.split(/;\s*\n/)) {
        const statement = raw.trim();
        if (!statement || statement.startsWith('--')) continue;
        await prisma.$executeRawUnsafe(statement);
      }
      await prisma.$executeRaw`
        INSERT INTO _prisma_migrations (migration_name, started_at, finished_at, applied_at)
        VALUES (${folder}, now(), now(), now())
      `;
      results.push(folder);
    }

    return { statusCode: 200, body: JSON.stringify({ applied: results }) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  } finally {
    await prisma.$disconnect();
  }
};