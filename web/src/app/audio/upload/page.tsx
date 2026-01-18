'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { addRecording } from '@/lib/services/database';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Upload, FileAudio, X, Clock, ArrowLeft, CheckCircle } from 'lucide-react';
import Link from 'next/link';

// Accepted audio file types
const ACCEPTED_AUDIO_TYPES = ['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/wav', 'audio/aac', 'audio/ogg', 'audio/webm'];
const ACCEPTED_EXTENSIONS = '.mp3,.m4a,.wav,.aac,.ogg,.webm,.mp4';
const MAX_FILE_SIZE_MB = 50;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export default function AudioUploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Handle file selection
  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);

    // Validate file type
    if (!ACCEPTED_AUDIO_TYPES.includes(file.type)) {
      setError(`Invalid file type. Please select an audio file (${ACCEPTED_EXTENSIONS})`);
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(`File too large. Maximum size is ${MAX_FILE_SIZE_MB}MB`);
      return;
    }

    setSelectedFile(file);

    // Auto-fill title from filename (without extension)
    const nameWithoutExtension = file.name.replace(/\.[^/.]+$/, '');
    if (!title) {
      setTitle(nameWithoutExtension);
    }

    // Get audio duration
    const audio = new Audio();
    audio.src = URL.createObjectURL(file);
    audio.addEventListener('loadedmetadata', () => {
      setDuration(Math.floor(audio.duration * 1000)); // Convert to milliseconds
      URL.revokeObjectURL(audio.src);
    });
    audio.addEventListener('error', () => {
      // Still allow the file, just can't get duration
      setDuration(0);
      URL.revokeObjectURL(audio.src);
    });
  }

  // Clear selected file
  function clearFile() {
    setSelectedFile(null);
    setDuration(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  // Format file size for display
  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  // Format duration from milliseconds to mm:ss
  function formatDuration(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  // Handle form submission
  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (!selectedFile) {
      setError('Please select an audio file');
      return;
    }

    if (!title.trim()) {
      setError('Please enter a title');
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      // Create a blob URL for storage reference
      // In a real app, you might want to store the blob directly in IndexedDB
      const blobUrl = URL.createObjectURL(selectedFile);

      await addRecording({
        filePath: blobUrl,
        audioBlob: selectedFile,
        durationMs: duration || 0,
        type: 'upload',
        title: title.trim(),
        description: description.trim() || undefined,
      });

      setIsSuccess(true);

      // Redirect to audio library after short delay
      setTimeout(() => {
        router.push('/audio');
      }, 1500);
    } catch (err) {
      console.error('Failed to save recording:', err);
      setError('Failed to save audio file. Please try again.');
      setIsUploading(false);
    }
  }

  if (isSuccess) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle className="h-16 w-16 mx-auto mb-4 text-green-500" />
            <h2 className="text-xl font-semibold mb-2">Upload Successful!</h2>
            <p className="text-gray-500">Redirecting to audio library...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/audio"
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Audio Library
        </Link>
        <h1 className="text-2xl font-bold mb-2">Upload Audio</h1>
        <p className="text-gray-600">Upload an audio file to extract Dutch vocabulary</p>
      </div>

      <form onSubmit={handleSubmit}>
        {/* File Upload Area */}
        <Card className="mb-6">
          <CardContent className="py-6">
            {!selectedFile ? (
              <label className="block cursor-pointer">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_EXTENSIONS}
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
                  <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p className="font-medium mb-2">Click to select an audio file</p>
                  <p className="text-sm text-gray-500">
                    MP3, M4A, WAV, AAC, OGG, WebM (max {MAX_FILE_SIZE_MB}MB)
                  </p>
                </div>
              </label>
            ) : (
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <FileAudio className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{selectedFile.name}</p>
                  <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                    <span>{formatFileSize(selectedFile.size)}</span>
                    {duration !== null && duration > 0 && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDuration(duration)}
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearFile}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Title Field */}
        <div className="mb-4">
          <label htmlFor="title" className="block text-sm font-medium mb-2">
            Title <span className="text-red-500">*</span>
          </label>
          <Input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter a title for this recording"
            required
          />
        </div>

        {/* Description Field */}
        <div className="mb-6">
          <label htmlFor="description" className="block text-sm font-medium mb-2">
            Description <span className="text-gray-400">(optional)</span>
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add notes about this recording..."
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary resize-none"
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-4">
          <Button
            type="submit"
            disabled={!selectedFile || !title.trim() || isUploading}
            className="flex-1"
          >
            {isUploading ? (
              <>
                <span className="animate-spin mr-2">⏳</span>
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Upload Audio
              </>
            )}
          </Button>
          <Button type="button" variant="outline" asChild>
            <Link href="/audio">Cancel</Link>
          </Button>
        </div>
      </form>
    </div>
  );
}
