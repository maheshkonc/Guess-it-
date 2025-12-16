import { db } from "./db";
import { shows, questions, badges } from "@shared/schema";

const sampleShows = [
  {
    title: "Attack on Titan",
    category: "anime",
    description: "Humanity's last stand against giant humanoid creatures called Titans.",
    imageUrl: "https://cdn.myanimelist.net/images/anime/10/47347l.jpg",
    totalQuestions: 15,
    malId: 16498, // Shingeki no Kyojin MAL ID
  },
  {
    title: "Naruto",
    category: "anime",
    description: "Follow Naruto Uzumaki on his journey to become the greatest ninja.",
    imageUrl: "https://cdn.myanimelist.net/images/anime/13/17405l.jpg",
    totalQuestions: 15,
    malId: 20, // Naruto MAL ID
  },
  {
    title: "One Piece",
    category: "anime",
    description: "Luffy and his crew search for the ultimate treasure, the One Piece.",
    imageUrl: "https://cdn.myanimelist.net/images/anime/6/73245l.jpg",
    totalQuestions: 15,
    malId: 21, // One Piece MAL ID
  },
  {
    title: "Breaking Bad",
    category: "tv_series",
    description: "A high school chemistry teacher turned methamphetamine manufacturer.",
    imageUrl: "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=400",
    totalQuestions: 15,
    malId: null,
  },
  {
    title: "Game of Thrones",
    category: "tv_series",
    description: "Noble families fight for control of the Iron Throne.",
    imageUrl: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400",
    totalQuestions: 15,
    malId: null,
  },
  {
    title: "Stranger Things",
    category: "tv_series",
    description: "A group of kids uncover supernatural mysteries in their small town.",
    imageUrl: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=400",
    totalQuestions: 15,
    malId: null,
  },
  {
    title: "The Dark Knight",
    category: "movie",
    description: "Batman faces the Joker in this iconic superhero thriller.",
    imageUrl: "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=400",
    totalQuestions: 15,
    malId: null,
  },
  {
    title: "Inception",
    category: "movie",
    description: "A thief who steals secrets through dream-sharing technology.",
    imageUrl: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=400",
    totalQuestions: 15,
    malId: null,
  },
  {
    title: "The Matrix",
    category: "movie",
    description: "A computer hacker discovers the true nature of reality.",
    imageUrl: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=400",
    totalQuestions: 15,
    malId: null,
  },
];

const sampleBadges = [
  {
    name: "First Steps",
    description: "Complete your first quiz",
    iconName: "Star",
    rarity: "bronze",
    title: "Beginner",
    requirement: { type: "first_quiz" },
  },
  {
    name: "Rising Star",
    description: "Earn 10 total stars",
    iconName: "Sparkles",
    rarity: "bronze",
    title: "Rising Star",
    requirement: { type: "total_stars", count: 10 },
  },
  {
    name: "Dedicated Fan",
    description: "Earn 25 total stars",
    iconName: "Heart",
    rarity: "silver",
    title: "Dedicated Fan",
    requirement: { type: "total_stars", count: 25 },
  },
  {
    name: "Quiz Master",
    description: "Earn 50 total stars",
    iconName: "Crown",
    rarity: "gold",
    title: "Quiz Master",
    requirement: { type: "total_stars", count: 50 },
  },
  {
    name: "Show Explorer",
    description: "Reach level 5 on 3 different shows",
    iconName: "Compass",
    rarity: "silver",
    title: "Explorer",
    requirement: { type: "shows_completed", count: 3 },
  },
  {
    name: "Champion",
    description: "Reach level 5 on 5 different shows",
    iconName: "Trophy",
    rarity: "gold",
    title: "Champion",
    requirement: { type: "shows_completed", count: 5 },
  },
];

function generateQuestions(showId: number, showTitle: string) {
  const questionTemplates = [
    {
      level: 1,
      questions: [
        { q: `What genre is "${showTitle}"?`, options: ["Action", "Comedy", "Romance", "Horror"], correct: 0 },
        { q: `When did "${showTitle}" first release?`, options: ["Early 2000s", "Late 2000s", "2010s", "2020s"], correct: 2 },
        { q: `How many seasons/parts does "${showTitle}" have?`, options: ["1-2", "3-4", "5-6", "7+"], correct: 1 },
        { q: `What is the main theme of "${showTitle}"?`, options: ["Adventure", "Mystery", "Survival", "Friendship"], correct: 0 },
        { q: `"${showTitle}" is produced by which country primarily?`, options: ["Japan", "USA", "UK", "Korea"], correct: 0 },
      ],
    },
    {
      level: 2,
      questions: [
        { q: `Who is the main protagonist in "${showTitle}"?`, options: ["Hero A", "Hero B", "Hero C", "Hero D"], correct: 0 },
        { q: `What is the main setting of "${showTitle}"?`, options: ["Modern city", "Fantasy world", "Post-apocalyptic", "Historical"], correct: 1 },
        { q: `How does "${showTitle}" begin?`, options: ["With action", "Flashback", "Peaceful scene", "Mystery"], correct: 0 },
        { q: `What motivates the main character in "${showTitle}"?`, options: ["Revenge", "Love", "Power", "Justice"], correct: 3 },
        { q: `Who is the main antagonist in "${showTitle}"?`, options: ["Villain A", "Villain B", "Villain C", "No clear villain"], correct: 0 },
      ],
    },
    {
      level: 3,
      questions: [
        { q: `What is the signature ability/skill in "${showTitle}"?`, options: ["Power A", "Power B", "Power C", "No powers"], correct: 0 },
        { q: `What organization features in "${showTitle}"?`, options: ["Group A", "Group B", "Group C", "No organization"], correct: 0 },
        { q: `What is the key relationship in "${showTitle}"?`, options: ["Friends", "Family", "Rivals", "Lovers"], correct: 0 },
        { q: `What major event happens midway through "${showTitle}"?`, options: ["Betrayal", "Victory", "Death", "Discovery"], correct: 2 },
        { q: `What is the iconic symbol of "${showTitle}"?`, options: ["Symbol A", "Symbol B", "Symbol C", "No symbol"], correct: 0 },
      ],
    },
  ];

  const allQuestions: any[] = [];

  questionTemplates.forEach((template) => {
    template.questions.forEach((q) => {
      allQuestions.push({
        showId,
        starLevel: template.level,
        questionText: q.q,
        options: q.options,
        correctAnswer: q.correct,
        isBossQuestion: false,
        imageUrl: null,
      });
    });
  });

  return allQuestions;
}

export async function seedDatabase() {
  console.log("Seeding database...");

  try {
    const existingShows = await db.select().from(shows);
    if (existingShows.length > 0) {
      console.log("Database already seeded, skipping...");
      return;
    }

    for (const show of sampleShows) {
      const [insertedShow] = await db.insert(shows).values(show).returning();
      console.log(`Inserted show: ${insertedShow.title}`);

      const showQuestions = generateQuestions(insertedShow.id, insertedShow.title);
      await db.insert(questions).values(showQuestions);
      console.log(`  - Added ${showQuestions.length} questions`);
    }

    for (const badge of sampleBadges) {
      await db.insert(badges).values(badge);
      console.log(`Inserted badge: ${badge.name}`);
    }

    console.log("Database seeding complete!");
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  }
}
