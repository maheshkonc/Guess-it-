import { getAnimeById, getAnimeCharacters, getAnimeStaff, getAnimeEpisodes } from "./server/jikan";
import { generateAIQuizQuestions } from "./server/openai";
import { db } from "./server/db";
import { questions, shows } from "./shared/schema";
import { eq } from "drizzle-orm";

async function main() {
  console.log("Fetching Naruto data from MAL...");
  
  const show = await db.select().from(shows).where(eq(shows.id, 2)).limit(1);
  if (!show[0] || !show[0].malId) {
    console.error("Naruto show not found or missing MAL ID");
    process.exit(1);
  }
  
  const malId = show[0].malId;
  console.log(`MAL ID: ${malId}`);
  
  const anime = await getAnimeById(malId);
  console.log(`Got anime: ${anime.title}, Year: ${anime.year}`);
  
  await new Promise(r => setTimeout(r, 400));
  const characters = await getAnimeCharacters(malId);
  console.log(`Got ${characters.length} characters`);
  
  await new Promise(r => setTimeout(r, 400));
  const staff = await getAnimeStaff(malId);
  console.log(`Got ${staff.length} staff`);
  
  await new Promise(r => setTimeout(r, 400));
  const episodes = await getAnimeEpisodes(malId);
  console.log(`Got ${episodes.length} episodes`);
  
  console.log("Generating AI questions...");
  const aiQuestions = await generateAIQuizQuestions({
    anime, characters, staff, episodes
  });
  
  console.log(`Generated ${aiQuestions.length} questions`);
  
  // Insert into database
  for (const q of aiQuestions) {
    await db.insert(questions).values({
      showId: 2,
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.correctAnswer,
      starLevel: q.starLevel,
      isBossQuestion: q.isBossQuestion,
      imageUrl: q.imageUrl
    });
  }
  
  console.log("Done! Questions inserted.");
}

main().catch(console.error);
