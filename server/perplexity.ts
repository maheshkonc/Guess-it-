const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;
const PERPLEXITY_API_URL = "https://api.perplexity.ai/chat/completions";

interface PerplexityResponse {
  id: string;
  model: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  citations?: string[];
}

export async function searchAnimeInfo(animeName: string): Promise<{
  content: string;
  citations: string[];
}> {
  if (!PERPLEXITY_API_KEY) {
    console.log("Perplexity API key not configured, skipping enhanced search");
    return { content: "", citations: [] };
  }

  try {
    const response = await fetch(PERPLEXITY_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${PERPLEXITY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-sonar-large-128k-online",
        messages: [
          {
            role: "system",
            content: "You are an anime expert. Provide detailed, accurate information about anime series including main characters, their abilities, relationships, voice actors, plot details, and memorable moments. Focus on factual information that could be used for trivia questions.",
          },
          {
            role: "user",
            content: `Provide detailed information about the anime "${animeName}" including:
1. Main characters and their personalities, abilities, and relationships
2. Important supporting characters
3. Key plot points and story arcs
4. Japanese and English voice actors for main characters
5. Notable techniques, powers, or abilities
6. Memorable quotes and scenes
7. Character backstories
8. Rivalries and friendships
9. Any unique terminology or concepts from the series

Please be detailed and accurate.`,
          },
        ],
        max_tokens: 2000,
        temperature: 0.2,
        top_p: 0.9,
        return_citations: true,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Perplexity API error:", response.status, errorText);
      return { content: "", citations: [] };
    }

    const data: PerplexityResponse = await response.json();
    const content = data.choices[0]?.message?.content || "";
    const citations = data.citations || [];

    console.log(`Perplexity search for "${animeName}": ${content.length} chars, ${citations.length} citations`);

    return { content, citations };
  } catch (error) {
    console.error("Perplexity search error:", error);
    return { content: "", citations: [] };
  }
}

export async function searchMovieTVInfo(title: string, type: "movie" | "tv"): Promise<{
  content: string;
  citations: string[];
}> {
  if (!PERPLEXITY_API_KEY) {
    console.log("Perplexity API key not configured, skipping enhanced search");
    return { content: "", citations: [] };
  }

  const mediaType = type === "movie" ? "movie" : "TV series";

  try {
    const response = await fetch(PERPLEXITY_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${PERPLEXITY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-sonar-large-128k-online",
        messages: [
          {
            role: "system",
            content: `You are a ${mediaType} expert. Provide detailed, accurate information about ${mediaType}s including main characters, plot details, behind-the-scenes facts, and memorable moments. Focus on factual information that could be used for trivia questions.`,
          },
          {
            role: "user",
            content: `Provide detailed information about the ${mediaType} "${title}" including:
1. Main characters and the actors who play them
2. Key plot points and story arcs (without major spoilers)
3. Behind-the-scenes facts (director, writers, production details)
4. Awards and nominations
5. Memorable quotes and iconic scenes
6. Character relationships and dynamics
7. Cultural impact and reception
8. Interesting trivia and lesser-known facts
9. ${type === "tv" ? "Episode highlights and season information" : "Box office performance and critical reception"}

Please be detailed and accurate.`,
          },
        ],
        max_tokens: 2000,
        temperature: 0.2,
        top_p: 0.9,
        return_citations: true,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Perplexity API error:", response.status, errorText);
      return { content: "", citations: [] };
    }

    const data: PerplexityResponse = await response.json();
    const content = data.choices[0]?.message?.content || "";
    const citations = data.citations || [];

    console.log(`Perplexity search for "${title}" (${type}): ${content.length} chars, ${citations.length} citations`);

    return { content, citations };
  } catch (error) {
    console.error("Perplexity search error:", error);
    return { content: "", citations: [] };
  }
}

export async function verifyAnimeAnswer(
  animeName: string,
  question: string,
  proposedAnswer: string
): Promise<{ isCorrect: boolean; correctAnswer?: string; explanation?: string }> {
  if (!PERPLEXITY_API_KEY) {
    return { isCorrect: true };
  }

  try {
    const response = await fetch(PERPLEXITY_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${PERPLEXITY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-sonar-small-128k-online",
        messages: [
          {
            role: "system",
            content: "You are an anime fact-checker. Verify if the given answer to a trivia question about an anime is correct. Respond in JSON format only.",
          },
          {
            role: "user",
            content: `Anime: "${animeName}"
Question: "${question}"
Proposed Answer: "${proposedAnswer}"

Is this answer correct? Respond with JSON:
{
  "isCorrect": true/false,
  "correctAnswer": "the actual correct answer if wrong",
  "explanation": "brief explanation"
}`,
          },
        ],
        max_tokens: 300,
        temperature: 0.1,
        stream: false,
      }),
    });

    if (!response.ok) {
      return { isCorrect: true };
    }

    const data: PerplexityResponse = await response.json();
    const content = data.choices[0]?.message?.content || "";
    
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0]);
      return {
        isCorrect: result.isCorrect,
        correctAnswer: result.correctAnswer,
        explanation: result.explanation,
      };
    }

    return { isCorrect: true };
  } catch (error) {
    console.error("Perplexity verify error:", error);
    return { isCorrect: true };
  }
}
