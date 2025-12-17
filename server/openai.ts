import OpenAI from "openai";
import type { JikanAnime, JikanCharacter, JikanStaff, JikanEpisode } from "./jikan";
import { searchAnimeInfo, searchMovieTVInfo } from "./perplexity";
import type { TMDBShowData } from "./tmdb";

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
  
  // Fetch enhanced context from Perplexity for more accurate info
  console.log(`Fetching enhanced anime info from Perplexity for "${title}"...`);
  const perplexityData = await searchAnimeInfo(title);
  const enhancedContext = perplexityData.content ? `
=== ENHANCED ANIME RESEARCH (from web search) ===
${perplexityData.content}
=== END ENHANCED RESEARCH ===
` : "";
  
  const mainCharacters = characters.filter(c => c.role === "Main").slice(0, 20);
  const supportingCharacters = characters.filter(c => c.role === "Supporting").slice(0, 30);
  
  // Build comprehensive staff list with all roles
  const staffByRole: Record<string, string[]> = {};
  staff.forEach(s => {
    s.positions.forEach(pos => {
      if (!staffByRole[pos]) staffByRole[pos] = [];
      staffByRole[pos].push(s.person.name);
    });
  });
  
  // Get voice actors for main characters
  const characterVoiceActors = mainCharacters.map(c => {
    const japaneseVA = c.voice_actors.find(va => va.language === "Japanese");
    const englishVA = c.voice_actors.find(va => va.language === "English");
    return {
      character: c.character.name,
      japaneseVA: japaneseVA?.person.name || null,
      englishVA: englishVA?.person.name || null,
    };
  }).filter(c => c.japaneseVA || c.englishVA);

  const year = anime.year || (anime.aired?.prop?.from?.year) || "Unknown";
  
  // Build rich character details section
  const characterDetails = mainCharacters.map(c => {
    const vas = c.voice_actors.filter(va => va.language === "Japanese" || va.language === "English");
    return `- ${c.character.name} (Main Character)${vas.length > 0 ? ` - Voiced by: ${vas.map(va => `${va.person.name} (${va.language})`).join(", ")}` : ""}`;
  }).join("\n");

  const supportingDetails = supportingCharacters.slice(0, 20).map(c => {
    return `- ${c.character.name} (Supporting)`;
  }).join("\n");

  const animeContext = `
=== ANIME: "${title}" ===

BASIC INFO:
- Title: "${title}"
- Japanese Title: "${anime.title_japanese || "N/A"}"
- Type: ${anime.type}
- Episodes: ${anime.episodes || "Unknown"}
- Year: ${year}
- Season: ${anime.season || "Unknown"}
- Status: ${anime.status}
- Studio: ${anime.studios.map(s => s.name).join(", ") || "Unknown"}
- Genres: ${anime.genres.map(g => g.name).join(", ")}
- Themes: ${anime.themes.map(t => t.name).join(", ") || "None"}

MAIN CHARACTERS (use these for character questions):
${characterDetails || "No character data"}

SUPPORTING CHARACTERS:
${supportingDetails || "No supporting characters"}

VOICE ACTOR PAIRINGS (Japanese):
${characterVoiceActors.filter(c => c.japaneseVA).map(c => `- ${c.japaneseVA} voices ${c.character}`).join("\n") || "No VA data"}

KEY STAFF:
${Object.entries(staffByRole).slice(0, 8).map(([role, names]) => `- ${role}: ${names.slice(0, 2).join(", ")}`).join("\n") || "No staff data"}

EPISODE TITLES:
${episodes.slice(0, 15).map((e, i) => `- Ep ${e.mal_id || i+1}: "${e.title}"`).join("\n") || "No episodes"}

SYNOPSIS:
${anime.synopsis || "No synopsis"}
=== END DATA ===`;

  const systemPrompt = `You are an expert anime quiz creator. Create engaging, fun trivia questions that TRUE FANS would enjoy answering.

QUESTION QUALITY GUIDELINES:
- Focus heavily on CHARACTERS - their names, roles, relationships, and who voices them
- Ask about memorable moments, character dynamics, and story elements
- Make questions that test real fan knowledge, not just metadata
- Questions should be interesting and make players think

QUESTION TYPES TO USE:
1. "Who is the main protagonist of ${title}?" (character identification)
2. "Which voice actor voices [Character Name]?" (VA questions)
3. "Which character is known as [nickname/title]?" (character traits)
4. "Who is [Character A]'s rival/friend/teammate?" (relationships)
5. "[Character] belongs to which group/team/organization?"
6. "What is the name of [description of character]?"
7. "Which supporting character [does X]?"
8. "In episode '[Title]', what happens?" (plot questions)

DIFFICULTY PROGRESSION:
- Levels 1-2: Main protagonist, basic setting, genre, studio
- Levels 3-4: Main characters by name, main relationships, themes
- Levels 5-6: Voice actors for main characters, supporting characters (BOSS at 5)
- Levels 7-8: Specific staff roles, episode titles, detailed character info
- Levels 9-10: Japanese VA names, minor characters, expert trivia (BOSS at 10)

RULES:
1. ALL correct answers must come from the provided data - no outside knowledge
2. Include "correctAnswerText" that exactly matches the correct option
3. Wrong answers should be plausible (real character names from other anime, real VA names, etc.)
4. Make at least 60% of questions about CHARACTERS
5. No emojis
6. CRITICAL: Every question must be UNIQUE - no duplicate or similar questions across ANY levels
7. Each level should ask about DIFFERENT topics/characters/facts - never repeat the same question in different wording`;

  const userPrompt = `Generate 50 engaging quiz questions for "${title}".

${animeContext}

${enhancedContext}

Create questions that fans would love! Focus on:
- Character names and who they are (30+ questions should involve characters)
- Voice actor trivia (who voices whom)
- Character relationships and dynamics
- Story elements from the synopsis
- Staff and production trivia

Return JSON:
{
  "questions": [
    {
      "questionText": "Who is the main protagonist of ${title}?",
      "options": ["${mainCharacters[0]?.character.name || "Character A"}", "Wrong Character 1", "Wrong Character 2", "Wrong Character 3"],
      "correctAnswerText": "${mainCharacters[0]?.character.name || "Character A"}",
      "correctAnswer": 0,
      "starLevel": 1,
      "isBossQuestion": false
    },
    ... 49 more questions
  ]
}

REQUIREMENTS:
- 5 questions per level (1-10)
- 1 boss question at level 5, 1 boss question at level 10
- At least 30 questions should be about characters or voice actors
- correctAnswerText must match options[correctAnswer] exactly`;

  try {
    console.log(`Generating questions for "${title}" using GPT-4o...`);
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.3,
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

    // Remove duplicate questions (same or very similar question text)
    const seenQuestions = new Set<string>();
    const deduplicatedQuestions = validQuestions.filter(q => {
      // Normalize question text for comparison
      const normalized = q.questionText.toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      
      // Check if we've seen a very similar question
      if (seenQuestions.has(normalized)) {
        console.log(`Removed duplicate question: "${q.questionText.substring(0, 50)}..."`);
        return false;
      }
      
      // Also check for questions with same correct answer about same topic
      const key = `${q.options[q.correctAnswer]?.toLowerCase()}_${normalized.split(' ').slice(0, 5).join('_')}`;
      if (seenQuestions.has(key)) {
        console.log(`Removed similar question about same answer: "${q.questionText.substring(0, 50)}..."`);
        return false;
      }
      
      seenQuestions.add(normalized);
      seenQuestions.add(key);
      return true;
    });

    console.log(`After deduplication: ${deduplicatedQuestions.length} unique questions`);

    // If we don't have enough questions, log warning but continue
    if (deduplicatedQuestions.length < 50) {
      console.warn(`Generated only ${deduplicatedQuestions.length} unique questions, need at least 50`);
      if (deduplicatedQuestions.length < 30) {
        throw new Error(`Generated only ${deduplicatedQuestions.length} questions, need at least 30. Please try again.`);
      }
    }

    // Ensure exactly 1 boss question at levels 5 and 10
    const lvl5 = deduplicatedQuestions.filter(q => q.starLevel === 5);
    if (lvl5.length > 0) {
      const lvl5Boss = lvl5.filter(q => q.isBossQuestion);
      if (lvl5Boss.length !== 1) {
        lvl5.forEach((q, i) => q.isBossQuestion = i === 0);
      }
    }
    
    const lvl10 = deduplicatedQuestions.filter(q => q.starLevel === 10);
    if (lvl10.length > 0) {
      const lvl10Boss = lvl10.filter(q => q.isBossQuestion);
      if (lvl10Boss.length !== 1) {
        lvl10.forEach((q, i) => q.isBossQuestion = i === 0);
      }
    }

    // Add character images to questions that mention characters
    const allCharacters = [...mainCharacters, ...supportingCharacters];
    const questionsWithImages = deduplicatedQuestions.map(q => {
      const mentionedChar = allCharacters.find(c => 
        q.questionText.toLowerCase().includes(c.character.name.toLowerCase()) ||
        q.options.some(opt => opt.toLowerCase().includes(c.character.name.toLowerCase()))
      );
      if (mentionedChar && mentionedChar.character.images?.jpg?.image_url) {
        return { ...q, imageUrl: mentionedChar.character.images.jpg.image_url };
      }
      // Add anime poster for basic questions
      if (q.starLevel <= 2 && anime.images?.jpg?.large_image_url) {
        return { ...q, imageUrl: anime.images.jpg.large_image_url };
      }
      return q;
    });

    console.log(`Successfully generated ${questionsWithImages.length} questions for "${title}"`);
    return questionsWithImages;
  } catch (error: any) {
    console.error("OpenAI API error:", error.message);
    throw new Error(`Failed to generate AI questions: ${error.message}`);
  }
}

export async function generateMovieTVQuizQuestions(
  tmdbData: TMDBShowData,
  showTitle: string
): Promise<AIGeneratedQuestion[]> {
  const { details, credits, keywords, type } = tmdbData;
  const mediaType = type === "movie" ? "movie" : "TV series";
  
  console.log(`Fetching enhanced ${mediaType} info from Perplexity for "${showTitle}"...`);
  const perplexityData = await searchMovieTVInfo(showTitle, type);
  const enhancedContext = perplexityData.content ? `
=== ENHANCED RESEARCH (from web search) ===
${perplexityData.content}
=== END ENHANCED RESEARCH ===
` : "";
  
  const mainCast = credits.cast.slice(0, 15);
  const directors = credits.crew.filter(c => c.job === "Director").slice(0, 3);
  const writers = credits.crew.filter(c => c.job === "Writer" || c.job === "Screenplay" || c.job === "Story").slice(0, 5);
  const producers = credits.crew.filter(c => c.job === "Producer" || c.job === "Executive Producer").slice(0, 5);
  
  const isMovie = type === "movie";
  const movieDetails = isMovie ? details as any : null;
  const tvDetails = !isMovie ? details as any : null;
  
  const basicInfo = isMovie ? `
- Title: "${showTitle}"
- Release Date: ${movieDetails.release_date || "Unknown"}
- Runtime: ${movieDetails.runtime || "Unknown"} minutes
- Budget: $${movieDetails.budget?.toLocaleString() || "Unknown"}
- Box Office: $${movieDetails.revenue?.toLocaleString() || "Unknown"}
- Rating: ${details.vote_average?.toFixed(1) || "N/A"}/10
- Tagline: "${movieDetails.tagline || "None"}"
` : `
- Title: "${showTitle}"
- First Aired: ${tvDetails.first_air_date || "Unknown"}
- Last Aired: ${tvDetails.last_air_date || "Unknown"}
- Seasons: ${tvDetails.number_of_seasons || "Unknown"}
- Episodes: ${tvDetails.number_of_episodes || "Unknown"}
- Rating: ${details.vote_average?.toFixed(1) || "N/A"}/10
- Networks: ${tvDetails.networks?.map((n: any) => n.name).join(", ") || "Unknown"}
- Created By: ${tvDetails.created_by?.map((c: any) => c.name).join(", ") || "Unknown"}
`;

  const showContext = `
=== ${mediaType.toUpperCase()}: "${showTitle}" ===

BASIC INFO:
${basicInfo}
- Genres: ${details.genres?.map((g: any) => g.name).join(", ") || "Unknown"}
- Keywords: ${keywords.slice(0, 10).join(", ") || "None"}

MAIN CAST (Actor - Character):
${mainCast.map(c => `- ${c.name} as ${c.character}`).join("\n") || "No cast data"}

KEY CREW:
${directors.length > 0 ? `Directors: ${directors.map(d => d.name).join(", ")}` : ""}
${writers.length > 0 ? `Writers: ${writers.map(w => w.name).join(", ")}` : ""}
${producers.length > 0 ? `Producers: ${producers.map(p => p.name).join(", ")}` : ""}

SYNOPSIS:
${details.overview || "No synopsis available"}
=== END DATA ===`;

  const systemPrompt = `You are an expert ${mediaType} quiz creator. Create engaging, fun trivia questions that TRUE FANS would enjoy answering.

QUESTION QUALITY GUIDELINES:
- Focus on CHARACTERS and the ACTORS who play them
- Ask about memorable scenes, quotes, plot points
- Include behind-the-scenes trivia when available
- Make questions that test real fan knowledge

QUESTION TYPES TO USE:
1. "Who plays [Character Name] in ${showTitle}?" (actor questions)
2. "Which character does [Actor Name] portray?" (reverse actor questions)
3. "Who directed ${showTitle}?" (director questions)
4. "What is [Character]'s relationship to [other character]?" (relationships)
5. "In which year was ${showTitle} released?" (release info)
6. "What genre is ${showTitle}?" (genre questions)
7. "Which studio/network produced ${showTitle}?" (production)
8. "What is the famous quote from ${showTitle}?" (iconic quotes)
${isMovie ? '9. "How much did the movie gross at the box office?" (box office)' : '9. "How many seasons does the show have?" (season info)'}

DIFFICULTY PROGRESSION:
- Levels 1-2: Main genre, basic plot, lead actor/character
- Levels 3-4: Supporting cast, director, release year
- Levels 5-6: Character relationships, memorable scenes (BOSS at 5)
- Levels 7-8: Writers, producers, specific plot details
- Levels 9-10: Deep trivia, lesser-known facts, awards (BOSS at 10)

RULES:
1. ALL correct answers must come from the provided data or enhanced research
2. Include "correctAnswerText" that exactly matches the correct option
3. Wrong answers should be plausible (real actor names, real character names, etc.)
4. Make at least 50% of questions about CAST AND CHARACTERS
5. No emojis
6. CRITICAL: Every question must be UNIQUE - no duplicates across ANY levels`;

  const userPrompt = `Generate 50 engaging quiz questions for the ${mediaType} "${showTitle}".

${showContext}

${enhancedContext}

Create questions that fans would love! Focus on:
- Actor/character pairings (who plays whom)
- Plot and story questions
- Director, writer, producer trivia
- ${isMovie ? "Box office and critical reception" : "Season and episode info"}
- Memorable quotes and scenes

Return JSON:
{
  "questions": [
    {
      "questionText": "Who plays the lead role in ${showTitle}?",
      "options": ["${mainCast[0]?.name || "Actor A"}", "Wrong Actor 1", "Wrong Actor 2", "Wrong Actor 3"],
      "correctAnswerText": "${mainCast[0]?.name || "Actor A"}",
      "correctAnswer": 0,
      "starLevel": 1,
      "isBossQuestion": false
    },
    ... 49 more questions
  ]
}

REQUIREMENTS:
- 5 questions per level (1-10)
- 1 boss question at level 5, 1 boss question at level 10
- At least 25 questions should be about actors/characters
- correctAnswerText must match options[correctAnswer] exactly`;

  try {
    console.log(`Generating questions for "${showTitle}" using GPT-4o...`);
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.3,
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

    const validQuestions: AIGeneratedQuestion[] = [];
    
    for (const q of rawQuestions) {
      if (!q.questionText || !Array.isArray(q.options) || q.options.length !== 4) {
        continue;
      }
      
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

    const seenQuestions = new Set<string>();
    const deduplicatedQuestions = validQuestions.filter(q => {
      const normalized = q.questionText.toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      
      if (seenQuestions.has(normalized)) {
        return false;
      }
      
      const key = `${q.options[q.correctAnswer]?.toLowerCase()}_${normalized.split(' ').slice(0, 5).join('_')}`;
      if (seenQuestions.has(key)) {
        return false;
      }
      
      seenQuestions.add(normalized);
      seenQuestions.add(key);
      return true;
    });

    console.log(`After deduplication: ${deduplicatedQuestions.length} unique questions`);

    if (deduplicatedQuestions.length < 30) {
      throw new Error(`Generated only ${deduplicatedQuestions.length} questions, need at least 30. Please try again.`);
    }

    const lvl5 = deduplicatedQuestions.filter(q => q.starLevel === 5);
    if (lvl5.length > 0) {
      const lvl5Boss = lvl5.filter(q => q.isBossQuestion);
      if (lvl5Boss.length !== 1) {
        lvl5.forEach((q, i) => q.isBossQuestion = i === 0);
      }
    }
    
    const lvl10 = deduplicatedQuestions.filter(q => q.starLevel === 10);
    if (lvl10.length > 0) {
      const lvl10Boss = lvl10.filter(q => q.isBossQuestion);
      if (lvl10Boss.length !== 1) {
        lvl10.forEach((q, i) => q.isBossQuestion = i === 0);
      }
    }

    console.log(`Successfully generated ${deduplicatedQuestions.length} questions for "${showTitle}"`);
    return deduplicatedQuestions;
  } catch (error: any) {
    console.error("OpenAI API error:", error.message);
    throw new Error(`Failed to generate AI questions: ${error.message}`);
  }
}

interface MindReadingHistory {
  question: string;
  answer: string;
}

export async function askMindReadingQuestion(
  category: string,
  history: MindReadingHistory[],
  questionCount: number
): Promise<{ question: string; shouldGuess: boolean; guess?: string }> {
  const categoryDescriptions = {
    character: "a character from anime, movies, or TV shows",
    animal: "an animal (real or fictional)",
    object: "an object or thing",
  };

  const categoryDesc = categoryDescriptions[category as keyof typeof categoryDescriptions] || category;

  const historyText = history.length > 0
    ? `Previous questions and answers:\n${history.map((h, i) => `Q${i + 1}: ${h.question}\nA${i + 1}: ${h.answer}`).join("\n\n")}`
    : "No previous questions yet.";

  const prompt = `You are playing a mind-reading guessing game. The user is thinking of ${categoryDesc}.

${historyText}

Question count so far: ${questionCount}

Your task:
1. If you have enough information to make a confident guess (based on the answers so far), respond with a guess.
2. Otherwise, ask a strategic yes/no question to narrow down the possibilities.

Rules for questions:
- Ask simple, clear yes/no questions
- Each question should significantly narrow down possibilities
- Don't repeat questions that were already asked
- Questions should be fun and engaging
- Progress from general to specific questions
- NEVER include specific examples in your questions (e.g., don't say "like a dog or cat", "such as an elephant", "for example a lion")
- Questions must be abstract and not give hints about possible answers
- For characters: start with media type, then franchise, then specific traits
- For animals: ask about categories (mammal, reptile, etc.), size, habitat, diet - but never name specific animals
- For objects: start with usage, location, then physical properties - but never name specific objects

Respond in JSON format:
{
  "shouldGuess": boolean (true if confident enough to guess, false to ask another question),
  "question": "your next yes/no question" (only if shouldGuess is false),
  "guess": "your guess" (only if shouldGuess is true)
}

Be strategic and try to guess in 10-15 questions. After 12+ questions, be more willing to make a guess.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 200,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0].message.content || "{}";
    const result = JSON.parse(content);

    return {
      question: result.question || "Is it well-known?",
      shouldGuess: result.shouldGuess || false,
      guess: result.guess,
    };
  } catch (error: any) {
    console.error("Mind reading question error:", error.message);
    const fallbackQuestions = [
      "Is it from a popular franchise?",
      "Is it something you would find in nature?",
      "Can you hold it in your hand?",
      "Is it commonly seen in everyday life?",
    ];
    return {
      question: fallbackQuestions[questionCount % fallbackQuestions.length],
      shouldGuess: false,
    };
  }
}

export interface AIGeneratedQuote {
  quoteText: string;
  characterName: string;
  wrongOptions: string[];
  context: string;
  difficulty: number;
}

export async function generateShowQuotes(
  showTitle: string,
  category: string,
  characterNames: string[]
): Promise<AIGeneratedQuote[]> {
  const isAnime = category === "anime";
  const mediaType = isAnime ? "anime" : (category === "movie" ? "movie" : "TV series");
  
  const characterContext = characterNames.length > 0 
    ? `Known characters from this show: ${characterNames.slice(0, 20).join(", ")}`
    : "Use well-known characters from this show.";

  const systemPrompt = `You are an expert on ${mediaType} quotes. Generate famous, memorable, and iconic quotes from characters in "${showTitle}".

QUOTE QUALITY GUIDELINES:
- Select quotes that are memorable and recognizable to fans
- Include a mix of famous catchphrases and meaningful dialogue
- Each quote should be distinctive and associated with a specific character
- Include quotes of varying fame/obscurity for different difficulty levels

DIFFICULTY LEVELS:
- 1-2: Extremely famous catchphrases and iconic lines that even casual fans know
- 3-4: Well-known quotes that regular fans would recognize
- 5-6: Moderately known quotes requiring good show knowledge
- 7-8: Lesser-known but memorable quotes for dedicated fans
- 9-10: Obscure or subtle quotes that only hardcore fans would recognize

RULES:
1. All quotes MUST be actual dialogue from "${showTitle}"
2. Each quote must be attributed to a specific character by name
3. Provide brief context (scene/situation) for each quote
4. No made-up quotes - only use real dialogue from the show
5. No emojis
6. Generate diverse quotes from different parts of the story`;

  const userPrompt = `Generate 30 memorable quotes from "${showTitle}" (${mediaType}).

${characterContext}

Return JSON:
{
  "quotes": [
    {
      "quoteText": "The exact quote text",
      "characterName": "Character Name (the correct answer)",
      "wrongOptions": ["Wrong Character 1", "Wrong Character 2", "Wrong Character 3"],
      "context": "Brief description of when/why this was said",
      "difficulty": 1
    },
    ... more quotes
  ]
}

REQUIREMENTS:
- 3 quotes per difficulty level (1-10), totaling 30 quotes
- Include the most iconic quotes at lower difficulty levels
- Character names must be accurate and recognizable
- wrongOptions must be 3 OTHER character names from the same show (not the correct answer)
- All 4 characters (correct + 3 wrong) should be from "${showTitle}"`;

  try {
    console.log(`Generating quotes for "${showTitle}" using GPT-4o...`);
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.5,
      max_tokens: 8000,
      response_format: { type: "json_object" }
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      console.error("No content in OpenAI response");
      return [];
    }

    const parsed = JSON.parse(content);
    const rawQuotes = parsed.quotes || [];
    
    console.log(`Generated ${rawQuotes.length} quotes for "${showTitle}"`);

    const validQuotes: AIGeneratedQuote[] = [];
    for (const q of rawQuotes) {
      if (q.quoteText && q.characterName && typeof q.difficulty === "number" && 
          Array.isArray(q.wrongOptions) && q.wrongOptions.length >= 3) {
        validQuotes.push({
          quoteText: q.quoteText,
          characterName: q.characterName,
          wrongOptions: q.wrongOptions.slice(0, 3),
          context: q.context || "",
          difficulty: Math.max(1, Math.min(10, q.difficulty)),
        });
      }
    }

    return validQuotes;
  } catch (error: any) {
    console.error(`Error generating quotes for "${showTitle}":`, error.message);
    return [];
  }
}

export async function makeMindReadingGuess(
  category: string,
  history: MindReadingHistory[]
): Promise<{ guess: string }> {
  const categoryDescriptions = {
    character: "a character from anime, movies, or TV shows",
    animal: "an animal (real or fictional)",
    object: "an object or thing",
  };

  const categoryDesc = categoryDescriptions[category as keyof typeof categoryDescriptions] || category;

  const historyText = history
    .map((h, i) => `Q${i + 1}: ${h.question}\nA${i + 1}: ${h.answer}`)
    .join("\n\n");

  const prompt = `You are playing a mind-reading guessing game. The user is thinking of ${categoryDesc}.

Here are all the questions asked and answers given:
${historyText}

Based on all these clues, make your best guess at what the user is thinking of.

Important:
- Consider ALL the answers carefully
- Make a specific guess (not a category)
- For characters: give the character's name
- For animals: give the specific animal name
- For objects: give the specific object name

Respond in JSON format:
{
  "guess": "your specific guess",
  "reasoning": "brief explanation of why you think this"
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      max_tokens: 150,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0].message.content || "{}";
    const result = JSON.parse(content);

    return {
      guess: result.guess || "I couldn't figure it out!",
    };
  } catch (error: any) {
    console.error("Mind reading guess error:", error.message);
    return {
      guess: "Something mysterious!",
    };
  }
}
