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
  
  const mainCharacters = characters.filter(c => c.role === "Main").slice(0, 15);
  const supportingCharacters = characters.filter(c => c.role === "Supporting").slice(0, 15);
  
  // Build comprehensive staff list with all roles
  const staffByRole: Record<string, string[]> = {};
  staff.forEach(s => {
    s.positions.forEach(pos => {
      if (!staffByRole[pos]) staffByRole[pos] = [];
      staffByRole[pos].push(s.person.name);
    });
  });
  
  const japaneseVAs = mainCharacters.flatMap(c => 
    c.voice_actors
      .filter(va => va.language === "Japanese")
      .map(va => ({ character: c.character.name, va: va.person.name }))
  );

  // Build the comprehensive data context
  const animeContext = `
=== ANIME DATA (USE ONLY THIS DATA - DO NOT USE OUTSIDE KNOWLEDGE) ===

BASIC INFO:
- English Title: ${title}
- Japanese Title: ${anime.title_japanese || "Not provided"}
- Type: ${anime.type}
- Total Episodes: ${anime.episodes !== null ? anime.episodes : "Unknown"}
- Status: ${anime.status}
- Year: ${anime.year || "Unknown"}
- Season: ${anime.season ? anime.season.charAt(0).toUpperCase() + anime.season.slice(1) : "Unknown"}
- MAL Score: ${anime.score !== null ? anime.score.toFixed(2) : "Not rated"}
- MAL Rank: ${anime.rank !== null ? `#${anime.rank}` : "Not ranked"}
- MAL Popularity: ${anime.popularity !== null ? `#${anime.popularity}` : "Unknown"}

PRODUCTION:
- Studios: ${anime.studios.map(s => s.name).join(", ") || "Unknown"}
- Genres: ${anime.genres.map(g => g.name).join(", ") || "None listed"}
- Themes: ${anime.themes.map(t => t.name).join(", ") || "None listed"}
- Demographics: ${anime.demographics.map(d => d.name).join(", ") || "None listed"}

STAFF:
${Object.entries(staffByRole).slice(0, 10).map(([role, names]) => `- ${role}: ${names.slice(0, 3).join(", ")}`).join("\n") || "No staff data"}

MAIN CHARACTERS:
${mainCharacters.map(c => `- ${c.character.name} (Main)`).join("\n") || "No main characters listed"}

SUPPORTING CHARACTERS:
${supportingCharacters.slice(0, 10).map(c => `- ${c.character.name} (Supporting)`).join("\n") || "No supporting characters listed"}

JAPANESE VOICE ACTORS:
${japaneseVAs.slice(0, 10).map(v => `- ${v.va} voices ${v.character}`).join("\n") || "No voice actor data"}

EPISODES (First 10):
${episodes.slice(0, 10).map((e, i) => `- Episode ${e.mal_id || i+1}: "${e.title}"`).join("\n") || "No episode data"}

SYNOPSIS:
${anime.synopsis || "No synopsis available"}
=== END OF DATA ===`;

  const systemPrompt = `You are a precise quiz question generator for an anime trivia game.

CRITICAL RULES - VIOLATION WILL CAUSE REJECTION:
1. ONLY use facts explicitly stated in the provided data. DO NOT use any outside knowledge.
2. If a fact is "Unknown", "Not provided", or "None listed", DO NOT create questions about it.
3. Every correct answer MUST be directly verifiable from the provided data.
4. Wrong answers must be plausible but clearly not matching any data provided.
5. DO NOT invent, assume, or hallucinate ANY information.
6. DO NOT use emojis anywhere.

QUESTION QUALITY RULES:
- Questions must be clear and unambiguous
- Wrong answers should be realistic alternatives (real studio names, real genre names, etc.)
- Avoid trick questions or wordplay
- Each question tests ONE specific fact

STAR LEVEL GUIDELINES (what data to use):
- Level 1-2: Type, episodes, year, genre, studio (basic facts anyone might know)
- Level 3-4: Main characters, themes, demographics, season
- Level 5-6: Voice actors, directors, supporting characters  
- Level 7-8: MAL score/rank ranges, specific staff roles, episode titles
- Level 9-10: Japanese title, specific episode details, detailed production info

BOSS QUESTIONS (isBossQuestion: true):
- Exactly 1 boss question at level 5 (challenging but fair)
- Exactly 1 boss question at level 10 (expert difficulty)

OUTPUT FORMAT:
Each question needs: questionText, options (array of 4 strings), correctAnswer (0-3 index), starLevel (1-10), isBossQuestion (boolean)`;

  const userPrompt = `Generate exactly 50 quiz questions for the anime below. 
Requirements:
- Exactly 5 questions per star level (levels 1-10)
- 1 boss question at level 5, 1 boss question at level 10
- ALL answers must be verifiable from the data below
- If you cannot find enough facts for a level, use variations of available facts

${animeContext}

Return valid JSON:
{
  "questions": [
    {
      "questionText": "Clear question text?",
      "options": ["Correct answer", "Wrong 1", "Wrong 2", "Wrong 3"],
      "correctAnswer": 0,
      "starLevel": 1,
      "isBossQuestion": false
    }
  ]
}

IMPORTANT: 
- The correctAnswer index must match where the correct answer is in the options array.
- Verify each answer exists in the provided data before including the question.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.2,
      max_tokens: 8000,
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
      q.options.every(opt => typeof opt === "string" && opt.length > 0) &&
      typeof q.correctAnswer === "number" &&
      q.correctAnswer >= 0 && 
      q.correctAnswer <= 3 &&
      typeof q.starLevel === "number" &&
      q.starLevel >= 1 && 
      q.starLevel <= 10
    ).map(q => ({
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.correctAnswer,
      starLevel: q.starLevel,
      isBossQuestion: q.isBossQuestion || false,
      imageUrl: null
    }));

    console.log(`Generated ${validQuestions.length} valid questions out of ${questions.length} total`);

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

    // Validate exactly 1 boss question at levels 5 and 10
    const level5Boss = validQuestions.filter(q => q.starLevel === 5 && q.isBossQuestion);
    const level10Boss = validQuestions.filter(q => q.starLevel === 10 && q.isBossQuestion);
    
    if (level5Boss.length !== 1) {
      console.error(`Level 5 has ${level5Boss.length} boss questions, need exactly 1`);
      // Fix by ensuring exactly 1: mark first as boss, unmark others
      const lvl5 = validQuestions.filter(q => q.starLevel === 5);
      lvl5.forEach((q, i) => q.isBossQuestion = i === 0);
    }
    if (level10Boss.length !== 1) {
      console.error(`Level 10 has ${level10Boss.length} boss questions, need exactly 1`);
      const lvl10 = validQuestions.filter(q => q.starLevel === 10);
      lvl10.forEach((q, i) => q.isBossQuestion = i === 0);
    }

    // Add character images to relevant questions
    const questionsWithImages = validQuestions.map(q => {
      const mentionedChar = [...mainCharacters, ...supportingCharacters].find(c => 
        q.questionText.toLowerCase().includes(c.character.name.toLowerCase())
      );
      if (mentionedChar) {
        return { ...q, imageUrl: mentionedChar.character.images.jpg.image_url };
      }
      if (q.starLevel <= 2 && Math.random() > 0.6) {
        return { ...q, imageUrl: anime.images.jpg.large_image_url };
      }
      return q;
    });

    console.log(`Successfully generated ${questionsWithImages.length} validated questions for "${title}"`);
    return questionsWithImages;
  } catch (error: any) {
    console.error("OpenAI API error:", error.message);
    throw new Error(`Failed to generate AI questions: ${error.message}`);
  }
}
