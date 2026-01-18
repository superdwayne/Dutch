'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getRecordingById, getTranscriptForRecording, getAllWords, addWord, addTranscript } from '@/lib/services/database';
import { type Recording, type Transcript, type Word } from '@/lib/db';
import { generateHighlightedHTML, getUnknownWords, calculateComprehension } from '@/lib/services/wordHighlighting';
import { parseSegments, formatSegmentsWithTimestamps } from '@/lib/services/transcription';
import { playAudio, stopAudio } from '@/lib/services/audio';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Play, Pause, Clock, Calendar, FileText, Sparkles, Check, Plus, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function TranscriptViewerPage() {
  const params = useParams();
  const router = useRouter();
  const recordingId = params.id as string;

  const [recording, setRecording] = useState<Recording | null>(null);
  const [transcript, setTranscript] = useState<Transcript | null>(null);
  const [knownWords, setKnownWords] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showExtractModal, setShowExtractModal] = useState(false);
  const [unknownWords, setUnknownWords] = useState<string[]>([]);
  const [selectedWords, setSelectedWords] = useState<Set<string>>(new Set());
  const [isAddingWords, setIsAddingWords] = useState(false);
  const [wordToAdd, setWordToAdd] = useState<{ dutch: string; english: string } | null>(null);

  const loadData = useCallback(async () => {
    const rec = await getRecordingById(recordingId);
    if (!rec) {
      router.push('/audio');
      return;
    }
    setRecording(rec);

    const trans = await getTranscriptForRecording(recordingId);
    setTranscript(trans || null);

    // Load all known words for highlighting
    const allWords = await getAllWords();
    setKnownWords(allWords.map(w => w.dutch));

    // Get unknown words from transcript
    if (trans?.fullText) {
      const unknown = getUnknownWords(trans.fullText, allWords.map(w => w.dutch));
      setUnknownWords(unknown);
    }

    setIsLoading(false);
  }, [recordingId, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle audio playback
  async function handlePlayPause() {
    if (isPlaying) {
      stopAudio();
      setIsPlaying(false);
    } else if (recording?.audioBlob) {
      const url = URL.createObjectURL(recording.audioBlob);
      await playAudio(url);
      setIsPlaying(true);
      // Reset when audio ends
      setTimeout(() => setIsPlaying(false), recording.durationMs);
    }
  }

  // Format duration
  function formatDuration(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  // Format date
  function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  // Handle word click in transcript
  function handleWordClick(e: React.MouseEvent) {
    const target = e.target as HTMLElement;
    if (target.dataset.known === 'false' && target.dataset.word) {
      setWordToAdd({ dutch: target.dataset.word, english: '' });
    }
  }

  // Toggle word selection for extraction
  function toggleWordSelection(word: string) {
    const newSelected = new Set(selectedWords);
    if (newSelected.has(word)) {
      newSelected.delete(word);
    } else {
      newSelected.add(word);
    }
    setSelectedWords(newSelected);
  }

  // Add selected words to vocabulary
  async function handleAddSelectedWords() {
    if (selectedWords.size === 0) return;
    
    setIsAddingWords(true);
    
    for (const word of selectedWords) {
      await addWord({
        dutch: word,
        english: '', // User will need to add translation later
        category: 'Custom',
        isCustom: true,
      });
    }
    
    // Refresh data
    await loadData();
    setSelectedWords(new Set());
    setShowExtractModal(false);
    setIsAddingWords(false);
  }

  // Quick add single word
  async function handleQuickAddWord() {
    if (!wordToAdd?.dutch) return;
    
    await addWord({
      dutch: wordToAdd.dutch,
      english: wordToAdd.english || '(translation needed)',
      category: 'Custom',
      isCustom: true,
    });
    
    setWordToAdd(null);
    await loadData();
  }

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!recording) {
    return null;
  }

  const comprehension = transcript ? calculateComprehension(transcript.fullText, knownWords) : 0;
  const segments = transcript ? parseSegments(transcript.segmentsJson) : [];

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Back Button */}
      <Button variant="ghost" asChild className="mb-4">
        <Link href="/audio">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Audio Library
        </Link>
      </Button>

      {/* Recording Header */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>{recording.title}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePlayPause}
              disabled={!recording.audioBlob}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4 mr-2" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Play
                </>
              )}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recording.description && (
            <p className="text-gray-600 mb-4">{recording.description}</p>
          )}
          <div className="flex items-center gap-6 text-sm text-gray-500">
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {formatDuration(recording.durationMs)}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              {formatDate(recording.createdAt)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Transcript Section */}
      {transcript ? (
        <>
          {/* Comprehension Stats */}
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <span className="font-medium">Transcript</span>
              <span className="text-sm text-gray-500">
                ({comprehension}% understood)
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowExtractModal(true)}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Extract Vocabulary ({unknownWords.length} new words)
            </Button>
          </div>

          {/* Full Transcript */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              {segments.length > 0 ? (
                <div className="space-y-4">
                  {segments.map((segment, index) => (
                    <div key={index} className="flex gap-4">
                      {segment.startTime !== undefined && (
                        <span className="text-xs text-gray-400 font-mono w-12 flex-shrink-0">
                          {Math.floor(segment.startTime / 60)}:
                          {String(Math.floor(segment.startTime % 60)).padStart(2, '0')}
                        </span>
                      )}
                      <p
                        className="leading-relaxed"
                        dangerouslySetInnerHTML={{
                          __html: generateHighlightedHTML(segment.text, knownWords)
                        }}
                        onClick={handleWordClick}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <p
                  className="leading-relaxed whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{
                    __html: generateHighlightedHTML(transcript.fullText, knownWords)
                  }}
                  onClick={handleWordClick}
                />
              )}
            </CardContent>
          </Card>

          {/* Legend */}
          <div className="flex items-center gap-6 text-sm text-gray-500 mb-6">
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 bg-green-500 rounded-full"></span>
              Known words
            </span>
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 bg-orange-500 rounded-full"></span>
              Unknown words (click to add)
            </span>
          </div>
        </>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500 mb-2">No transcript available</p>
            <p className="text-gray-400 text-sm">
              Transcription is not yet available for this recording.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Extract Vocabulary Modal */}
      {showExtractModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md max-h-[80vh] flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Extract Vocabulary
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto">
              <p className="text-sm text-gray-600 mb-4">
                Select words to add to your vocabulary list. You can add translations later.
              </p>
              
              {unknownWords.length === 0 ? (
                <p className="text-center text-gray-500 py-8">
                  All words in this transcript are already in your vocabulary!
                </p>
              ) : (
                <div className="space-y-2">
                  {unknownWords.map((word) => (
                    <button
                      key={word}
                      onClick={() => toggleWordSelection(word)}
                      className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                        selectedWords.has(word)
                          ? 'bg-primary/10 border-primary'
                          : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <span className="flex items-center justify-between">
                        <span>{word}</span>
                        {selectedWords.has(word) && (
                          <Check className="h-4 w-4 text-primary" />
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
            <div className="p-4 border-t flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setShowExtractModal(false);
                  setSelectedWords(new Set());
                }}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleAddSelectedWords}
                disabled={selectedWords.size === 0 || isAddingWords}
              >
                {isAddingWords ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                Add {selectedWords.size} Words
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Quick Add Word Modal */}
      {wordToAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-sm">
            <CardHeader>
              <CardTitle>Add Word</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Dutch</label>
                  <input
                    type="text"
                    value={wordToAdd.dutch}
                    readOnly
                    className="mt-1 w-full px-3 py-2 border rounded-lg bg-gray-50"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">English Translation</label>
                  <input
                    type="text"
                    value={wordToAdd.english}
                    onChange={(e) => setWordToAdd({ ...wordToAdd, english: e.target.value })}
                    placeholder="Enter translation..."
                    className="mt-1 w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                    autoFocus
                  />
                </div>
              </div>
            </CardContent>
            <div className="p-4 border-t flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setWordToAdd(null)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleQuickAddWord}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Word
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
