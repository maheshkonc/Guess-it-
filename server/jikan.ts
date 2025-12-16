// Jikan API Service - Unofficial MyAnimeList API
// Rate limits: 60 requests per minute, 3 per second
// Docs: https://docs.api.jikan.moe/

const JIKAN_BASE_URL = "https://api.jikan.moe/v4";

// Token bucket rate limiter with rolling window for minute limit
class RateLimiter {
  private lastRequestTime = 0;
  private requestsInLastMinute: number[] = [];
  private readonly MIN_INTERVAL = 1100; // ~1.1s between requests (safe under 3/sec)
  private readonly MAX_PER_MINUTE = 50; // Stay safely under 60/min
  private readonly MINUTE_MS = 60000;
  private queue: Array<{ resolve: () => void }> = [];
  private processing = false;

  async acquire(): Promise<void> {
    return new Promise((resolve) => {
      this.queue.push({ resolve });
      this.processQueue();
    });
  }

  private async processQueue(): Promise<void> {
    if (this.processing || this.queue.length === 0) return;
    this.processing = true;

    while (this.queue.length > 0) {
      // Clean old timestamps from the rolling window
      const now = Date.now();
      this.requestsInLastMinute = this.requestsInLastMinute.filter(
        t => now - t < this.MINUTE_MS
      );

      // Check minute limit
      if (this.requestsInLastMinute.length >= this.MAX_PER_MINUTE) {
        const oldestRequest = this.requestsInLastMinute[0];
        const waitTime = this.MINUTE_MS - (now - oldestRequest) + 100;
        await this.sleep(waitTime);
        continue;
      }

      // Check per-second limit
      const timeSinceLast = now - this.lastRequestTime;
      if (timeSinceLast < this.MIN_INTERVAL) {
        await this.sleep(this.MIN_INTERVAL - timeSinceLast + Math.random() * 100);
        continue;
      }

      // Ready to proceed
      this.lastRequestTime = Date.now();
      this.requestsInLastMinute.push(this.lastRequestTime);
      const next = this.queue.shift();
      if (next) next.resolve();
    }

    this.processing = false;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

const rateLimiter = new RateLimiter();

async function rateLimitedFetch(url: string, retries = 2): Promise<any> {
  await rateLimiter.acquire();
  
  try {
    const response = await fetch(url);
    
    if (response.status === 429) {
      // Rate limited - wait and retry
      if (retries > 0) {
        const retryAfter = parseInt(response.headers.get("Retry-After") || "5", 10);
        await new Promise(resolve => setTimeout(resolve, (retryAfter + 2) * 1000));
        return rateLimitedFetch(url, retries - 1);
      }
      throw new Error("Rate limited by Jikan API. Please try again later.");
    }
    
    if (!response.ok) {
      throw new Error(`Jikan API error: ${response.status} ${response.statusText}`);
    }
    
    return response.json();
  } catch (error: any) {
    if (error.message.includes("Rate limited") || retries === 0) {
      throw error;
    }
    // Network error - retry once
    await new Promise(resolve => setTimeout(resolve, 2000));
    return rateLimitedFetch(url, retries - 1);
  }
}

export interface JikanAnime {
  mal_id: number;
  url: string;
  title: string;
  title_english: string | null;
  title_japanese: string | null;
  type: string;
  episodes: number | null;
  status: string;
  aired: {
    from: string | null;
    to: string | null;
    prop: {
      from: { year: number | null };
      to: { year: number | null };
    };
  };
  score: number | null;
  scored_by: number | null;
  rank: number | null;
  popularity: number | null;
  synopsis: string | null;
  background: string | null;
  season: string | null;
  year: number | null;
  studios: Array<{ mal_id: number; name: string }>;
  genres: Array<{ mal_id: number; name: string }>;
  themes: Array<{ mal_id: number; name: string }>;
  demographics: Array<{ mal_id: number; name: string }>;
  images: {
    jpg: { image_url: string; large_image_url: string };
    webp: { image_url: string; large_image_url: string };
  };
}

export interface JikanCharacter {
  character: {
    mal_id: number;
    url: string;
    name: string;
    images: { jpg: { image_url: string }; webp: { image_url: string } };
  };
  role: string;
  favorites: number;
  voice_actors: Array<{
    person: { mal_id: number; name: string };
    language: string;
  }>;
}

export interface JikanEpisode {
  mal_id: number;
  url: string;
  title: string;
  title_japanese: string | null;
  title_romanji: string | null;
  aired: string | null;
  score: number | null;
  filler: boolean;
  recap: boolean;
}

export interface JikanStaff {
  person: {
    mal_id: number;
    url: string;
    name: string;
    images: { jpg: { image_url: string } };
  };
  positions: string[];
}

// Search for anime by title
export async function searchAnime(query: string, limit: number = 5): Promise<JikanAnime[]> {
  const url = `${JIKAN_BASE_URL}/anime?q=${encodeURIComponent(query)}&limit=${limit}`;
  const data = await rateLimitedFetch(url);
  return data.data || [];
}

// Get anime details by MAL ID
export async function getAnimeById(malId: number): Promise<JikanAnime | null> {
  try {
    const url = `${JIKAN_BASE_URL}/anime/${malId}/full`;
    const data = await rateLimitedFetch(url);
    return data.data || null;
  } catch (error) {
    console.error(`Error fetching anime ${malId}:`, error);
    return null;
  }
}

// Get anime characters
export async function getAnimeCharacters(malId: number): Promise<JikanCharacter[]> {
  try {
    const url = `${JIKAN_BASE_URL}/anime/${malId}/characters`;
    const data = await rateLimitedFetch(url);
    return data.data || [];
  } catch (error) {
    console.error(`Error fetching characters for anime ${malId}:`, error);
    return [];
  }
}

// Get anime episodes
export async function getAnimeEpisodes(malId: number, page: number = 1): Promise<JikanEpisode[]> {
  try {
    const url = `${JIKAN_BASE_URL}/anime/${malId}/episodes?page=${page}`;
    const data = await rateLimitedFetch(url);
    return data.data || [];
  } catch (error) {
    console.error(`Error fetching episodes for anime ${malId}:`, error);
    return [];
  }
}

// Get anime staff
export async function getAnimeStaff(malId: number): Promise<JikanStaff[]> {
  try {
    const url = `${JIKAN_BASE_URL}/anime/${malId}/staff`;
    const data = await rateLimitedFetch(url);
    return data.data || [];
  } catch (error) {
    console.error(`Error fetching staff for anime ${malId}:`, error);
    return [];
  }
}

// Generate quiz questions from anime data
export interface GeneratedQuestion {
  questionText: string;
  options: string[];
  correctAnswer: number;
  starLevel: number;
  isBossQuestion: boolean;
  imageUrl: string | null;
}

function shuffleWithCorrect<T>(correct: T, wrongs: T[]): { options: T[]; correctIndex: number } {
  // Take up to 3 wrong answers
  const wrongAnswers = wrongs.slice(0, 3);
  
  // If we don't have enough wrong answers, we can't create a valid question
  if (wrongAnswers.length < 3) {
    return { options: [], correctIndex: -1 };
  }
  
  // Combine and shuffle
  const options = [correct, ...wrongAnswers];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  
  return {
    options,
    correctIndex: options.indexOf(correct)
  };
}

export async function generateAnimeQuestions(malId: number): Promise<GeneratedQuestion[]> {
  const questions: GeneratedQuestion[] = [];
  
  // Fetch data sequentially to respect rate limits
  // Each call goes through the rate limiter queue
  const anime = await getAnimeById(malId);
  if (!anime) {
    console.error(`Could not fetch anime data for MAL ID ${malId}`);
    return [];
  }
  
  const characters = await getAnimeCharacters(malId);
  const staff = await getAnimeStaff(malId);
  const episodes = await getAnimeEpisodes(malId);
  
  const title = anime.title_english || anime.title;
  const mainCharacters = characters.filter(c => c.role === "Main").slice(0, 10);
  const supportingCharacters = characters.filter(c => c.role === "Supporting").slice(0, 20);
  const allCharacterNames = characters.map(c => c.character.name);
  
  // Level 1 - Basic info (easy)
  // Q1: What type of anime is this?
  const animeTypes = ["TV", "Movie", "OVA", "ONA", "Special", "Music"];
  const wrongTypes = animeTypes.filter(t => t !== anime.type);
  if (wrongTypes.length >= 3) {
    const typeQ = shuffleWithCorrect(anime.type, wrongTypes);
    if (typeQ.options.length === 4) {
      questions.push({
        questionText: `What type of anime is "${title}"?`,
        options: typeQ.options,
        correctAnswer: typeQ.correctIndex,
        starLevel: 1,
        isBossQuestion: false,
        imageUrl: anime.images.jpg.large_image_url
      });
    }
  }
  
  // Q2: What year did it first air?
  const year = anime.year || anime.aired?.prop?.from?.year;
  if (year) {
    const possibleYears = [year, year - 1, year + 1, year - 2].sort(() => Math.random() - 0.5);
    const yearQ = shuffleWithCorrect(year.toString(), possibleYears.filter(y => y !== year).map(y => y.toString()));
    if (yearQ.options.length === 4) {
      questions.push({
        questionText: `In what year did "${title}" first air?`,
        options: yearQ.options,
        correctAnswer: yearQ.correctIndex,
        starLevel: 1,
        isBossQuestion: false,
        imageUrl: null
      });
    }
  }
  
  // Q3: Main genre
  if (anime.genres.length > 0) {
    const mainGenre = anime.genres[0].name;
    const allGenres = ["Action", "Adventure", "Comedy", "Drama", "Fantasy", "Horror", "Mystery", "Romance", "Sci-Fi", "Slice of Life", "Sports", "Supernatural", "Thriller"];
    const wrongGenres = allGenres.filter(g => !anime.genres.some(ag => ag.name === g));
    const genreQ = shuffleWithCorrect(mainGenre, wrongGenres);
    if (genreQ.options.length === 4) {
      questions.push({
        questionText: `What is one of the main genres of "${title}"?`,
        options: genreQ.options,
        correctAnswer: genreQ.correctIndex,
        starLevel: 1,
        isBossQuestion: false,
        imageUrl: null
      });
    }
  }
  
  // Q4: Number of episodes
  if (anime.episodes && anime.episodes > 0) {
    const eps = anime.episodes;
    let ranges: string[];
    if (eps <= 12) {
      ranges = ["1-12", "13-24", "25-50", "50+"];
    } else if (eps <= 24) {
      ranges = ["1-12", "13-24", "25-50", "50+"];
    } else if (eps <= 50) {
      ranges = ["1-24", "25-50", "51-100", "100+"];
    } else if (eps <= 100) {
      ranges = ["1-50", "51-100", "101-200", "200+"];
    } else {
      ranges = ["1-100", "101-200", "201-500", "500+"];
    }
    
    let correctRange = ranges[0];
    if (eps <= 12) correctRange = "1-12";
    else if (eps <= 24) correctRange = "13-24";
    else if (eps <= 50) correctRange = eps <= 24 ? "25-50" : "25-50";
    else if (eps <= 100) correctRange = "51-100";
    else if (eps <= 200) correctRange = "101-200";
    else if (eps <= 500) correctRange = "201-500";
    else correctRange = "500+";
    
    // Determine the correct range based on episode count
    if (eps <= 12) correctRange = "1-12";
    else if (eps <= 24) correctRange = "13-24";
    else if (eps <= 50) correctRange = "25-50";
    else if (eps <= 100) correctRange = "51-100";
    else if (eps <= 200) correctRange = "101-200";
    else correctRange = "200+";
    
    const episodeRanges = ["1-12", "13-24", "25-50", "51-100", "101-200", "200+"];
    const wrongRanges = episodeRanges.filter(r => r !== correctRange);
    const epsQ = shuffleWithCorrect(correctRange, wrongRanges);
    if (epsQ.options.length === 4) {
      questions.push({
        questionText: `Approximately how many episodes does "${title}" have?`,
        options: epsQ.options,
        correctAnswer: epsQ.correctIndex,
        starLevel: 1,
        isBossQuestion: false,
        imageUrl: null
      });
    }
  }
  
  // Q5: Studio
  if (anime.studios.length > 0) {
    const studio = anime.studios[0].name;
    const allStudios = ["Bones", "Madhouse", "A-1 Pictures", "Studio Ghibli", "Kyoto Animation", "Ufotable", "MAPPA", "Wit Studio", "Production I.G", "Toei Animation", "Sunrise", "Pierrot", "J.C.Staff", "Shaft", "P.A.Works", "Trigger", "CloverWorks", "Studio Deen", "TMS Entertainment", "Gainax"];
    const wrongStudios = allStudios.filter(s => !anime.studios.some(as => as.name === s));
    const studioQ = shuffleWithCorrect(studio, wrongStudios);
    if (studioQ.options.length === 4) {
      questions.push({
        questionText: `Which studio produced "${title}"?`,
        options: studioQ.options,
        correctAnswer: studioQ.correctIndex,
        starLevel: 1,
        isBossQuestion: false,
        imageUrl: null
      });
    }
  }
  
  // Level 2 - Characters (medium-easy)
  if (mainCharacters.length > 0) {
    // Q1: Main protagonist
    const protagonist = mainCharacters[0];
    const wrongChars = supportingCharacters.slice(0, 10).map(c => c.character.name);
    const protQ = shuffleWithCorrect(protagonist.character.name, wrongChars);
    if (protQ.options.length === 4) {
      questions.push({
        questionText: `Who is the main protagonist of "${title}"?`,
        options: protQ.options,
        correctAnswer: protQ.correctIndex,
        starLevel: 2,
        isBossQuestion: false,
        imageUrl: protagonist.character.images.jpg.image_url
      });
    }
    
    // Q2-Q4: Which character is from this anime?
    for (let i = 1; i < Math.min(4, mainCharacters.length); i++) {
      const char = mainCharacters[i];
      // Generate fake character names by combining parts of real names
      const fakeNames = [
        "Takeshi Yamamoto", "Sakura Haruno", "Ichigo Kurosaki", "Gon Freecss", 
        "Light Yagami", "Monkey D. Luffy", "Tanjiro Kamado", "Goku Son",
        "Vegeta Prince", "Edward Elric", "Naruto Uzumaki", "Levi Ackerman"
      ].filter(n => !allCharacterNames.some(c => c.includes(n.split(" ")[0])));
      
      const charQ = shuffleWithCorrect(char.character.name, fakeNames);
      if (charQ.options.length === 4) {
        questions.push({
          questionText: `Which of these characters appears in "${title}"?`,
          options: charQ.options,
          correctAnswer: charQ.correctIndex,
          starLevel: 2,
          isBossQuestion: false,
          imageUrl: null
        });
      }
    }
    
    // Q5: Character role question
    if (supportingCharacters.length > 0) {
      const suppChar = supportingCharacters[0];
      const roleQ = shuffleWithCorrect("Supporting", ["Main", "Antagonist", "Background"]);
      if (roleQ.options.length === 4) {
        questions.push({
          questionText: `What role does ${suppChar.character.name} play in "${title}"?`,
          options: roleQ.options,
          correctAnswer: roleQ.correctIndex,
          starLevel: 2,
          isBossQuestion: false,
          imageUrl: suppChar.character.images.jpg.image_url
        });
      }
    }
  }
  
  // Level 3 - Deeper knowledge (medium)
  // Q1: Season
  if (anime.season) {
    const seasons = ["winter", "spring", "summer", "fall"];
    const seasonCapitalized = anime.season.charAt(0).toUpperCase() + anime.season.slice(1);
    const wrongSeasons = seasons.filter(s => s !== anime.season).map(s => s.charAt(0).toUpperCase() + s.slice(1));
    const seasonQ = shuffleWithCorrect(seasonCapitalized, wrongSeasons);
    if (seasonQ.options.length === 4) {
      questions.push({
        questionText: `In which season did "${title}" originally premiere?`,
        options: seasonQ.options,
        correctAnswer: seasonQ.correctIndex,
        starLevel: 3,
        isBossQuestion: false,
        imageUrl: null
      });
    }
  }
  
  // Q2: MAL Score range
  if (anime.score) {
    const score = anime.score;
    let scoreRange: string;
    if (score >= 9) scoreRange = "9.0+";
    else if (score >= 8) scoreRange = "8.0-8.9";
    else if (score >= 7) scoreRange = "7.0-7.9";
    else if (score >= 6) scoreRange = "6.0-6.9";
    else scoreRange = "Below 6.0";
    
    const scoreRanges = ["9.0+", "8.0-8.9", "7.0-7.9", "6.0-6.9", "Below 6.0"];
    const wrongRanges = scoreRanges.filter(r => r !== scoreRange);
    const scoreQ = shuffleWithCorrect(scoreRange, wrongRanges);
    if (scoreQ.options.length === 4) {
      questions.push({
        questionText: `What is the approximate MAL score range for "${title}"?`,
        options: scoreQ.options,
        correctAnswer: scoreQ.correctIndex,
        starLevel: 3,
        isBossQuestion: false,
        imageUrl: null
      });
    }
  }
  
  // Q3-Q5: Voice actors (if available)
  const japaneseVAs = mainCharacters
    .flatMap(c => c.voice_actors.filter(va => va.language === "Japanese"))
    .slice(0, 10);
  
  if (japaneseVAs.length > 0) {
    const va = japaneseVAs[0];
    const char = mainCharacters.find(c => 
      c.voice_actors.some(v => v.person.name === va.person.name)
    );
    
    if (char) {
      const fakeVAs = [
        "Mamoru Miyano", "Kana Hanazawa", "Hiroshi Kamiya", "Rie Takahashi",
        "Yuki Kaji", "Aoi Yuki", "Tomokazu Sugita", "Saori Hayami",
        "Takehito Koyasu", "Nana Mizuki", "Jun Fukuyama", "Miyuki Sawashiro"
      ].filter(n => !japaneseVAs.some(v => v.person.name === n));
      
      const vaQ = shuffleWithCorrect(va.person.name, fakeVAs);
      if (vaQ.options.length === 4) {
        questions.push({
          questionText: `Who voices ${char.character.name} in the Japanese version of "${title}"?`,
          options: vaQ.options,
          correctAnswer: vaQ.correctIndex,
          starLevel: 3,
          isBossQuestion: false,
          imageUrl: char.character.images.jpg.image_url
        });
      }
    }
  }
  
  // Add more questions for levels 3-5 based on themes and demographics
  if (anime.themes.length > 0) {
    const theme = anime.themes[0].name;
    const allThemes = ["School", "Mecha", "Military", "Music", "Parody", "Psychological", "Super Power", "Vampire", "Martial Arts", "Samurai", "Historical", "Isekai", "Reincarnation", "Time Travel"];
    const wrongThemes = allThemes.filter(t => !anime.themes.some(at => at.name === t));
    const themeQ = shuffleWithCorrect(theme, wrongThemes);
    if (themeQ.options.length === 4) {
      questions.push({
        questionText: `Which theme is featured in "${title}"?`,
        options: themeQ.options,
        correctAnswer: themeQ.correctIndex,
        starLevel: 3,
        isBossQuestion: false,
        imageUrl: null
      });
    }
  }
  
  // Demographics question
  if (anime.demographics.length > 0) {
    const demo = anime.demographics[0].name;
    const allDemos = ["Shounen", "Seinen", "Shoujo", "Josei", "Kids"];
    const wrongDemos = allDemos.filter(d => !anime.demographics.some(ad => ad.name === d));
    const demoQ = shuffleWithCorrect(demo, wrongDemos);
    if (demoQ.options.length === 4) {
      questions.push({
        questionText: `What is the target demographic for "${title}"?`,
        options: demoQ.options,
        correctAnswer: demoQ.correctIndex,
        starLevel: 3,
        isBossQuestion: false,
        imageUrl: null
      });
    }
  }
  
  // Level 4-5 - Expert questions
  // Status question
  const statuses = ["Finished Airing", "Currently Airing", "Not yet aired"];
  const wrongStatuses = statuses.filter(s => s !== anime.status);
  if (wrongStatuses.length >= 3) {
    const statusQ = shuffleWithCorrect(anime.status, wrongStatuses);
    if (statusQ.options.length === 4) {
      questions.push({
        questionText: `What is the current airing status of "${title}"?`,
        options: statusQ.options,
        correctAnswer: statusQ.correctIndex,
        starLevel: 4,
        isBossQuestion: false,
        imageUrl: null
      });
    }
  }
  
  // Ranking question
  if (anime.rank && anime.rank > 0) {
    let rankRange: string;
    if (anime.rank <= 50) rankRange = "Top 50";
    else if (anime.rank <= 100) rankRange = "Top 100";
    else if (anime.rank <= 250) rankRange = "Top 250";
    else if (anime.rank <= 500) rankRange = "Top 500";
    else rankRange = "Below Top 500";
    
    const rankRanges = ["Top 50", "Top 100", "Top 250", "Top 500", "Below Top 500"];
    const wrongRanks = rankRanges.filter(r => r !== rankRange);
    const rankQ = shuffleWithCorrect(rankRange, wrongRanks);
    if (rankQ.options.length === 4) {
      questions.push({
        questionText: `Where does "${title}" rank on MyAnimeList?`,
        options: rankQ.options,
        correctAnswer: rankQ.correctIndex,
        starLevel: 4,
        isBossQuestion: false,
        imageUrl: null
      });
    }
  }
  
  // Director question
  const directors = staff.filter(s => s.positions.includes("Director"));
  if (directors.length > 0) {
    const director = directors[0];
    const fakeDirectors = [
      "Hayao Miyazaki", "Makoto Shinkai", "Mamoru Hosoda", "Satoshi Kon",
      "Hideaki Anno", "Katsuhiro Otomo", "Masashi Kishimoto", "Eiichiro Oda",
      "Tetsuro Araki", "Hiroyuki Imaishi", "Shinichiro Watanabe", "Naoko Yamada"
    ].filter(n => !directors.some(d => d.person.name === n));
    
    const dirQ = shuffleWithCorrect(director.person.name, fakeDirectors);
    if (dirQ.options.length === 4) {
      questions.push({
        questionText: `Who directed "${title}"?`,
        options: dirQ.options,
        correctAnswer: dirQ.correctIndex,
        starLevel: 5,
        isBossQuestion: false,
        imageUrl: null
      });
    }
  }
  
  // Episode title question (level 5)
  if (episodes.length > 0) {
    const ep = episodes[0];
    if (ep.title && ep.title !== "N/A") {
      const fakeEpTitles = [
        "The Beginning", "First Contact", "New Dawn", "The Journey Starts",
        "Awakening", "Origins", "The Call", "Rising Sun"
      ];
      const epQ = shuffleWithCorrect(ep.title, fakeEpTitles);
      if (epQ.options.length === 4) {
        questions.push({
          questionText: `What is the title of the first episode of "${title}"?`,
          options: epQ.options,
          correctAnswer: epQ.correctIndex,
          starLevel: 5,
          isBossQuestion: true,
          imageUrl: null
        });
      }
    }
  }
  
  // Ensure we have at least 5 questions per level (1-5)
  // Fill in with additional variations if needed
  for (let level = 1; level <= 5; level++) {
    const levelQuestions = questions.filter(q => q.starLevel === level);
    if (levelQuestions.length < 5) {
      // Add filler questions based on available data
      const needed = 5 - levelQuestions.length;
      for (let i = 0; i < needed; i++) {
        if (anime.score) {
          questions.push({
            questionText: `True or False: "${title}" has a MyAnimeList score above ${Math.floor(anime.score - 1)}?`,
            options: ["True", "False", "Not rated yet", "Score hidden"],
            correctAnswer: 0,
            starLevel: level,
            isBossQuestion: false,
            imageUrl: null
          });
        }
      }
    }
  }
  
  return questions;
}
