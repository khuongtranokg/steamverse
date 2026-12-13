import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLessonsFromCsvText } from '@steamverse/core-engine';
import { createDbClient, lessons } from './index.js';

async function seed() {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const csvPath = path.resolve(__dirname, '../../../notion_30days_devnhi_database.csv');
  const csvText = fs.readFileSync(csvPath, 'utf-8');
  const parsedLessons = loadLessonsFromCsvText(csvText);

  const { db, pool } = createDbClient();
  try {
    for (const item of parsedLessons) {
      await db
        .insert(lessons)
        .values({
          dayNumber: item.dayNumber,
          slug: item.slug,
          weekLabel: item.weekLabel,
          title: item.title,
          ageTiers: item.ageTiers,
          logicConcept: item.logicConcept,
          hook3s: item.hook3s,
          starterBlocksJson: item.starterBlocks,
          starterCodePy: item.starterCodePy,
          starterCodeJs: item.starterCodeJs,
          bugMetadataJson: { bugLabel: item.bugLabel },
          testCasesJson: item.testCases,
          fiveStepConfigJson: item.fiveStepPrompts,
          videoChaptersJson: item.videoChapters,
          xpReward: item.xpReward,
        })
        .onConflictDoNothing({ target: lessons.slug });
    }
    console.log(`Seeded ${parsedLessons.length} STEAMVERSE lessons (30-day CSV + Pro SDLC).`);
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
