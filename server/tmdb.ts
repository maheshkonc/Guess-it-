const TMDB_BASE_URL_DIRECT = "https://api.themoviedb.org/3";
// Use allorigins proxy to bypass ISP blocking in development
const CORS_PROXY = "https://api.allorigins.win/raw?url=";
const USE_PROXY = process.env.NODE_ENV === "development";
const TMDB_BASE_URL = TMDB_BASE_URL_DIRECT; // Legacy, kept for compatibility
const TMDB_API_KEY = process.env.TMDB_API_KEY || "";

interface TMDBSearchResult {
  id: number;
  title?: string;
  name?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
  media_type?: string;
}

interface TMDBMovieDetails {
  id: number;
  title: string;
  overview: string;
  tagline: string;
  release_date: string;
  runtime: number;
  budget: number;
  revenue: number;
  vote_average: number;
  genres: Array<{ id: number; name: string }>;
  production_companies: Array<{ id: number; name: string }>;
  poster_path: string | null;
  backdrop_path: string | null;
  imdb_id: string | null;
}

interface TMDBTVDetails {
  id: number;
  name: string;
  overview: string;
  tagline: string;
  first_air_date: string;
  last_air_date: string;
  number_of_seasons: number;
  number_of_episodes: number;
  episode_run_time: number[];
  vote_average: number;
  genres: Array<{ id: number; name: string }>;
  networks: Array<{ id: number; name: string }>;
  created_by: Array<{ id: number; name: string }>;
  poster_path: string | null;
  backdrop_path: string | null;
}

interface TMDBCredits {
  cast: Array<{
    id: number;
    name: string;
    character: string;
    profile_path: string | null;
    order: number;
  }>;
  crew: Array<{
    id: number;
    name: string;
    job: string;
    department: string;
  }>;
}

interface TMDBSeason {
  id: number;
  name: string;
  overview: string;
  season_number: number;
  episode_count: number;
  air_date: string;
}

interface TMDBEpisode {
  id: number;
  name: string;
  overview: string;
  episode_number: number;
  season_number: number;
  air_date: string;
  vote_average: number;
}

export interface TMDBShowData {
  details: TMDBMovieDetails | TMDBTVDetails;
  credits: TMDBCredits;
  keywords: string[];
  type: "movie" | "tv";
}

async function tmdbFetch<T>(endpoint: string, retries = 3): Promise<T | null> {
  if (!TMDB_API_KEY) {
    console.error("TMDB API key not configured");
    return null;
  }

  // Build the full TMDB URL
  const tmdbUrl = `${TMDB_BASE_URL_DIRECT}${endpoint}${endpoint.includes("?") ? "&" : "?"}api_key=${TMDB_API_KEY}`;

  // List of proxies to try
  const proxies = USE_PROXY ? [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(tmdbUrl)}`,
    `https://corsproxy.io/?${encodeURIComponent(tmdbUrl)}`,
    tmdbUrl // Try direct as last resort
  ] : [tmdbUrl];

  for (let attempt = 0; attempt < retries; attempt++) {
    for (const proxyUrl of proxies) {
      try {
        console.log(`Fetching TMDB (attempt ${attempt + 1}): ${endpoint}`);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000); // 15 second timeout

        const response = await fetch(proxyUrl, { signal: controller.signal });
        clearTimeout(timeout);

        if (!response.ok) {
          console.error(`TMDB API error: ${response.status} from ${proxyUrl.split('?')[0]}`);
          continue;
        }

        const data = await response.json();
        return data as T;
      } catch (error: any) {
        console.error(`TMDB fetch error: ${error.message}`);
        continue;
      }
    }
    // Wait before retrying
    if (attempt < retries - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }

  console.error(`All TMDB fetch attempts failed for ${endpoint}`);
  return null;
}

export async function searchMovies(query: string, limit = 10): Promise<TMDBSearchResult[]> {
  const data = await tmdbFetch<{ results: TMDBSearchResult[] }>(
    `/search/movie?query=${encodeURIComponent(query)}`
  );
  return data?.results.slice(0, limit) || [];
}

export async function searchTVShows(query: string, limit = 10): Promise<TMDBSearchResult[]> {
  const data = await tmdbFetch<{ results: TMDBSearchResult[] }>(
    `/search/tv?query=${encodeURIComponent(query)}`
  );
  return data?.results.slice(0, limit) || [];
}

export async function searchMulti(query: string, limit = 10): Promise<TMDBSearchResult[]> {
  const data = await tmdbFetch<{ results: TMDBSearchResult[] }>(
    `/search/multi?query=${encodeURIComponent(query)}`
  );
  const filtered = data?.results.filter(r => r.media_type === "movie" || r.media_type === "tv") || [];
  return filtered.slice(0, limit);
}

export async function getMovieDetails(tmdbId: number): Promise<TMDBMovieDetails | null> {
  return await tmdbFetch<TMDBMovieDetails>(`/movie/${tmdbId}`);
}

export async function getTVDetails(tmdbId: number): Promise<TMDBTVDetails | null> {
  return await tmdbFetch<TMDBTVDetails>(`/tv/${tmdbId}`);
}

export async function getMovieCredits(tmdbId: number): Promise<TMDBCredits | null> {
  return await tmdbFetch<TMDBCredits>(`/movie/${tmdbId}/credits`);
}

export async function getTVCredits(tmdbId: number): Promise<TMDBCredits | null> {
  return await tmdbFetch<TMDBCredits>(`/tv/${tmdbId}/credits`);
}

export async function getMovieKeywords(tmdbId: number): Promise<string[]> {
  const data = await tmdbFetch<{ keywords: Array<{ name: string }> }>(`/movie/${tmdbId}/keywords`);
  return data?.keywords.map(k => k.name) || [];
}

export async function getTVKeywords(tmdbId: number): Promise<string[]> {
  const data = await tmdbFetch<{ results: Array<{ name: string }> }>(`/tv/${tmdbId}/keywords`);
  return data?.results.map(k => k.name) || [];
}

export async function getTVSeasons(tmdbId: number): Promise<TMDBSeason[]> {
  const details = await getTVDetails(tmdbId);
  if (!details) return [];

  const seasonsData = await tmdbFetch<{ seasons: TMDBSeason[] }>(`/tv/${tmdbId}`);
  return seasonsData?.seasons || [];
}

export async function getFullMovieData(tmdbId: number): Promise<TMDBShowData | null> {
  const [details, credits, keywords] = await Promise.all([
    getMovieDetails(tmdbId),
    getMovieCredits(tmdbId),
    getMovieKeywords(tmdbId),
  ]);

  if (!details || !credits) return null;

  return {
    details,
    credits,
    keywords,
    type: "movie",
  };
}

export async function getFullTVData(tmdbId: number): Promise<TMDBShowData | null> {
  const [details, credits, keywords] = await Promise.all([
    getTVDetails(tmdbId),
    getTVCredits(tmdbId),
    getTVKeywords(tmdbId),
  ]);

  if (!details || !credits) return null;

  return {
    details,
    credits,
    keywords,
    type: "tv",
  };
}

export function getTMDBImageUrl(path: string | null, size: "w200" | "w400" | "w500" | "original" = "w400"): string | null {
  if (!path) return null;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}
