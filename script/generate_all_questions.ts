import { db } from "../server/db";
import { shows, questions } from "../shared/schema";
import { searchAnime, getAnimeById, getAnimeCharacters, getAnimeStaff, getAnimeEpisodes } from "../server/jikan";
import { getFullMovieData, getFullTVData } from "../server/tmdb";
import { generateAIQuizQuestions, generateMovieTVQuizQuestions } from "../server/openai";
import { eq, sql } from "drizzle-orm";

async function generateQuestionsForShow(show: typeof shows.$inferSelect) {
  console.log(`\nGenerating questions for: ${show.title} (${show.category})...`);
  
  try {
    let generatedQuestions;
    
    if (show.category === "anime") {
      if (!show.malId) {
        console.log(`  Skipping - no MAL ID`);
        return 0;
      }
      
      console.log(`  Fetching anime data from MAL (ID: ${show.malId})...`);
      const anime = await getAnimeById(show.malId);
      if (!anime) {
        console.log(`  Failed to fetch anime data`);
        return 0;
      }
      
      const characters = await getAnimeCharacters(show.malId);
      await new Promise(r => setTimeout(r, 400));
      const staff = await getAnimeStaff(show.malId);
      await new Promise(r => setTimeout(r, 400));
      const episodes = await getAnimeEpisodes(show.malId);
      await new Promise(r => setTimeout(r, 400));
      
      console.log(`  Generating AI questions...`);
      generatedQuestions = await generateAIQuizQuestions({
        anime,
        characters,
        staff,
        episodes
      });
    } else if (show.category === "movie" || show.category === "tv_series") {
      if (!show.tmdbId) {
        console.log(`  Skipping - no TMDB ID`);
        return 0;
      }
      
      console.log(`  Fetching ${show.category} data from TMDB (ID: ${show.tmdbId})...`);
      const tmdbData = show.category === "movie" 
        ? await getFullMovieData(show.tmdbId)
        : await getFullTVData(show.tmdbId);
        
      if (!tmdbData) {
        console.log(`  Failed to fetch TMDB data`);
        return 0;
      }
      
      console.log(`  Generating AI questions...`);
      generatedQuestions = await generateMovieTVQuizQuestions(tmdbData, show.title);
    } else {
      console.log(`  Unknown category`);
      return 0;
    }
    
    if (!generatedQuestions || generatedQuestions.length === 0) {
      console.log(`  Failed to generate questions`);
      return 0;
    }
    
    // Delete existing questions
    await db.delete(questions).where(eq(questions.showId, show.id));
    
    // Insert new questions
    for (const q of generatedQuestions) {
      await db.insert(questions).values({
        showId: show.id,
        starLevel: q.starLevel,
        questionText: q.questionText,
        options: q.options,
        correctAnswer: q.correctAnswer,
        isBossQuestion: q.isBossQuestion,
        imageUrl: q.imageUrl,
      });
    }
    
    // Update total questions count
    await db.update(shows).set({ totalQuestions: generatedQuestions.length }).where(eq(shows.id, show.id));
    
    console.log(`  Generated ${generatedQuestions.length} questions!`);
    return generatedQuestions.length;
    
  } catch (error) {
    console.error(`  Error: ${error}`);
    return 0;
  }
}

async function main() {
  console.log("Starting question generation for all shows...\n");
  
  // Get all shows that don't have questions yet
  const allShows = await db.select().from(shows).orderBy(shows.id);
  const showsWithoutQuestions = allShows.filter(s => !s.totalQuestions || s.totalQuestions === 0);
  
  console.log(`Found ${showsWithoutQuestions.length} shows without questions out of ${allShows.length} total shows.\n`);
  
  let totalGenerated = 0;
  let successCount = 0;
  
  for (const show of showsWithoutQuestions) {
    const count = await generateQuestionsForShow(show);
    if (count > 0) {
      totalGenerated += count;
      successCount++;
    }
    // Small delay between shows to avoid rate limiting
    await new Promise(r => setTimeout(r, 1000));
  }
  
  console.log(`\n========================================`);
  console.log(`Finished! Generated ${totalGenerated} questions for ${successCount} shows.`);
  console.log(`========================================`);
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
