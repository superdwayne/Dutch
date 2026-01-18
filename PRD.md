# PRD: Convert Dutch Learning App to Next.js Web Application

## Introduction

Convert the existing React Native/Expo Dutch vocabulary learning app into a modern Next.js web application. This conversion replaces the mobile app entirely with a responsive web app that works on all devices. The primary goal is enabling cross-device progress sharing, starting with local browser storage and architecting for future cloud sync with user accounts.

The app helps English speakers learn Dutch vocabulary through spaced repetition flashcards, quizzes, pronunciation practice with AI scoring, and comprehensive progress tracking.

## Goals

- Replace the React Native mobile app with a fully-featured Next.js web application
- Maintain feature parity: flashcards, quizzes, pronunciation, audio upload, statistics
- Implement responsive design that works well on desktop, tablet, and mobile browsers
- Use IndexedDB for local storage with a schema designed for future cloud migration
- Enable microphone-based pronunciation recording and scoring via Web APIs
- Achieve clean, maintainable codebase using Next.js App Router, Tailwind CSS, and shadcn/ui

## User Stories

---

### Phase 1: Project Foundation

---

### US-001: Initialize Next.js project with core dependencies
**Description:** As a developer, I need a properly configured Next.js project so that I have a foundation to build the web app.

**Acceptance Criteria:**
- [x] Create new Next.js 14+ project with App Router in a `web/` directory
- [x] Configure TypeScript with strict mode
- [x] Install and configure Tailwind CSS
- [x] Install shadcn/ui and initialize with default theme
- [x] Set primary color to indigo (#4f46e5) to match existing app
- [x] Create basic layout.tsx with metadata (title: "Dutch - Learn Dutch Vocabulary")
- [x] Create placeholder home page that renders "Dutch Learning App"
- [x] Typecheck passes
- [x] `npm run dev` starts without errors

---

### US-002: Set up IndexedDB database schema with Dexie.js
**Description:** As a developer, I need a local database to persist vocabulary and learning progress in the browser.

**Acceptance Criteria:**
- [x] Install Dexie.js for IndexedDB wrapper
- [x] Create `src/lib/db.ts` with database schema matching existing tables:
  - `words`: id, dutch, english, category, isCustom, createdAt
  - `progress`: id, wordId, easeFactor, interval, repetitions, nextReviewDate, lastReviewDate
  - `reviewHistory`: id, wordId, correct, responseTimeMs, reviewedAt
  - `recordings`: id, wordId, filePath, durationMs, type, title, description, createdAt
  - `transcripts`: id, recordingId, fullText, segmentsJson, createdAt
  - `pronunciationScores`: id, wordId, score, feedback, recordingPath, createdAt
  - `quizHistory`: id, score, totalQuestions, mode, completedAt
- [x] Export typed database instance
- [x] Typecheck passes

---

### US-003: Create database service layer with CRUD operations
**Description:** As a developer, I need service functions to interact with the database so that components don't directly manipulate IndexedDB.

**Acceptance Criteria:**
- [x] Create `src/lib/services/database.ts` with functions:
  - `getAllWords()`, `getWordById(id)`, `addWord(word)`, `deleteWord(id)`
  - `getWordsByCategory(category)`
  - `getProgress(wordId)`, `updateProgress(wordId, data)`
  - `addReviewHistory(entry)`, `getReviewHistoryForWord(wordId)`
  - `getSettings()`, `updateSettings(settings)`
- [x] All functions are properly typed with TypeScript
- [x] Typecheck passes

---

### US-004: Seed database with initial Dutch vocabulary
**Description:** As a user, I want the app to come with starter vocabulary so I can begin learning immediately.

**Acceptance Criteria:**
- [x] Create `src/lib/data/seedWords.ts` with vocabulary from existing app:
  - Common Words (50 words)
  - Food & Drink (30 words)
  - Travel (30 words)
  - Numbers (20 words)
  - Greetings & Phrases (20 words)
- [x] Create `seedDatabase()` function that populates words if database is empty
- [x] Call seed function on app initialization (in a client component or hook)
- [x] Typecheck passes

---

### US-005: Implement spaced repetition (SM-2) algorithm service
**Description:** As a developer, I need the SM-2 algorithm implemented so that the learning system can schedule reviews optimally.

**Acceptance Criteria:**
- [x] Create `src/lib/services/spacedRepetition.ts`
- [x] Implement `calculateNextReview(quality, currentProgress)` returning new ease factor, interval, and next review date
- [x] Quality scale: 0-5 (0-2 = incorrect, 3-5 = correct with varying ease)
- [x] Implement `getWordsDueForReview()` returning words where nextReviewDate <= today
- [x] Implement `getNewWordsToLearn(limit)` returning words with no progress record
- [x] Typecheck passes

---

### Phase 2: Core UI Components

---

### US-006: Create app shell layout with navigation
**Description:** As a user, I need a consistent navigation structure so I can move between sections of the app.

**Acceptance Criteria:**
- [x] Create responsive layout with sidebar navigation (desktop) and bottom tabs (mobile)
- [x] Navigation items: Home, Learn, Quiz, Words, Audio, Stats, Settings
- [x] Each nav item has appropriate icon (use Lucide React)
- [x] Active state styling for current route
- [x] Mobile: bottom tab bar, Desktop: left sidebar
- [x] Typecheck passes
- [x] Verify layout works in browser at mobile and desktop widths

---

### US-007: Build Home dashboard page
**Description:** As a user, I want a dashboard showing my learning status so I know what to do next.

**Acceptance Criteria:**
- [x] Create `/app/page.tsx` (home route)
- [x] Display welcome message with current date
- [x] Show stats cards: Words Learned, Words Due for Review, Current Streak, Overall Accuracy
- [x] Quick action buttons: Start Learning, Take Quiz, Browse Words
- [x] Fetch real data from IndexedDB via services
- [x] Typecheck passes
- [x] Verify changes work in browser

---

### US-008: Create Flashcard component with flip animation
**Description:** As a user, I want an animated flashcard so I can study vocabulary interactively.

**Acceptance Criteria:**
- [x] Create `src/components/Flashcard.tsx` client component
- [x] Card shows Dutch word on front, English translation on back
- [x] Click/tap flips card with 3D rotation animation (CSS transforms)
- [x] Card has consistent styling (rounded corners, shadow, indigo accent)
- [x] Props: `dutch: string`, `english: string`, `onFlip?: () => void`
- [x] Typecheck passes
- [x] Verify flip animation works in browser

---

### US-009: Build Learn page with flashcard session
**Description:** As a user, I want to study vocabulary with flashcards so I can learn new words and review due words.

**Acceptance Criteria:**
- [x] Create `/app/learn/page.tsx`
- [x] Load session of up to 20 words (mix of due reviews + new words)
- [x] Display current card number and total (e.g., "Card 3 of 20")
- [x] Show Flashcard component for current word
- [x] After flip, show "Know It" and "Still Learning" buttons
- [x] Track responses and advance to next card
- [x] Typecheck passes
- [x] Verify flashcard session works in browser

---

### US-010: Implement learning session completion and progress update
**Description:** As a user, I want my responses recorded so the app remembers what I know.

**Acceptance Criteria:**
- [x] When user clicks "Know It" or "Still Learning", update progress via SM-2 algorithm
- [x] "Know It" = quality 4, "Still Learning" = quality 2
- [x] Save review to reviewHistory table
- [x] After last card, show session summary: cards reviewed, known count, learning count
- [x] "Back to Home" button returns to dashboard
- [x] Typecheck passes
- [x] Verify progress is persisted (refresh page, check words due count changes)

---

### Phase 3: Quiz System

---

### US-011: Create MultipleChoiceQuiz component
**Description:** As a user, I want multiple choice quizzes so I can test my vocabulary knowledge.

**Acceptance Criteria:**
- [x] Create `src/components/MultipleChoiceQuiz.tsx`
- [x] Display Dutch word as question
- [x] Show 4 answer options (1 correct + 3 random distractors)
- [x] Highlight correct/incorrect on selection (green/red)
- [x] Props: `word`, `options`, `onAnswer(correct: boolean)`
- [x] Disable options after answer is selected
- [x] Typecheck passes
- [x] Verify quiz interaction works in browser

---

### US-012: Create TypeAnswerQuiz component
**Description:** As a user, I want to type answers so I can practice active recall.

**Acceptance Criteria:**
- [ ] Create `src/components/TypeAnswerQuiz.tsx`
- [ ] Display Dutch word, user types English translation
- [ ] Submit with Enter key or Submit button
- [ ] Show correct/incorrect feedback with the right answer
- [ ] Case-insensitive comparison, trim whitespace
- [ ] Props: `word`, `onAnswer(correct: boolean)`
- [ ] Typecheck passes
- [ ] Verify type-answer works in browser

---

### US-013: Build Quiz page with mode selection
**Description:** As a user, I want to choose quiz modes and configure quiz length.

**Acceptance Criteria:**
- [ ] Create `/app/quiz/page.tsx`
- [ ] Mode selection: Multiple Choice or Type Answer
- [ ] Quiz length selector: 5, 10, 15, 20 questions
- [ ] "Start Quiz" button begins quiz session
- [ ] Store selected mode and show appropriate component
- [ ] Typecheck passes
- [ ] Verify mode selection works in browser

---

### US-014: Implement quiz session flow and scoring
**Description:** As a user, I want to complete a full quiz and see my score.

**Acceptance Criteria:**
- [ ] Track current question number and score during quiz
- [ ] Progress indicator showing "Question X of Y"
- [ ] After each answer, automatically advance to next question (1s delay)
- [ ] After last question, show results: score, percentage, time taken
- [ ] Save quiz result to quizHistory table
- [ ] "Try Again" and "Back to Home" buttons
- [ ] Typecheck passes
- [ ] Verify full quiz flow works in browser

---

### Phase 4: Word Management

---

### US-015: Build Word List page with search and filtering
**Description:** As a user, I want to browse all vocabulary so I can see what words are available.

**Acceptance Criteria:**
- [ ] Create `/app/words/page.tsx`
- [ ] Display scrollable list of all words (Dutch - English)
- [ ] Search input filters words by Dutch or English text
- [ ] Category filter dropdown: All, Common Words, Food & Drink, Travel, Numbers, Greetings
- [ ] Show word count for current filter
- [ ] Typecheck passes
- [ ] Verify search and filter work in browser

---

### US-016: Create Word Detail modal/page
**Description:** As a user, I want to see details about a word including my learning progress.

**Acceptance Criteria:**
- [ ] Click on word in list opens detail view (modal or `/app/words/[id]/page.tsx`)
- [ ] Show: Dutch word, English translation, category
- [ ] Show progress: ease factor, interval, next review date, times reviewed
- [ ] Show accuracy: correct/incorrect ratio from review history
- [ ] "Delete" button for custom words only (with confirmation)
- [ ] Typecheck passes
- [ ] Verify word detail displays correctly in browser

---

### US-017: Build Add Word form
**Description:** As a user, I want to add my own vocabulary so I can learn words relevant to me.

**Acceptance Criteria:**
- [ ] Create `/app/words/add/page.tsx` or modal accessible from word list
- [ ] Form fields: Dutch word (required), English translation (required), Category (dropdown)
- [ ] Validate: both fields required, check for duplicate Dutch word
- [ ] On submit, save to database with isCustom=true
- [ ] Show success message and clear form / redirect to word list
- [ ] Typecheck passes
- [ ] Verify adding custom word works in browser

---

### Phase 5: Audio & Pronunciation

---

### US-018: Create audio playback service using Web Audio API
**Description:** As a developer, I need audio playback capabilities for pronunciation features.

**Acceptance Criteria:**
- [ ] Create `src/lib/services/audio.ts`
- [ ] Implement `playAudio(url: string)` function
- [ ] Implement `stopAudio()` function
- [ ] Handle audio loading states and errors
- [ ] Support both blob URLs and remote URLs
- [ ] Typecheck passes

---

### US-019: Create microphone recording component
**Description:** As a user, I want to record my pronunciation so it can be scored.

**Acceptance Criteria:**
- [ ] Create `src/components/AudioRecorder.tsx`
- [ ] Request microphone permission on first use
- [ ] Record button starts recording, shows recording indicator
- [ ] Stop button ends recording
- [ ] Display recording duration while recording
- [ ] Return audio blob on completion via `onRecordingComplete(blob)` prop
- [ ] Typecheck passes
- [ ] Verify recording works in browser (test with actual microphone)

---

### US-020: Implement pronunciation scoring service
**Description:** As a developer, I need to score pronunciation using speech-to-text comparison.

**Acceptance Criteria:**
- [ ] Create `src/lib/services/pronunciationScoring.ts`
- [ ] Implement `scorePronunciation(audioBlob, expectedWord)` function
- [ ] Use Web Speech API (SpeechRecognition) to transcribe audio
- [ ] Compare transcription to expected Dutch word
- [ ] Return score (0-100) and feedback level (excellent/good/fair/poor)
- [ ] Handle cases where speech is not recognized
- [ ] Typecheck passes

---

### US-021: Build Pronunciation Practice page
**Description:** As a user, I want to practice pronouncing Dutch words and get feedback.

**Acceptance Criteria:**
- [ ] Create `/app/pronunciation/page.tsx`
- [ ] Category filter to select words to practice
- [ ] Display current word in large text
- [ ] Show AudioRecorder component
- [ ] After recording, display score and feedback
- [ ] Save score to pronunciationScores table
- [ ] "Next Word" button advances to next word
- [ ] Typecheck passes
- [ ] Verify pronunciation flow works in browser

---

### US-022: Display pronunciation score history on practice page
**Description:** As a user, I want to see my past pronunciation attempts so I can track improvement.

**Acceptance Criteria:**
- [ ] Show last 5 attempts for current word below the recorder
- [ ] Display: date, score, feedback level for each attempt
- [ ] Visual indicator (color) based on score range
- [ ] "No attempts yet" message if no history
- [ ] Typecheck passes
- [ ] Verify history displays correctly in browser

---

### Phase 6: Audio Library & Transcription

---

### US-023: Build Audio Library page
**Description:** As a user, I want to see all my uploaded audio files in one place.

**Acceptance Criteria:**
- [ ] Create `/app/audio/page.tsx`
- [ ] List all recordings from database
- [ ] Show: title, duration, upload date, transcription status
- [ ] Click on item navigates to detail/transcript view
- [ ] "Upload Audio" button links to upload page
- [ ] Empty state message when no recordings
- [ ] Typecheck passes
- [ ] Verify audio list displays in browser

---

### US-024: Create Audio Upload page with file picker
**Description:** As a user, I want to upload audio files so I can extract vocabulary from them.

**Acceptance Criteria:**
- [ ] Create `/app/audio/upload/page.tsx`
- [ ] File input accepting audio files (mp3, m4a, wav, aac)
- [ ] Form fields: Title (required), Description (optional)
- [ ] Display selected file name and duration
- [ ] Validate file type and reasonable size limit (50MB)
- [ ] Save file to IndexedDB as blob, create recording entry
- [ ] Redirect to audio library on success
- [ ] Typecheck passes
- [ ] Verify file upload works in browser

---

### US-025: Implement audio transcription service
**Description:** As a developer, I need to transcribe uploaded audio files to extract text.

**Acceptance Criteria:**
- [ ] Create `src/lib/services/transcription.ts`
- [ ] Implement `transcribeAudio(audioBlob)` function
- [ ] Use Web Speech API or prepare interface for Google Cloud Speech API
- [ ] Return transcription with timestamps if available
- [ ] Handle errors gracefully with user-friendly messages
- [ ] Typecheck passes

---

### US-026: Build Transcript Viewer page
**Description:** As a user, I want to view transcriptions of my audio files.

**Acceptance Criteria:**
- [ ] Create `/app/audio/[id]/page.tsx`
- [ ] Display audio title and metadata at top
- [ ] Show full transcript text
- [ ] If segments available, show timestamped segments
- [ ] "Extract Vocabulary" button (placeholder for US-028)
- [ ] Back button to audio library
- [ ] Typecheck passes
- [ ] Verify transcript displays in browser

---

### US-027: Add word highlighting to transcript viewer
**Description:** As a user, I want known words highlighted so I can see my progress in context.

**Acceptance Criteria:**
- [ ] Create `src/lib/services/wordHighlighting.ts`
- [ ] Implement `highlightWords(text, knownWords)` returning marked-up text
- [ ] In transcript viewer, highlight known Dutch words in green
- [ ] Unknown words remain unstyled or slightly emphasized
- [ ] Click on unknown word shows option to add to vocabulary
- [ ] Typecheck passes
- [ ] Verify highlighting works in browser

---

### US-028: Implement vocabulary extraction from transcripts
**Description:** As a user, I want to extract unknown words from transcripts to learn them.

**Acceptance Criteria:**
- [ ] Add "Extract Vocabulary" button to transcript viewer
- [ ] Identify Dutch words in transcript not in user's word list
- [ ] Show list of extracted words with checkboxes
- [ ] User can select which words to add
- [ ] "Add Selected" adds words to database (needs translation - placeholder or manual entry)
- [ ] Typecheck passes
- [ ] Verify extraction flow works in browser

---

### Phase 7: Statistics & Settings

---

### US-029: Build Statistics dashboard page
**Description:** As a user, I want detailed statistics so I can track my learning progress.

**Acceptance Criteria:**
- [ ] Create `/app/stats/page.tsx`
- [ ] Display key metrics: Total Words, Words Learned, Words in Progress, Mastered Words
- [ ] Show overall accuracy percentage from review history
- [ ] Display current streak (consecutive days with reviews)
- [ ] Typecheck passes
- [ ] Verify stats display correctly in browser

---

### US-030: Add category breakdown to statistics
**Description:** As a user, I want to see my progress by category.

**Acceptance Criteria:**
- [ ] Show accuracy percentage per category (Common Words, Food & Drink, etc.)
- [ ] Visual bar or progress indicator for each category
- [ ] Show word count per category (learned / total)
- [ ] Typecheck passes
- [ ] Verify category breakdown displays in browser

---

### US-031: Add pronunciation statistics to dashboard
**Description:** As a user, I want to see my pronunciation performance over time.

**Acceptance Criteria:**
- [ ] Add pronunciation section to stats page
- [ ] Show: average score, attempts count, improvement trend
- [ ] Display score distribution (excellent/good/fair/poor counts)
- [ ] Typecheck passes
- [ ] Verify pronunciation stats display in browser

---

### US-032: Build Settings page
**Description:** As a user, I want to configure app preferences.

**Acceptance Criteria:**
- [ ] Create `/app/settings/page.tsx`
- [ ] Setting: Default quiz length (5/10/15/20)
- [ ] Setting: Daily reminder toggle (placeholder - no actual notifications yet)
- [ ] Setting: Theme (Light/Dark) with toggle
- [ ] Save settings to localStorage or IndexedDB
- [ ] Settings persist across page reloads
- [ ] Typecheck passes
- [ ] Verify settings save and load correctly in browser

---

### US-033: Implement dark mode theme
**Description:** As a user, I want dark mode so I can study comfortably at night.

**Acceptance Criteria:**
- [ ] Configure Tailwind dark mode (class strategy)
- [ ] Update layout to apply dark class based on setting
- [ ] Ensure all components have dark mode variants
- [ ] Smooth transition when toggling theme
- [ ] Persist preference in settings
- [ ] Typecheck passes
- [ ] Verify dark mode works across all pages in browser

---

### Phase 8: Polish & PWA

---

### US-034: Add loading states and error boundaries
**Description:** As a user, I want visual feedback during loading so I know the app is working.

**Acceptance Criteria:**
- [ ] Create reusable Loading spinner component
- [ ] Add loading states to pages that fetch data
- [ ] Create error boundary component for graceful error handling
- [ ] Show user-friendly error messages with retry options
- [ ] Typecheck passes
- [ ] Verify loading states appear during data fetches in browser

---

### US-035: Implement responsive design polish
**Description:** As a user, I want the app to look good on all screen sizes.

**Acceptance Criteria:**
- [ ] Review all pages at mobile (375px), tablet (768px), desktop (1280px) widths
- [ ] Fix any layout issues or overflow problems
- [ ] Ensure touch targets are at least 44px on mobile
- [ ] Test navigation works smoothly at all sizes
- [ ] Typecheck passes
- [ ] Verify responsive design works in browser at all breakpoints

---

### US-036: Configure PWA with service worker
**Description:** As a user, I want the app to work offline and be installable.

**Acceptance Criteria:**
- [ ] Install next-pwa package
- [ ] Configure service worker for offline caching
- [ ] Create manifest.json with app name, icons, theme color
- [ ] Add appropriate meta tags for PWA
- [ ] App is installable on mobile browsers
- [ ] Core features work offline (learning, quiz with cached words)
- [ ] Typecheck passes
- [ ] Verify PWA installation works in browser

---

### US-037: Add app icons and splash screen
**Description:** As a user, I want proper branding when I install the app.

**Acceptance Criteria:**
- [ ] Create app icons at required sizes (192x192, 512x512)
- [ ] Configure icons in manifest.json
- [ ] Set appropriate theme and background colors
- [ ] Add apple-touch-icon for iOS
- [ ] Typecheck passes
- [ ] Verify icons appear correctly when installing PWA

---

### US-038: Final cleanup and remove React Native codebase
**Description:** As a developer, I want to clean up the project structure after successful web conversion.

**Acceptance Criteria:**
- [ ] Verify all features work correctly in web app
- [ ] Move web app from `web/` subdirectory to root (or restructure as preferred)
- [ ] Remove React Native / Expo files and dependencies
- [ ] Update README.md with new setup instructions
- [ ] Update package.json scripts for web-only development
- [ ] Typecheck passes
- [ ] Verify final app runs correctly in browser

---

## Non-Goals

- **No user accounts or cloud sync in this phase** - Will be added in a future iteration
- **No social features** - No leaderboards, sharing, or multiplayer
- **No text-to-speech for Dutch words** - May add later with external API
- **No gamification beyond streaks** - No badges, achievements, or XP system
- **No spaced repetition algorithm changes** - Keep existing SM-2 implementation
- **No new vocabulary content** - Migrate existing word lists only
- **No mobile app maintenance** - Replacing entirely with web app

## Technical Considerations

### Framework & Libraries
- **Next.js 14+** with App Router for routing and server components
- **Tailwind CSS** for styling (migrate from NativeWind)
- **shadcn/ui** for accessible UI components (replace Gluestack)
- **Dexie.js** for IndexedDB wrapper (replace SQLite)
- **Lucide React** for icons (same as mobile)

### Data Migration Path
- IndexedDB schema mirrors SQLite schema for future cloud migration
- All IDs should be UUIDs to support eventual sync
- Timestamps stored as ISO strings for portability

### Browser APIs
- **MediaRecorder API** for audio recording (replaces Expo AV)
- **Web Speech API** for pronunciation recognition
- **IndexedDB** for persistent storage
- **Service Worker** for offline support (PWA)

### Component Migration
| React Native | Web Equivalent |
|--------------|----------------|
| View | div |
| Text | p, span, h1-h6 |
| TouchableOpacity | button |
| ScrollView | div with overflow |
| TextInput | input |
| FlatList | map with virtualization lib if needed |
| Animated (Reanimated) | CSS transitions/animations or Framer Motion |

### Potential Challenges
- Web Speech API Dutch support varies by browser (Chrome best)
- IndexedDB storage limits (~50MB typical, can request more)
- Service worker caching strategy for audio blobs
