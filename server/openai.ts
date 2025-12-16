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

// Build known facts for validation
function buildKnownFacts(animeData: AnimeData): Set<string> {
  const { anime, characters, staff, episodes } = animeData;
  const facts = new Set<string>();
  
  // Basic facts
  const title = anime.title_english || anime.title;
  facts.add(title.toLowerCase());
  if (anime.title_japanese) facts.add(anime.title_japanese.toLowerCase());
  facts.add(anime.type.toLowerCase());
  if (anime.year) facts.add(anime.year.toString());
  if (anime.episodes) facts.add(anime.episodes.toString());
  if (anime.season) facts.add(anime.season.toLowerCase());
  if (anime.score) facts.add(anime.score.toFixed(2));
  facts.add(anime.status.toLowerCase());
  
  // Studios
  anime.studios.forEach(s => facts.add(s.name.toLowerCase()));
  
  // Genres, themes, demographics
  anime.genres.forEach(g => facts.add(g.name.toLowerCase()));
  anime.themes.forEach(t => facts.add(t.name.toLowerCase()));
  anime.demographics.forEach(d => facts.add(d.name.toLowerCase()));
  
  // Characters
  characters.forEach(c => facts.add(c.character.name.toLowerCase()));
  
  // Staff
  staff.forEach(s => facts.add(s.person.name.toLowerCase()));
  
  // Voice actors
  characters.forEach(c => {
    c.voice_actors.forEach(va => facts.add(va.person.name.toLowerCase()));
  });
  
  // Episodes
  episodes.forEach(e => {
    if (e.title) facts.add(e.title.toLowerCase());
  });
  
  return facts;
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

  // Build the comprehensive data context with exact values emphasized
  const year = anime.year || (anime.aired?.prop?.from?.year) || "Unknown";
  
  const animeContext = `
=== ANIME DATA (USE ONLY THESE EXACT VALUES) ===

BASIC INFO:
- English Title: "${title}"
- Japanese Title: "${anime.title_japanese || "Not provided"}"
- Type: "${anime.type}"
- Total Episodes: ${anime.episodes !== null ? anime.episodes : "Unknown"}
- Status: "${anime.status}"
- YEAR AIRED: ${year} (USE THIS EXACT YEAR)
- Season: "${anime.season ? anime.season.charAt(0).toUpperCase() + anime.season.slice(1) : "Unknown"}"
- MAL Score: ${anime.score !== null ? anime.score.toFixed(2) : "Not rated"}
- MAL Rank: ${anime.rank !== null ? `#${anime.rank}` : "Not ranked"}
- MAL Popularity: ${anime.popularity !== null ? `#${anime.popularity}` : "Unknown"}

PRODUCTION:
- Studios: ${anime.studios.map(s => `"${s.name}"`).join(", ") || "Unknown"}
- Genres: ${anime.genres.map(g => `"${g.name}"`).join(", ") || "None listed"}
- Themes: ${anime.themes.map(t => `"${t.name}"`).join(", ") || "None listed"}
- Demographics: ${anime.demographics.map(d => `"${d.name}"`).join(", ") || "None listed"}

STAFF:
${Object.entries(staffByRole).slice(0, 10).map(([role, names]) => `- ${role}: ${names.slice(0, 3).map(n => `"${n}"`).join(", ")}`).join("\n") || "No staff data"}

MAIN CHARACTERS:
${mainCharacters.map(c => `- "${c.character.name}" (Main)`).join("\n") || "No main characters listed"}

SUPPORTING CHARACTERS:
${supportingCharacters.slice(0, 10).map(c => `- "${c.character.name}" (Supporting)`).join("\n") || "No supporting characters listed"}

JAPANESE VOICE ACTORS:
${japaneseVAs.slice(0, 10).map(v => `- "${v.va}" voices "${v.character}"`).join("\n") || "No voice actor data"}

EPISODES (First 10):
${episodes.slice(0, 10).map((e, i) => `- Episode ${e.mal_id || i+1}: "${e.title}"`).join("\n") || "No episode data"}

SYNOPSIS:
${anime.synopsis || "No synopsis available"}
=== END OF DATA ===`;

  const systemPrompt = `You are a precise quiz question generator for an anime trivia game.

ABSOLUTE RULES - VIOLATION = REJECTION:
1. ONLY use the EXACT values in quotes from the provided data
2. For year questions, the correct answer MUST be the exact year shown (e.g., if "YEAR AIRED: 2002", the answer is "2002")
3. The correctAnswerText MUST exactly match one of the 4 options
4. The correctAnswer index MUST point to the option that matches correctAnswerText
5. DO NOT use any outside knowledge - only the data provided
6. DO NOT use emojis

QUESTION FORMAT REQUIREMENTS:
- Questions must be clear and test ONE specific fact
- All 4 options must be distinct and plausible
- Wrong answers must NOT match any fact in the provided data

STAR LEVELS:
- Level 1-2: Type, year, genre, studio, episode count
- Level 3-4: Main characters, themes, demographics, season
- Level 5-6: Voice actors, directors, supporting characters
- Level 7-8: MAL score/rank, staff roles, episode titles
- Level 9-10: Japanese title, specific details

BOSS QUESTIONS: Exactly 1 at level 5, exactly 1 at level 10`;

  const userPrompt = `Generate exactly 50 quiz questions about "${title}".

${animeContext}

MANDATORY OUTPUT: You MUST generate ALL 50 questions in one response.
- 5 questions for level 1 (basic: type, year, genre)
- 5 questions for level 2 (basic: studio, episodes, status)
- 5 questions for level 3 (main characters, themes)
- 5 questions for level 4 (main characters, demographics)
- 5 questions for level 5 (voice actors, 1 must be boss question)
- 5 questions for level 6 (supporting characters, directors)
- 5 questions for level 7 (MAL score, staff roles)
- 5 questions for level 8 (episode titles, specific staff)
- 5 questions for level 9 (Japanese title, detailed info)
- 5 questions for level 10 (expert trivia, 1 must be boss question)

CRITICAL: Include "correctAnswerText" for validation.

Return JSON with exactly 50 questions:
{
  "questions": [
    {
      "questionText": "In what year did ${title} first air?",
      "options": ["${year}", "2004", "2006", "2010"],
      "correctAnswerText": "${year}",
      "correctAnswer": 0,
      "starLevel": 1,
      "isBossQuestion": false
    },
    ... 49 more questions
  ]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.1,
      max_tokens: 16000,
      response_format: { type: "json_object" }
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      console.error("No content in OpenAI response");
      return [];
    }

    const parsed = JSON.parse(content);
    const rawQuestions = parsed.questions || [];
    
    console.log(`Processing ${rawQuestions.length} raw questions...`);

    // Validate and fix questions
    const validQuestions: AIGeneratedQuestion[] = [];
    
    for (const q of rawQuestions) {
      if (!q.questionText || !Array.isArray(q.options) || q.options.length !== 4) {
        continue;
      }
      
      // Validate correctAnswerText matches the index
      let correctIndex = q.correctAnswer;
      if (q.correctAnswerText) {
        const textIndex = q.options.findIndex((opt: string) => 
          opt.toLowerCase().trim() === q.correctAnswerText.toLowerCase().trim()
        );
        if (textIndex !== -1 && textIndex !== correctIndex) {
          console.log(`Fixed index mismatch: "${q.correctAnswerText}" was at index ${correctIndex}, actually at ${textIndex}`);
          correctIndex = textIndex;
        }
      }
      
      if (correctIndex < 0 || correctIndex > 3) continue;
      if (q.starLevel < 1 || q.starLevel > 10) continue;
      
      validQuestions.push({
        questionText: q.questionText,
        options: q.options,
        correctAnswer: correctIndex,
        starLevel: q.starLevel,
        isBossQuestion: q.isBossQuestion || false,
        imageUrl: null
      });
    }

    console.log(`Validated ${validQuestions.length} questions`);

    // If we don't have enough questions, throw to allow retry at a higher level
    if (validQuestions.length < 50) {
      console.warn(`Generated only ${validQuestions.length} questions, need at least 50`);
      // Continue with what we have if we got at least 30
      if (validQuestions.length < 30) {
        throw new Error(`Generated only ${validQuestions.length} questions, need at least 30. Please try again.`);
      }
    }

    // Fill missing levels if needed - redistribute questions
    const questionsByLevel = new Map<number, AIGeneratedQuestion[]>();
    for (let level = 1; level <= 10; level++) {
      questionsByLevel.set(level, validQuestions.filter(q => q.starLevel === level));
    }

    // If any level has less than 5, use what we have
    for (let level = 1; level <= 10; level++) {
      const levelQuestions = questionsByLevel.get(level) || [];
      if (levelQuestions.length < 3) {
        console.warn(`Level ${level} has only ${levelQuestions.length} questions`);
      }
    }

    // Ensure exactly 1 boss question at levels 5 and 10
    const lvl5 = validQuestions.filter(q => q.starLevel === 5);
    if (lvl5.length > 0) {
      const lvl5Boss = lvl5.filter(q => q.isBossQuestion);
      if (lvl5Boss.length !== 1) {
        lvl5.forEach((q, i) => q.isBossQuestion = i === 0);
      }
    }
    
    const lvl10 = validQuestions.filter(q => q.starLevel === 10);
    if (lvl10.length > 0) {
      const lvl10Boss = lvl10.filter(q => q.isBossQuestion);
      if (lvl10Boss.length !== 1) {
        lvl10.forEach((q, i) => q.isBossQuestion = i === 0);
      }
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
