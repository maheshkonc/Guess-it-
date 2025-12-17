import { db } from "../server/db";
import { shows, quotes, questions } from "../shared/schema";
import { generateShowQuotes } from "../server/openai";
import { eq, sql } from "drizzle-orm";

async function getCharacterNamesFromQuestions(showId: number): Promise<string[]> {
  const showQuestions = await db.select().from(questions).where(eq(questions.showId, showId));
  const characterNames = new Set<string>();
  
  for (const q of showQuestions) {
    if (q.questionText.toLowerCase().includes("who") || 
        q.questionText.toLowerCase().includes("character") ||
        q.questionText.toLowerCase().includes("voice")) {
      const opts = q.options as string[];
      for (const option of opts) {
        if (option && option.length > 2 && option.length < 50 && !option.includes("?")) {
          characterNames.add(option);
        }
      }
    }
  }
  
  return Array.from(characterNames).slice(0, 25);
}

async function generateQuotesForShow(show: typeof shows.$inferSelect) {
  console.log(`\nGenerating quotes for: ${show.title} (${show.category})...`);
  
  try {
    const existingQuotes = await db.select({ count: sql<number>`count(*)` })
      .from(quotes)
      .where(eq(quotes.showId, show.id));
    
    if (existingQuotes[0]?.count > 0) {
      console.log(`  Skipping - already has ${existingQuotes[0].count} quotes`);
      return 0;
    }
    
    const characterNames = await getCharacterNamesFromQuestions(show.id);
    console.log(`  Found ${characterNames.length} character names from questions`);
    
    const generatedQuotes = await generateShowQuotes(show.title, show.category, characterNames);
    
    if (!generatedQuotes || generatedQuotes.length === 0) {
      console.log(`  Failed to generate quotes`);
      return 0;
    }
    
    for (const q of generatedQuotes) {
      await db.insert(quotes).values({
        showId: show.id,
        quoteText: q.quoteText,
        characterName: q.characterName,
        wrongOptions: q.wrongOptions,
        difficulty: q.difficulty,
        episodeReference: q.context || null,
      });
    }
    
    console.log(`  Generated ${generatedQuotes.length} quotes!`);
    return generatedQuotes.length;
    
  } catch (error) {
    console.error(`  Error: ${error}`);
    return 0;
  }
}

async function main() {
  console.log("Starting quote generation for all shows...\n");
  
  const allShows = await db.select().from(shows).orderBy(shows.id);
  
  console.log(`Found ${allShows.length} total shows.\n`);
  
  let totalGenerated = 0;
  let successCount = 0;
  
  for (const show of allShows) {
    const count = await generateQuotesForShow(show);
    if (count > 0) {
      totalGenerated += count;
      successCount++;
    }
    await new Promise(r => setTimeout(r, 1000));
  }
  
  console.log(`\n========================================`);
  console.log(`Finished! Generated ${totalGenerated} quotes for ${successCount} shows.`);
  console.log(`========================================`);
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
