# Dutch Learning App - Web Version

A modern web application for learning Dutch vocabulary through flashcards, quizzes, and pronunciation practice.

## Features

- 📚 **Flashcard Learning** - Spaced repetition (SM-2) for optimal memory retention
- 🧠 **Quizzes** - Multiple choice and type-answer modes
- 🎤 **Pronunciation Practice** - Record and score your pronunciation using Web Speech API
- 🎧 **Audio Library** - Upload audio files, view transcripts, extract vocabulary
- 📊 **Statistics** - Track progress by category, accuracy, and streaks
- 🌙 **Dark Mode** - Eye-friendly theme for night learning
- 📱 **PWA** - Install as an app on mobile devices

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **UI**: React 19, Tailwind CSS v4, shadcn/ui
- **Database**: IndexedDB via Dexie.js
- **Icons**: Lucide React
- **Speech**: Web Speech API

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
cd web
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

## Project Structure

```
web/
├── src/
│   ├── app/                 # Next.js App Router pages
│   │   ├── page.tsx         # Home dashboard
│   │   ├── learn/           # Flashcard learning
│   │   ├── quiz/            # Quiz modes
│   │   ├── words/           # Word list & management
│   │   ├── audio/           # Audio library
│   │   ├── pronunciation/   # Pronunciation practice
│   │   ├── stats/           # Statistics dashboard
│   │   └── settings/        # App settings
│   ├── components/          # React components
│   │   ├── ui/              # shadcn/ui components
│   │   └── navigation/      # App shell & nav
│   └── lib/
│       ├── db.ts            # IndexedDB schema
│       ├── data/            # Seed vocabulary
│       └── services/        # Business logic
├── public/
│   ├── manifest.json        # PWA manifest
│   └── icons/               # App icons
└── package.json
```

## Database Schema

All data is stored locally in IndexedDB:

- **words** - Vocabulary (Dutch, English, category)
- **progress** - Learning progress per word (SM-2 data)
- **reviewHistory** - Review session history
- **quizHistory** - Quiz results
- **pronunciationScores** - Pronunciation attempt scores
- **recordings** - Uploaded audio files
- **transcripts** - Audio transcriptions
- **settings** - User preferences

## Vocabulary Categories

The app includes 150 starter words across 5 categories:

- Common Words (50)
- Food & Drink (30)
- Travel (30)
- Numbers (20)
- Greetings & Phrases (20)

## Browser Support

- Chrome 90+ (recommended for best Speech API support)
- Firefox 88+
- Safari 14+
- Edge 90+

## License

Private project for language learning.
