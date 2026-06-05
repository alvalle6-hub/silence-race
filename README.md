# The Silence Race

A platform for athletes to find training partners for swimming, cycling, running, and climbing.

## Stack
- **React** + Vite (frontend)
- **Tailwind CSS** (styling)
- **Supabase** (auth, database, real-time)

## Quick Start

### 1. Install Node.js
Download from https://nodejs.org (LTS version)

### 2. Set up Supabase
1. Create a free project at https://supabase.com
2. Go to **SQL Editor** and run the contents of `supabase-schema.sql`
3. Go to **Settings → API** and copy your Project URL and `anon` key

### 3. Configure environment
```bash
cp .env.example .env
```
Edit `.env` and fill in your Supabase URL and anon key.

### 4. Install & run
```bash
npm install
npm run dev
```

Open http://localhost:5173

## Features (MVP)
- **Feed** — Browse upcoming training sessions filtered by sport and level
- **Publish** — Create your own session with sport, location, date, time, level and cap
- **Join** — Join someone's session (or leave it)
- **Profile** — Edit your sport, level; see your rating
- **Reviews** — After a session, leave a 1-5 star rating + quick questionnaire for each training partner

## Project Structure
```
src/
  components/
    Navbar.jsx         # Bottom navigation bar
    SessionCard.jsx    # Session card + Avatar component
    StarRating.jsx     # Interactive star rating
  hooks/
    useAuth.js         # Auth context (login, signup, profile)
  lib/
    supabase.js        # Supabase client
    constants.js       # Sports, levels, colors, review questions
  pages/
    Auth.jsx           # Login + multi-step register
    Feed.jsx           # Main training session feed with filters
    NewSession.jsx     # Create a new session
    SessionDetail.jsx  # Session detail + join + post-session reviews
    Profile.jsx        # My profile + edit
    AthleteProfile.jsx # Public profile of another athlete
```
