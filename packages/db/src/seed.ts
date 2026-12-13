import { ALGORITHM_CATALOG } from '@steamverse/core-engine';
import { createDbClient, lessons } from './index.js';

async function seed() {
  const { db, pool } = createDbClient();
  try {
    for (const item of ALGORITHM_CATALOG) {
      await db
        .insert(lessons)
        .values({
          slug: item.slug,
          category: item.category,
          difficulty: item.difficulty,
          timeComplexity: item.timeComplexity,
          title: item.title,
          ageTiers: item.ageTiers,
          logicConcept: item.logicConcept,
          hook3s: item.hook3s,
          captureTarget: item.captureTarget,
          socialHashtags: item.socialHashtags,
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
    console.log(`Seeded ${ALGORITHM_CATALOG.length} STEAMVERSE algorithm modules into PostgreSQL.`);
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
