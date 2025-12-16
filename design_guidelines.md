# Fan Quiz Platform - Design Guidelines

## Design Approach

**Fantasy Dreamscape Theme** inspired by anime landscape artwork featuring:
- **Color Palette**: Soft purples (lavender mountains), teal/cyan (sky and water), dreamy pastels
- **Mood**: Ethereal, magical, inviting - like stepping into an anime world
- **Visual Language**: Soft gradients, gentle contrasts, fantasy-inspired elements

**Reference-Based Design** drawing inspiration from gamification leaders:
- **Duolingo**: Progressive difficulty visualization, celebration moments, streak mechanics
- **Kahoot**: Energetic quiz presentation, instant feedback, countdown timers
- **Netflix/Crunchyroll**: Content card grids, search/filter patterns, media-rich browsing
- **Steam**: Achievement badges, level systems, competitive leaderboards

**Core Principle**: Create an ethereal, reward-focused experience that immerses users in a fantasy anime world.

---

## Color Palette

**Light Mode**:
- Background: Soft teal-gray (#e0eaec)
- Cards: Light lavender (#f0eef5)
- Primary: Purple (#9b78b1) - buttons, links, accents
- Secondary: Soft teal (#c0d8dc)
- Muted: Light teal (#d8e4e6)
- Accent: Cyan-teal (#b0d4d8)

**Dark Mode**:
- Background: Deep teal (#1e3a3f)
- Cards: Deep purple (#2d2640)
- Primary: Soft purple (#b68fd4) - buttons, links, accents  
- Secondary: Teal (#3a5a60)
- Muted: Dark teal (#2a4448)
- Accent: Teal (#3d6068)

**Usage Guidelines**:
- Purple for primary actions, stars, achievements
- Teal/cyan for backgrounds, secondary elements
- White text on primary buttons
- Soft contrasts throughout for dreamy feel

---

## Typography

**Font Families** (Google Fonts):
- **Primary**: Inter (600, 700, 800) - UI elements, buttons, labels
- **Display**: Poppins (700, 800) - Headlines, star levels, achievement titles
- **Body**: Inter (400, 500) - Question text, descriptions

**Hierarchy**:
- Hero/Level Numbers: Poppins 800, 4xl-6xl
- Section Headers: Poppins 700, 2xl-3xl
- Quiz Questions: Inter 600, xl-2xl
- Body Text: Inter 400, base-lg
- Labels/Metadata: Inter 500, sm-base

---

## Layout System

**Spacing Primitives**: Tailwind units of **2, 4, 8, 12, 16** (p-2, m-4, gap-8, py-12, px-16)

**Grid Systems**:
- Show cards: `grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6`
- Leaderboard entries: `grid-cols-1 gap-4`
- Badge display: `grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4`

**Container Widths**:
- Quiz interface: `max-w-3xl mx-auto`
- Show library: `max-w-7xl mx-auto`
- Leaderboards: `max-w-5xl mx-auto`

---

## Core Components

### Navigation Bar
- Fixed top position with backdrop blur
- Logo left, user profile/leaderboard/logout right
- Current star count badge prominently displayed
- Height: h-16, padding: px-8

### Show Selection Cards
- Aspect ratio 2:3 (poster style)
- Large show thumbnail/poster image
- Star level overlay (bottom-left): circular badge showing current level (1-10★)
- Hover: subtle scale transform (scale-105)
- Include show title below card
- "Start Quiz" or "Continue" CTA button

### Quiz Interface
- **Question Display**:
  - Full-width centered container
  - Large question text (2xl)
  - Optional image/scene reference (16:9 aspect, rounded-lg, mb-8)
  - Question counter: "Question 3 of 5" (top-right, text-sm)
  
- **Answer Options**:
  - 4 buttons in 2x2 grid for multiple choice
  - Each button: full width, h-16, text-left, px-6
  - Letter labels (A, B, C, D) in colored circles
  - Correct state: green glow, checkmark icon
  - Incorrect state: red glow, X icon
  
- **Boss Question Badge**: 
  - Crown icon, gold accent
  - "Boss Challenge" label
  - Animated entrance

### Star Level Display
- 10 star icons in horizontal row
- Filled stars: solid gold gradient
- Unfilled stars: outlined gray
- Current level: pulsing glow animation
- Size: w-8 h-8 per star

### Badge System
- Circular or shield-shaped containers
- Icon/illustration inside
- Title below (sm font)
- Locked state: grayscale with lock icon
- Earned state: full color with subtle glow
- Rarity tiers: bronze/silver/gold borders

### Leaderboard Entries
- Rank number (large, bold) | Avatar | Username | Star Level | Title/Badge
- Top 3: special gold/silver/bronze styling
- Current user: highlighted background
- Alternating row backgrounds for readability

### Progress Celebrations
- **Level Up Modal**:
  - Confetti/sparkle animations (SVG particles)
  - Large star level achieved (6xl)
  - "Level Up!" headline
  - New badge reveal (if earned)
  - "Continue" CTA button
  
- **Incorrect Answer Feedback**:
  - Shake animation on selected option
  - Encouraging message: "Not quite! Try again"
  - Retry button or continue to next question

### User Profile Dashboard
- Avatar section (top): large circular image, username, total stars
- Stats grid: Shows Attempted | Levels Completed | Badges Earned
- Recent activity feed
- Achievement showcase (earned badges grid)

---

## Images

### Hero Section (Homepage)
**Large Hero Image**: Dynamic collage of popular anime/movie characters, aspect 21:9, with gradient overlay
- Headline overlay (centered): "Test Your Fandom Knowledge"
- CTA buttons with blurred backgrounds: "Browse Shows" + "View Leaderboard"

### Show Cards
- High-quality poster images for each anime/movie/series
- Fallback: gradient background with show title

### Quiz Questions
- Include relevant scene screenshots or character images when appropriate (not every question)
- Images: rounded-lg, max-h-80, object-cover, mb-6

### Achievement Badges
- Custom illustrated icons for each badge (crown, trophy, star burst, etc.)
- Use icon libraries for consistency, but style distinctively

---

## Interaction Patterns

**Minimal Animations** (strategic use only):
- Level up celebration: confetti burst (2s duration, once)
- Star fill: sequential reveal (200ms stagger)
- Answer feedback: scale pulse (300ms)
- Card hover: subtle lift (transform translateY(-4px))
- Page transitions: fade (200ms)

**No Animations**: 
- Standard navigation
- Scrolling
- Form inputs
- Static content displays

---

## Responsive Behavior

**Mobile (< 768px)**:
- Show cards: 2 columns
- Quiz answers: stack vertically (1 column)
- Navigation: hamburger menu
- Star display: smaller icons (w-6 h-6)

**Tablet (768px - 1024px)**:
- Show cards: 3 columns
- Quiz answers: 2x2 grid maintained
- Full navigation visible

**Desktop (> 1024px)**:
- Show cards: 4 columns
- Maximum widths applied
- Generous spacing

---

## Key Features Summary

✅ Energetic, game-like visual language
✅ Clear progression feedback with stars
✅ Celebration moments that feel rewarding
✅ Content-rich show browsing with posters
✅ Competitive leaderboard displays
✅ Badge achievement system
✅ Responsive across all devices
✅ Fast, immediate feedback on interactions