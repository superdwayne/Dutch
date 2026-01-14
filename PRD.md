# PRD: Dutch Vocabulary Learning App

## Introduction

A mobile application to help English speakers learn Dutch vocabulary through multiple learning methods including flashcards, spaced repetition, quizzes, and audio-based learning. The app provides preset vocabulary organized by categories, custom word addition, pronunciation practice with AI-powered feedback, and the ability to upload external audio (podcasts, lessons) for transcription and vocabulary extraction. Detailed statistics track learning progress across all activities.

## Goals

- Enable effective Dutch vocabulary acquisition through varied learning methods
- Provide structured vocabulary via themed categories (common words, food, travel, etc.)
- Allow users to add and learn custom vocabulary
- Implement spaced repetition algorithm for optimal memory retention
- Deliver detailed progress statistics (accuracy, weak areas, time spent)
- Enable pronunciation practice with AI-powered scoring and feedback
- Support external audio upload with automatic transcription
- Auto-extract new vocabulary from transcripts with known/unknown word highlighting
- Create an intuitive mobile experience for iOS and Android

## User Stories

### US-001: Set up React Native project structure
**Description:** As a developer, I need a properly configured React Native project so I can build the mobile app.

**Acceptance Criteria:**
- [x] Initialize Expo React Native project with TypeScript
- [x] Install and configure gluestack-ui component library
- [x] Install and configure NativeWind (Tailwind CSS)
- [x] Install Lucide React Native for icons
- [x] Install React Native Reanimated for animations
- [x] Configure React Navigation with bottom tabs
- [x] Set up folder structure (screens, components, services, hooks, types, constants)
- [x] Configure dark mode theming support
- [x] Typecheck passes

### US-002: Create database schema for words
**Description:** As a developer, I need to store vocabulary words so they persist on the device.

**Acceptance Criteria:**
- [x] Set up local database (SQLite via expo-sqlite or similar)
- [x] Create words table: id, dutch, english, category, is_custom, created_at
- [x] Create migration/initialization script
- [x] Typecheck passes

### US-003: Create database schema for learning progress
**Description:** As a developer, I need to track learning data per word for spaced repetition and statistics.

**Acceptance Criteria:**
- [x] Create progress table: id, word_id, ease_factor, interval, next_review_date, repetitions, last_reviewed
- [x] Create review_history table: id, word_id, correct, response_time_ms, reviewed_at
- [x] Typecheck passes

### US-004: Seed preset Dutch vocabulary by category
**Description:** As a user, I want preset vocabulary so I can start learning immediately without adding words manually.

**Acceptance Criteria:**
- [x] Add "Common Words" category (50 most frequent words)
- [x] Add "Food & Drink" category (30 words)
- [x] Add "Travel" category (30 words)
- [x] Add "Numbers" category (20 words)
- [x] Add "Greetings & Phrases" category (20 words)
- [x] Seed data loads on first app launch
- [x] Typecheck passes

### US-005: Create home screen with navigation
**Description:** As a user, I want a home screen so I can access different learning modes and features.

**Acceptance Criteria:**
- [x] Home screen displays app title and welcome message
- [x] Navigation buttons: Learn, Quiz, Word List, Audio, Statistics
- [x] Shows daily streak counter
- [x] Shows words due for review count
- [x] Typecheck passes
- [x] Verify changes work on device/simulator

### US-006: Build word list screen with category filter
**Description:** As a user, I want to browse all vocabulary words filtered by category.

**Acceptance Criteria:**
- [x] Display scrollable list of words (Dutch + English)
- [x] Category filter dropdown (All, Common Words, Food, Travel, etc.)
- [x] Visual indicator for custom words
- [x] Search bar to filter words by text
- [x] Typecheck passes
- [x] Verify changes work on device/simulator

### US-007: Implement add custom word screen
**Description:** As a user, I want to add my own Dutch words so I can learn vocabulary relevant to me.

**Acceptance Criteria:**
- [x] Form with Dutch word input field
- [x] English translation input field
- [x] Category selector (existing categories + "Custom")
- [x] Save button adds word to database with is_custom=true
- [x] Validation: both fields required, no duplicates
- [x] Typecheck passes
- [x] Verify changes work on device/simulator

### US-008: Build flashcard component
**Description:** As a user, I want flashcards so I can practice word recognition by revealing translations.

**Acceptance Criteria:**
- [x] Card displays Dutch word on front
- [x] Tap to flip and reveal English translation
- [x] Smooth flip animation
- [x] Shows category label on card
- [x] Typecheck passes
- [x] Verify changes work on device/simulator

### US-009: Implement flashcard learning session
**Description:** As a user, I want to study flashcards in a session so I can review multiple words.

**Acceptance Criteria:**
- [x] Learn screen shows flashcard component
- [x] "Know it" and "Still learning" buttons after reveal
- [x] Progress indicator (e.g., 5/20 cards)
- [x] Session pulls words due for review first, then random
- [x] Records response to review_history table
- [x] Typecheck passes
- [x] Verify changes work on device/simulator

### US-010: Implement spaced repetition algorithm (SM-2)
**Description:** As a user, I want smart scheduling so words I struggle with appear more often.

**Acceptance Criteria:**
- [x] Implement SM-2 algorithm for calculating next review date
- [x] Update ease_factor based on response quality (0-5 scale)
- [x] "Know it" = quality 4-5, "Still learning" = quality 1-2
- [x] Calculate and store next_review_date in progress table
- [x] New words start with interval=1 day, ease_factor=2.5
- [x] Typecheck passes

### US-011: Build multiple choice quiz component
**Description:** As a user, I want quizzes so I can test my knowledge with multiple choice questions.

**Acceptance Criteria:**
- [ ] Display Dutch word as question
- [ ] Show 4 answer options (1 correct + 3 random distractors)
- [ ] Highlight correct/incorrect on selection
- [ ] Distractors pulled from same category when possible
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-012: Build type-the-answer quiz component
**Description:** As a user, I want to type translations so I can practice active recall.

**Acceptance Criteria:**
- [ ] Display Dutch word as prompt
- [ ] Text input for typing English translation
- [ ] Submit button to check answer
- [ ] Case-insensitive comparison
- [ ] Show correct answer if wrong
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-013: Implement quiz session screen
**Description:** As a user, I want a quiz session so I can test myself on multiple words.

**Acceptance Criteria:**
- [ ] Quiz screen with mode toggle (Multiple Choice / Type Answer)
- [ ] 10 questions per session (configurable)
- [ ] Progress bar showing current question
- [ ] Records each answer to review_history
- [ ] Updates spaced repetition data based on correct/incorrect
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-014: Build quiz results screen
**Description:** As a user, I want to see my quiz results so I know how well I performed.

**Acceptance Criteria:**
- [ ] Display score (e.g., 8/10 correct)
- [ ] Percentage and performance message
- [ ] List of incorrect answers with correct translations
- [ ] "Try Again" and "Back to Home" buttons
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-015: Create statistics dashboard screen
**Description:** As a user, I want detailed statistics so I can track my learning progress over time.

**Acceptance Criteria:**
- [ ] Total words learned count (reviewed at least once with success)
- [ ] Overall accuracy percentage
- [ ] Current streak (consecutive days with reviews)
- [ ] Words due for review today
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-016: Add accuracy breakdown by category
**Description:** As a user, I want to see accuracy per category so I know my weak areas.

**Acceptance Criteria:**
- [ ] List each category with accuracy percentage
- [ ] Visual bar showing relative performance
- [ ] Sort by lowest accuracy (weak areas first)
- [ ] Tap category to filter word list to that category
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-017: Add time-based statistics
**Description:** As a user, I want to see time spent learning so I can track my study habits.

**Acceptance Criteria:**
- [ ] Total time spent in app (calculated from review_history)
- [ ] Average session duration
- [ ] Words reviewed today/this week/this month
- [ ] Simple line chart showing reviews per day (last 7 days)
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-018: Implement word detail/edit screen
**Description:** As a user, I want to view and edit word details so I can correct mistakes or add notes.

**Acceptance Criteria:**
- [ ] Tap word in list to open detail screen
- [ ] Display Dutch, English, category, custom flag
- [ ] Show learning stats for this word (times reviewed, accuracy)
- [ ] Edit button for custom words only
- [ ] Delete button for custom words only
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-019: Add daily reminder notifications
**Description:** As a user, I want reminders so I don't forget to practice daily.

**Acceptance Criteria:**
- [ ] Settings option to enable/disable daily reminder
- [ ] Time picker to set reminder time
- [ ] Push notification: "You have X words to review today!"
- [ ] Notification only fires if words are due
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-020: Create settings screen
**Description:** As a user, I want settings so I can customize my learning experience.

**Acceptance Criteria:**
- [ ] Daily reminder toggle and time setting
- [ ] Quiz length setting (5, 10, 15, 20 questions)
- [ ] Reset progress button (with confirmation)
- [ ] App version display
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

---

## Audio & Pronunciation Features

### US-021: Create database schema for audio recordings
**Description:** As a developer, I need to store audio recordings and transcripts so they persist on the device.

**Acceptance Criteria:**
- [ ] Create recordings table: id, file_path, duration_ms, type (pronunciation|external), word_id (nullable), created_at
- [ ] Create transcripts table: id, recording_id, full_text, language, created_at
- [ ] Create pronunciation_scores table: id, recording_id, word_id, score (0-100), feedback_json, created_at
- [ ] Typecheck passes

### US-022: Build audio hub screen
**Description:** As a user, I want a central place to access all audio features.

**Acceptance Criteria:**
- [ ] Audio screen with two main sections: "Pronunciation Practice" and "Audio Library"
- [ ] Pronunciation section shows words available for practice
- [ ] Audio Library section shows uploaded audio files
- [ ] Navigation to recording and upload screens
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-023: Implement pronunciation recording component
**Description:** As a user, I want to record myself saying Dutch words so I can practice pronunciation.

**Acceptance Criteria:**
- [ ] Microphone button to start/stop recording
- [ ] Visual recording indicator (waveform or pulsing icon)
- [ ] Maximum recording duration of 10 seconds
- [ ] Playback button to hear my recording
- [ ] Save recording to local storage
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-024: Build pronunciation practice screen
**Description:** As a user, I want a dedicated screen to practice pronouncing words from my word list.

**Acceptance Criteria:**
- [ ] Display Dutch word to pronounce
- [ ] Show English translation for context
- [ ] Recording component integrated
- [ ] "Next word" button to move to another word
- [ ] Option to filter by category
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-025: Integrate speech-to-text API for pronunciation
**Description:** As a developer, I need to convert user recordings to text for comparison.

**Acceptance Criteria:**
- [ ] Integrate speech recognition API (Google Cloud Speech or Azure Speech)
- [ ] Configure for Dutch language (nl-NL)
- [ ] Service function that takes audio file and returns transcribed text
- [ ] Handle API errors gracefully with user feedback
- [ ] Typecheck passes

### US-026: Implement AI pronunciation scoring
**Description:** As a user, I want AI feedback on my pronunciation so I know how to improve.

**Acceptance Criteria:**
- [ ] Compare transcribed text with target Dutch word
- [ ] Calculate pronunciation score (0-100) based on accuracy
- [ ] Generate feedback: "Perfect!", "Good - minor issues", "Try again - [specific issue]"
- [ ] Display score with visual indicator (color-coded)
- [ ] Save score to pronunciation_scores table
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-027: Add pronunciation history to word detail
**Description:** As a user, I want to see my pronunciation history for each word.

**Acceptance Criteria:**
- [ ] Word detail screen shows pronunciation section
- [ ] List of past attempts with scores and dates
- [ ] Playback button for each saved recording
- [ ] Average pronunciation score for the word
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-028: Build audio file upload screen
**Description:** As a user, I want to upload external audio files (podcasts, lessons) so I can learn from them.

**Acceptance Criteria:**
- [ ] File picker supporting common audio formats (mp3, m4a, wav)
- [ ] Show file name and duration after selection
- [ ] Optional title/description input
- [ ] Upload button saves file to local storage
- [ ] Progress indicator during file processing
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-029: Integrate transcription API for external audio
**Description:** As a developer, I need to transcribe uploaded audio files to text.

**Acceptance Criteria:**
- [ ] Integrate transcription API (Google Cloud Speech-to-Text or Whisper)
- [ ] Support Dutch language transcription
- [ ] Handle longer audio files (up to 30 minutes)
- [ ] Return timestamped transcript segments
- [ ] Save transcript to transcripts table
- [ ] Typecheck passes

### US-030: Build transcript viewer screen
**Description:** As a user, I want to view transcripts so I can read along with the audio.

**Acceptance Criteria:**
- [ ] Display full transcript text with timestamps
- [ ] Audio player controls (play, pause, seek)
- [ ] Highlight current segment during playback
- [ ] Tap segment to jump to that point in audio
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-031: Implement word highlighting in transcripts
**Description:** As a user, I want to see which words I know vs. don't know in transcripts.

**Acceptance Criteria:**
- [ ] Parse transcript into individual words
- [ ] Cross-reference with user's word list
- [ ] Highlight known words in green
- [ ] Highlight unknown words in orange/yellow
- [ ] Show percentage of known words in transcript
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-032: Auto-extract vocabulary from transcripts
**Description:** As a user, I want to automatically add new words from transcripts to my word list.

**Acceptance Criteria:**
- [ ] "Extract New Words" button on transcript screen
- [ ] List unknown words with frequency count
- [ ] Auto-fetch English translations via translation API
- [ ] Checkboxes to select which words to add
- [ ] "Add Selected" saves words with category "From Audio"
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-033: Integrate translation API for vocabulary extraction
**Description:** As a developer, I need to auto-translate Dutch words to English for vocabulary extraction.

**Acceptance Criteria:**
- [ ] Integrate translation API (Google Translate or DeepL)
- [ ] Batch translation support (multiple words at once)
- [ ] Dutch to English translation
- [ ] Cache translations to reduce API calls
- [ ] Typecheck passes

### US-034: Build audio library management screen
**Description:** As a user, I want to manage my uploaded audio files.

**Acceptance Criteria:**
- [ ] List all uploaded audio files with titles and durations
- [ ] Show transcription status (pending, complete, failed)
- [ ] Tap to open transcript viewer
- [ ] Delete button with confirmation
- [ ] Sort by date added
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

### US-035: Add pronunciation statistics to dashboard
**Description:** As a user, I want to see my pronunciation progress in statistics.

**Acceptance Criteria:**
- [ ] Average pronunciation score across all words
- [ ] Number of words practiced with pronunciation
- [ ] Improvement trend (compare recent vs. older scores)
- [ ] List of words needing pronunciation practice (low scores)
- [ ] Typecheck passes
- [ ] Verify changes work on device/simulator

## Non-Goals

- No real-time conversation practice with AI
- No sentence/grammar learning (vocabulary only)
- No social features or leaderboards
- No cloud sync or accounts (local storage only for v1)
- No Dutch-to-English reverse mode (future enhancement)
- No offline dictionary lookup
- No handwriting/drawing practice
- No video content support
- No live speech recognition during conversations

## Technical Considerations

- **Framework:** React Native with TypeScript for cross-platform iOS/Android
- **UI Library:** gluestack-ui (shadcn-inspired components for React Native)
- **Styling:** NativeWind (Tailwind CSS for React Native) for utility classes
- **Icons:** Lucide React Native (consistent with shadcn ecosystem)
- **Animations:** React Native Reanimated for smooth, performant animations
- **Database:** SQLite (expo-sqlite) for local persistent storage
- **Navigation:** React Navigation for screen routing
- **State Management:** Zustand for global state (lightweight, TypeScript-friendly)
- **Notifications:** expo-notifications for push reminders
- **Spaced Repetition:** SM-2 algorithm implementation
- **Charts:** victory-native for statistics visualizations
- **Testing:** Jest for unit tests, React Native Testing Library for components
- **Audio Recording:** expo-av for recording and playback
- **File Picking:** expo-document-picker for audio file uploads
- **Speech Recognition:** Google Cloud Speech-to-Text API or Azure Speech Services
- **Transcription:** OpenAI Whisper API or Google Cloud Speech-to-Text (long audio)
- **Translation:** Google Cloud Translation API or DeepL API
- **API Keys:** Secure storage via expo-secure-store for API credentials

## UX Design Principles

### Visual Design
- **Clean, minimal interface** - Focus on content, not chrome
- **Consistent spacing** - Use 4px/8px grid system via Tailwind
- **Typography hierarchy** - Clear distinction between headings, body, labels
- **Color palette** - Primary brand color + semantic colors (success/error/warning)
- **Dark mode support** - Full dark theme using gluestack theming

### Interaction Design
- **Haptic feedback** - Subtle vibrations on key interactions (correct/incorrect answers)
- **Micro-animations** - Card flips, progress updates, score reveals
- **Gesture support** - Swipe to dismiss, pull to refresh where appropriate
- **Loading states** - Skeleton screens instead of spinners
- **Error handling** - Inline errors with clear recovery actions

### Accessibility
- **Screen reader support** - Proper labels and announcements
- **Touch targets** - Minimum 44x44pt for all interactive elements
- **Color contrast** - WCAG AA compliant contrast ratios
- **Reduced motion** - Respect system preferences
- **Font scaling** - Support dynamic type sizes

### Navigation Patterns
- **Bottom tab navigation** - Primary sections (Home, Learn, Quiz, Audio, Stats)
- **Stack navigation** - Drill-down screens push onto stack
- **Modal sheets** - Settings, word details, confirmations
- **Consistent back behavior** - Predictable navigation flow

### Feedback & Motivation
- **Immediate feedback** - Instant response to quiz answers
- **Progress indicators** - Clear sense of completion
- **Celebration moments** - Subtle animations for achievements
- **Streak preservation** - Gentle reminders, not guilt-inducing
