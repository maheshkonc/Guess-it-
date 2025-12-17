import { db } from "../server/db";
import { shows } from "../shared/schema";
import { searchAnime, getAnimeById } from "../server/jikan";
import { searchMovies, searchTVShows, getTMDBImageUrl } from "../server/tmdb";
import { eq } from "drizzle-orm";

interface ShowToAdd {
  title: string;
  category: "anime" | "movie" | "tv_series";
  searchQuery?: string;
}

const popularShows: ShowToAdd[] = [
  // Popular Anime
  { title: "Naruto", category: "anime" },
  { title: "Naruto Shippuden", category: "anime" },
  { title: "One Piece", category: "anime" },
  { title: "Attack on Titan", category: "anime" },
  { title: "Death Note", category: "anime" },
  { title: "Demon Slayer", category: "anime", searchQuery: "Kimetsu no Yaiba" },
  { title: "My Hero Academia", category: "anime" },
  { title: "Jujutsu Kaisen", category: "anime" },
  { title: "Dragon Ball Z", category: "anime" },
  { title: "Fullmetal Alchemist: Brotherhood", category: "anime" },
  { title: "Hunter x Hunter", category: "anime" },
  { title: "One Punch Man", category: "anime" },
  { title: "Steins;Gate", category: "anime" },
  { title: "Sword Art Online", category: "anime" },
  { title: "Tokyo Ghoul", category: "anime" },
  
  // Popular Movies
  { title: "The Avengers", category: "movie" },
  { title: "Avengers: Endgame", category: "movie" },
  { title: "Spider-Man: No Way Home", category: "movie" },
  { title: "The Dark Knight", category: "movie" },
  { title: "Inception", category: "movie" },
  { title: "Harry Potter and the Sorcerer's Stone", category: "movie" },
  { title: "The Lord of the Rings: The Fellowship of the Ring", category: "movie" },
  { title: "Star Wars: A New Hope", category: "movie", searchQuery: "Star Wars" },
  { title: "Interstellar", category: "movie" },
  { title: "Titanic", category: "movie" },
  { title: "The Matrix", category: "movie" },
  { title: "Joker", category: "movie" },
  { title: "Frozen", category: "movie" },
  { title: "The Lion King", category: "movie" },
  { title: "Toy Story", category: "movie" },
  
  // Popular TV Series
  { title: "Breaking Bad", category: "tv_series" },
  { title: "Game of Thrones", category: "tv_series" },
  { title: "Stranger Things", category: "tv_series" },
  { title: "The Office", category: "tv_series" },
  { title: "Friends", category: "tv_series" },
  { title: "The Walking Dead", category: "tv_series" },
  { title: "The Mandalorian", category: "tv_series" },
  { title: "House of the Dragon", category: "tv_series" },
  { title: "Wednesday", category: "tv_series" },
  { title: "Squid Game", category: "tv_series" },
  { title: "Money Heist", category: "tv_series", searchQuery: "La Casa de Papel" },
  { title: "The Witcher", category: "tv_series" },
  { title: "Peaky Blinders", category: "tv_series" },
  { title: "The Last of Us", category: "tv_series" },
  { title: "Arcane", category: "tv_series" },
];

async function addShows() {
  console.log("Starting to add popular shows...\n");
  
  for (const show of popularShows) {
    try {
      const query = show.searchQuery || show.title;
      let malId: number | null = null;
      let tmdbId: number | null = null;
      let imageUrl: string | null = null;
      let description: string | null = null;
      
      // Check if show already exists
      const existing = await db.select().from(shows).where(eq(shows.title, show.title)).limit(1);
      if (existing.length > 0) {
        console.log(`Show "${show.title}" already exists, skipping...`);
        continue;
      }
      
      if (show.category === "anime") {
        // Search Jikan API
        console.log(`Searching for anime: ${query}...`);
        const results = await searchAnime(query, 1);
        if (results.length > 0) {
          malId = results[0].mal_id;
          const animeData = await getAnimeById(malId);
          if (animeData) {
            imageUrl = animeData.images?.jpg?.large_image_url || null;
            description = animeData.synopsis || null;
          }
        }
        // Rate limit for Jikan API (4 requests per second)
        await new Promise(r => setTimeout(r, 500));
      } else if (show.category === "movie") {
        // Search TMDB Movies
        console.log(`Searching for movie: ${query}...`);
        const results = await searchMovies(query, 1);
        if (results.length > 0) {
          tmdbId = results[0].id;
          imageUrl = getTMDBImageUrl(results[0].poster_path, "w500");
          description = results[0].overview || null;
        }
      } else if (show.category === "tv_series") {
        // Search TMDB TV
        console.log(`Searching for TV series: ${query}...`);
        const results = await searchTVShows(query, 1);
        if (results.length > 0) {
          tmdbId = results[0].id;
          imageUrl = getTMDBImageUrl(results[0].poster_path, "w500");
          description = results[0].overview || null;
        }
      }
      
      // Insert show
      const [inserted] = await db.insert(shows).values({
        title: show.title,
        category: show.category,
        description: description?.substring(0, 1000) || null,
        imageUrl,
        malId,
        tmdbId,
        totalQuestions: 0,
      }).returning();
      
      console.log(`Added: ${inserted.title} (${show.category})${malId ? ` [MAL: ${malId}]` : ''}${tmdbId ? ` [TMDB: ${tmdbId}]` : ''}`);
      
    } catch (error) {
      console.error(`Error adding ${show.title}:`, error);
    }
  }
  
  console.log("\nFinished adding shows!");
}

addShows().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
