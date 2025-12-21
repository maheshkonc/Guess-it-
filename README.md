# GuessPop - Fan Quiz Platform

[![GitHub](https://img.shields.io/badge/GitHub-Repository-black?logo=github)](https://github.com/maheshkonc/Guess-it-)

A gamified web application where fans test their knowledge of anime, movies, and TV series through progressive difficulty quizzes. Features include star levels, badges, leaderboards, and AI-powered game modes.

**Live Demo:** [guesspop.it.com](https://www.guesspop.it.com)

**Repository:** [github.com/maheshkonc/Guess-it-](https://github.com/maheshkonc/Guess-it-)

## Features

- **Fan Quiz**: Test your knowledge with progressive 10-level star system
- **Mind Reading**: AI guessing game where you think of a character and the AI tries to guess
- **Who Said What**: Quote guessing game for Anime and TV Series/Movies
- **User Authentication**: Secure login via Replit Auth (or local auth)
- **Leaderboards**: Compete globally with other fans
- **Badges & Achievements**: Earn rewards for your accomplishments
- **Admin Dashboard**: Manage shows, questions, users, and badges

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend**: Express.js, TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **AI**: OpenAI GPT-4o for Mind Reading and question generation
- **APIs**: TMDB (movies/TV), Jikan (anime), Perplexity (search)

---

## Local Development Setup

### Prerequisites

- **Node.js** 20+ (recommended: use [nvm](https://github.com/nvm-sh/nvm))
- **PostgreSQL** 14+ (local installation or Docker)
- **npm** or **yarn**

### 1. Clone the Repository

```bash
git clone https://github.com/maheshkonc/Guess-it-.git
cd Guess-it-
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up PostgreSQL Database

**Option A: Local PostgreSQL**
```bash
# Create database
createdb fan_quiz_platform

# Set connection URL
export DATABASE_URL="postgresql://your_user:your_password@localhost:5432/fan_quiz_platform"
```

**Option B: Docker**
```bash
docker run --name fan-quiz-db -e POSTGRES_PASSWORD=password -e POSTGRES_DB=fan_quiz_platform -p 5432:5432 -d postgres:16

export DATABASE_URL="postgresql://postgres:password@localhost:5432/fan_quiz_platform"
```

### 4. Create Environment Variables

Create a `.env` file in the project root:

```env
# Database
DATABASE_URL=postgresql://your_user:your_password@localhost:5432/fan_quiz_platform

# Session secret (generate a random string)
SESSION_SECRET=your-super-secret-session-key-change-this

# API Keys (optional - for full functionality)
TMDB_API_KEY=your_tmdb_api_key
PERPLEXITY_API_KEY=your_perplexity_api_key

# OpenAI (for Mind Reading feature)
OPENAI_API_KEY=your_openai_api_key

# Server port (optional, defaults to 5000)
PORT=5000
```

### 5. Push Database Schema

```bash
npm run db:push
```

### 6. Start Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5000`

---

## Production Deployment

### Build for Production

```bash
npm run build
```

This creates:
- `dist/public/` - Static frontend assets
- `dist/index.cjs` - Bundled server

### Run Production Server

```bash
npm run start
```

Or with environment variables:

```bash
NODE_ENV=production DATABASE_URL="..." SESSION_SECRET="..." node dist/index.cjs
```

---

## Self-Hosting Options

### Option 1: Direct Node.js

```bash
# Build
npm run build

# Run (with PM2 for process management)
npm install -g pm2
pm2 start dist/index.cjs --name fan-quiz-platform
pm2 save
pm2 startup
```

### Option 2: Docker

Create a `Dockerfile`:

```dockerfile
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Expose port
EXPOSE 5000

# Set environment
ENV NODE_ENV=production
ENV PORT=5000

# Start server
CMD ["node", "dist/index.cjs"]
```

Build and run:

```bash
docker build -t fan-quiz-platform .
docker run -p 5000:5000 \
  -e DATABASE_URL="postgresql://..." \
  -e SESSION_SECRET="..." \
  -e OPENAI_API_KEY="..." \
  fan-quiz-platform
```

### Option 3: Docker Compose

Create a `docker-compose.yml`:

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "5000:5000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/fan_quiz_platform
      - SESSION_SECRET=your-secret-key
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - TMDB_API_KEY=${TMDB_API_KEY}
      - PERPLEXITY_API_KEY=${PERPLEXITY_API_KEY}
    depends_on:
      - db

  db:
    image: postgres:16-alpine
    environment:
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=fan_quiz_platform
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

volumes:
  postgres_data:
```

Run:

```bash
docker-compose up -d
```

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `SESSION_SECRET` | Yes | Secret key for session encryption |
| `OPENAI_API_KEY` | No* | For Mind Reading AI feature |
| `TMDB_API_KEY` | No | For movie/TV show data |
| `PERPLEXITY_API_KEY` | No | For search functionality |
| `PORT` | No | Server port (default: 5000) |

*Required for Mind Reading game mode to function

---

## API Keys Setup

### TMDB API Key
1. Go to [TMDB](https://www.themoviedb.org/)
2. Create an account and request an API key
3. Add to your `.env` as `TMDB_API_KEY`

### OpenAI API Key
1. Go to [OpenAI Platform](https://platform.openai.com/)
2. Create an account and generate an API key
3. Add to your `.env` as `OPENAI_API_KEY`

### Perplexity API Key
1. Go to [Perplexity AI](https://www.perplexity.ai/)
2. Access their API and generate a key
3. Add to your `.env` as `PERPLEXITY_API_KEY`

---

## Database Management

### Push schema changes
```bash
npm run db:push
```

### View database (using psql)
```bash
psql $DATABASE_URL
```

---

## Troubleshooting

### Port already in use
```bash
# Find and kill process on port 5000
lsof -i :5000
kill -9 <PID>
```

### Database connection issues
- Verify PostgreSQL is running
- Check `DATABASE_URL` format
- Ensure database exists

### Build errors
```bash
# Clean and rebuild
rm -rf dist node_modules
npm install
npm run build
```

---

## License

MIT

---

## Support

For issues and feature requests, please open a GitHub issue.
