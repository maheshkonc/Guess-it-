import OpenAI from "openai";
import type { JikanAnime, JikanCharacter, JikanStaff, JikanEpisode } from "./jikan";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export interface AIGeneratedQuestion {
  questionText: string;
  options: string[];
  correctAnswer: number;
  starLevel: number;
  isBossQuestion: boolean;
  imageUrl: string | null;
}

interface AnimeData {
  anime: JikanAnime;
  characters: JikanCharacter[];
  staff: JikanStaff[];
  episodes: JikanEpisode[];
}

export async function generateAIQuizQuestions(
  animeData: AnimeData
): Promise<AIGeneratedQuestion[]> {
  const { anime, characters, staff, episodes } = animeData;
  const title = anime.title_english || anime.title;
  
  const mainCharacters = characters.filter(c => c.role === "Main").slice(0, 10);
  const supportingCharacters = characters.filter(c => c.role === "Supporting").slice(0, 10);
  const directors = staff.filter(s => s.positions.includes("Director"));
  const japaneseVAs = mainCharacters.flatMap(c => 
    c.voice_actors.filter(va => va.language === "Japanese")
  ).slice(0, 10);

  const animeContext = `
Anime Title: ${title}
Japanese Title: ${anime.title_japanese || "N/A"}
Type: ${anime.type}
Episodes: ${anime.episodes || "Unknown"}
Status: ${anime.status}
Year: ${anime.year || "Unknown"}
Season: ${anime.season || "Unknown"}
Score: ${anime.score || "N/A"}
Rank: ${anime.rank || "N/A"}
Popularity: ${anime.popularity || "N/A"}
Studios: ${anime.studios.map(s => s.name).join(", ") || "Unknown"}
Genres: ${anime.genres.map(g => g.name).join(", ") || "Unknown"}
Themes: ${anime.themes.map(t => t.name).join(", ") || "Unknown"}
Demographics: ${anime.demographics.map(d => d.name).join(", ") || "Unknown"}
Synopsis: ${anime.synopsis?.slice(0, 500) || "N/A"}

Main Characters: ${mainCharacters.map(c => c.character.name).join(", ") || "None listed"}
Supporting Characters: ${supportingCharacters.map(c => c.character.name).join(", ") || "None listed"}
Directors: ${directors.map(d => d.person.name).join(", ") || "Unknown"}
Voice Actors (Japanese): ${japaneseVAs.map(va => `${va.person.name}`).join(", ") || "Unknown"}
First Episode Title: ${episodes[0]?.title || "Unknown"}
`;

  const systemPrompt = `You are a quiz question generator for an anime trivia game. Generate engaging, accurate quiz questions based on the provided anime data.

IMPORTANT RULES:
1. All questions must be factually accurate based on the provided data
2. Each question has exactly 4 options
3. The correct answer index is 0-3
4. Wrong answers should be plausible but clearly incorrect
5. Questions should test knowledge, not trick players
6. Avoid spoilers about major plot twists
7. Do NOT use emojis in questions or answers
8. Keep questions concise and clear

DIFFICULTY LEVELS (starLevel 1-10):
- Levels 1-2: Basic info (type, year, genre, studio, episode count range)
- Levels 3-4: Characters (main protagonist, character names, character roles)
- Levels 5-6: Production (voice actors, directors, themes, demographics)
- Levels 7-8: Deep knowledge (MAL ranking range, season, specific episode titles)
- Levels 9-10: Expert trivia (obscure details, specific staff, Japanese titles)

BOSS QUESTIONS (isBossQuestion: true):
- Include 1-2 boss questions at levels 5 and 10
- Boss questions should be more challenging but fair`;

  const userPrompt = `Generate 50 quiz questions for this anime, covering all 10 difficulty levels (5 questions per level). Include boss questions at levels 5 and 10.

${animeContext}

Return a JSON array of objects with this exact structure:
{
  "questions": [
    {
      "questionText": "Question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "starLevel": 1,
      "isBossQuestion": false
    }
  ]
}

Make sure:
- correctAnswer is the index (0-3) of the correct option
- Generate exactly 5 questions per starLevel (1-10)
- Boss questions at starLevel 5 and 10
- All answers are factually correct based on the provided data`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 4000,
      response_format: { type: "json_object" }
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      console.error("No content in OpenAI response");
      return [];
    }

    const parsed = JSON.parse(content);
    const questions: AIGeneratedQuestion[] = parsed.questions || [];

    // Validate and clean questions
    const validQuestions = questions.filter(q => 
      q.questionText && 
      Array.isArray(q.options) && 
      q.options.length === 4 &&
      typeof q.correctAnswer === "number" &&
      q.correctAnswer >= 0 && 
      q.correctAnswer <= 3 &&
      typeof q.starLevel === "number" &&
      q.starLevel >= 1 && 
      q.starLevel <= 10
    ).map(q => ({
      ...q,
      imageUrl: null // AI doesn't generate images
    }));

    // Validate minimum 50 questions
    if (validQuestions.length < 50) {
      console.error(`AI generated only ${validQuestions.length} valid questions, need at least 50`);
      throw new Error(`Generated only ${validQuestions.length} questions, need at least 50. Please try again.`);
    }

    // Validate 5 questions per star level
    for (let level = 1; level <= 10; level++) {
      const levelQuestions = validQuestions.filter(q => q.starLevel === level);
      if (levelQuestions.length < 5) {
        console.error(`Star level ${level} has only ${levelQuestions.length} questions, need at least 5`);
        throw new Error(`Insufficient questions for level ${level}. Please try again.`);
      }
    }

    // Validate boss questions at levels 5 and 10
    const level5Boss = validQuestions.filter(q => q.starLevel === 5 && q.isBossQuestion);
    const level10Boss = validQuestions.filter(q => q.starLevel === 10 && q.isBossQuestion);
    if (level5Boss.length === 0 || level10Boss.length === 0) {
      console.error("Missing boss questions at levels 5 or 10");
      throw new Error("Missing boss questions at required levels. Please try again.");
    }

    // Add character images to relevant questions
    const questionsWithImages = validQuestions.map(q => {
      // If question mentions a character by name, try to add their image
      const mentionedChar = [...mainCharacters, ...supportingCharacters].find(c => 
        q.questionText.includes(c.character.name)
      );
      if (mentionedChar) {
        return { ...q, imageUrl: mentionedChar.character.images.jpg.image_url };
      }
      // Add anime cover image to some level 1-2 questions
      if (q.starLevel <= 2 && Math.random() > 0.5) {
        return { ...q, imageUrl: anime.images.jpg.large_image_url };
      }
      return q;
    });

    console.log(`Successfully generated ${questionsWithImages.length} validated questions`);
    return questionsWithImages;
  } catch (error: any) {
    console.error("OpenAI API error:", error.message);
    throw new Error(`Failed to generate AI questions: ${error.message}`);
  }
}
