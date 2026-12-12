# Study with AI — Personal Socratic English Writing Coach

A personalized, mobile-friendly and desktop-ready Socratic English writing coach for CEFR B1–B2 high school ESL/EFL learners.

> **Core Philosophy:** *You are the GUIDE. I am the MAIN WRITER.*

## Key Features

- **Live Socratic Dialogue:** One brief encouraging sentence + one focused Socratic question (≤ 25 words) per turn, supporting both English and Vietnamese input.
- **Flexible 8-Stage Writing Workflow:** Understanding the Topic → Brainstorming → Developing Arguments → Examples & Details → Critical Thinking → Organizing Ideas → Independent Writing → Diagnostic Feedback.
- **Anti-Writer's-Block System:** Detects stuck expressions (*"I don't know"*, *"Mình bị bí ý tưởng"*, *"Write this for me"*) and activates gentle scaffolding without writing the paragraph for the student.
- **Active Vocabulary Builder:** B1–B2 word cards with Vietnamese meanings, collocations, unrelated example sentences, basic-word upgrade guidance, 1-task-at-a-time practice, and CSV export.
- **My Idea Board:** Seven editable, reorderable thinking categories saved automatically in `localStorage`.
- **Independent Writing Studio:** 120–150 word live counter, 15-minute countdown timer, Focus Mode (hides AI chat while writing), draft revision history, and 4-part Diagnostic Feedback.
- **Desktop & Phone Ready:** 60/40 two-column workspace on desktop and thumb-friendly bottom navigation bar on mobile phones.

## Local Setup (Including Windows + Visual Studio Code)

1. **Install Node.js 22+** from [nodejs.org](https://nodejs.org/).
2. **Open the folder in Visual Studio Code** and open the integrated terminal (`Ctrl + \``).
3. **Install dependencies:**
   ```bash
   npm install
   ```
4. **Configure environment variables:**
   Copy `.env.example` to `.env` and add your Gemini API key:
   ```env
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   GEMINI_MODEL="gemini-4-hydrogen"
   ```
5. **Run in development:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser (or open on your phone on the same Wi-Fi network using your computer's local IP).
6. **Build and run for production:**
   ```bash
   npm run build
   npm start
   ```
7. **Run automated tests (mocked Gemini):**
   ```bash
   npm test
   ```
