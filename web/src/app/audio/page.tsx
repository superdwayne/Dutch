'use client';

import { useState, useEffect } from 'react';
import { getAllRecordings, getTranscriptForRecording } from '@/lib/services/database';
import { type Recording, type Transcript } from '@/lib/db';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Music, Upload, Clock, FileText, Calendar, ChevronRight } from 'lucide-react';
import Link from 'next/link';

interface RecordingWithTranscript extends Recording {
  transcript?: Transcript;
}

export default function AudioPage() {
  const [recordings, setRecordings] = useState<RecordingWithTranscript[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadRecordings() {
      const allRecordings = await getAllRecordings();

      // Fetch transcript status for each recording
      const recordingsWithTranscripts = await Promise.all(
        allRecordings.map(async (recording) => {
          const transcript = await getTranscriptForRecording(recording.id);
          return { ...recording, transcript };
        })
      );

      // Sort by creation date (newest first)
      recordingsWithTranscripts.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      setRecordings(recordingsWithTranscripts);
      setIsLoading(false);
    }

    loadRecordings();
  }, []);

  // Format duration from milliseconds to mm:ss
  function formatDuration(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  // Format date for display
  function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[50vh]">
        <p className="text-gray-500">Loading recordings...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-2">Audio Library</h1>
          <p className="text-gray-600">Manage your uploaded audio files</p>
        </div>
        <Button asChild>
          <Link href="/audio/upload">
            <Upload className="h-4 w-4 mr-2" />
            Upload Audio
          </Link>
        </Button>
      </div>

      {/* Recording Count */}
      <div className="mb-4 flex items-center gap-2 text-sm text-gray-600">
        <Music className="h-4 w-4" />
        <span>
          {recordings.length} {recordings.length === 1 ? 'recording' : 'recordings'}
        </span>
      </div>

      {/* Recording List */}
      {recordings.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Music className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500 mb-4">No recordings yet</p>
            <p className="text-gray-400 text-sm mb-6">
              Upload audio files to extract Dutch vocabulary from conversations and podcasts.
            </p>
            <Button asChild>
              <Link href="/audio/upload">
                <Upload className="h-4 w-4 mr-2" />
                Upload Your First Audio
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {recordings.map((recording) => (
            <Link key={recording.id} href={`/audio/${recording.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                <CardContent className="py-4 flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    {/* Icon */}
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Music className="h-5 w-5 text-primary" />
                    </div>

                    {/* Recording Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">{recording.title}</h3>
                      {recording.description && (
                        <p className="text-sm text-gray-500 truncate">{recording.description}</p>
                      )}

                      {/* Metadata Row */}
                      <div className="flex items-center gap-4 mt-1 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration(recording.durationMs)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(recording.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Transcription Status & Arrow */}
                  <div className="flex items-center gap-3 ml-4">
                    {recording.transcript ? (
                      <span className="text-xs px-2 py-1 bg-green-100 rounded-full text-green-700 flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        Transcribed
                      </span>
                    ) : (
                      <span className="text-xs px-2 py-1 bg-gray-100 rounded-full text-gray-500 flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        Not Transcribed
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
