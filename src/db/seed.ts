import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { ALGORITHM_LIST } from '@/lib/algorithms/registry';
import * as schema from './schema';

async function seed() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is required to seed PostgreSQL.');
  }
  const pool = new pg.Pool({ connectionString: url });
  const db = drizzle(pool, { schema });
  try {
    for (const algo of ALGORITHM_LIST) {
      await db
        .insert(schema.algorithms)
        .values({
          slug: algo.slug,
          category: algo.category,
          title: algo.title,
          taglineVi: algo.taglineVi,
          timeComplexity: algo.timeComplexity,
          spaceComplexity: algo.spaceComplexity,
          difficulty: algo.difficulty,
          ageTiers: algo.ageTiers,
          supportedModes: algo.supportedModes,
          defaultArrayJson: algo.defaultArray,
          bugPresetsJson: algo.bugPresets,
          fiveStepConfigJson: algo.fiveStepConfig,
          codePy: algo.codePy.join('\n'),
          codeJs: algo.codeJs.join('\n'),
        })
        .onConflictDoNothing({ target: schema.algorithms.slug });
    }
    console.log(`Seeded ${ALGORITHM_LIST.length} real algorithms into PostgreSQL.`);
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
