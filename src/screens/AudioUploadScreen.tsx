import { useState } from 'react';
import {
  Box,
  Text,
  VStack,
  HStack,
  Heading,
  Pressable,
} from '@gluestack-ui/themed';
import {
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Upload, FileAudio, Clock, Trash2, Check, X } from 'lucide-react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Paths, File, Directory } from 'expo-file-system';
import { Audio } from 'expo-av';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { insertRecording } from '../services/database';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'AudioUpload'>;

interface SelectedFile {
  uri: string;
  name: string;
  size: number;
  mimeType: string;
  durationMs: number;
}

const SUPPORTED_MIME_TYPES = [
  'audio/mpeg', // mp3
  'audio/mp3',
  'audio/x-m4a', // m4a
  'audio/m4a',
  'audio/mp4',
  'audio/aac',
  'audio/wav', // wav
  'audio/wave',
  'audio/x-wav',
];

const SUPPORTED_EXTENSIONS = ['.mp3', '.m4a', '.wav', '.aac'];

export function AudioUploadScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const formatDuration = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getAudioDuration = async (uri: string): Promise<number> => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      const { sound, status } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: false }
      );

      let durationMs = 0;
      if (status.isLoaded && status.durationMillis) {
        durationMs = status.durationMillis;
      }

      await sound.unloadAsync();
      return durationMs;
    } catch (error) {
      console.error('Error getting audio duration:', error);
      return 0;
    }
  };

  const isValidAudioFile = (fileName: string, mimeType: string): boolean => {
    const lowerName = fileName.toLowerCase();
    const hasValidExtension = SUPPORTED_EXTENSIONS.some(ext =>
      lowerName.endsWith(ext)
    );
    const hasValidMime = SUPPORTED_MIME_TYPES.includes(mimeType);
    return hasValidExtension || hasValidMime;
  };

  const handleSelectFile = async () => {
    try {
      setIsLoading(true);
      setLoadingMessage('Selecting file...');

      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        setIsLoading(false);
        return;
      }

      const file = result.assets[0];

      // Validate file type
      if (!isValidAudioFile(file.name, file.mimeType || '')) {
        Alert.alert(
          'Unsupported Format',
          'Please select an MP3, M4A, or WAV audio file.',
          [{ text: 'OK' }]
        );
        setIsLoading(false);
        return;
      }

      setLoadingMessage('Reading audio duration...');

      // Get audio duration
      const durationMs = await getAudioDuration(file.uri);

      if (durationMs === 0) {
        Alert.alert(
          'Error',
          'Could not read audio file. Please try a different file.',
          [{ text: 'OK' }]
        );
        setIsLoading(false);
        return;
      }

      setSelectedFile({
        uri: file.uri,
        name: file.name,
        size: file.size || 0,
        mimeType: file.mimeType || 'audio/unknown',
        durationMs,
      });

      // Pre-fill title from filename (without extension)
      const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '');
      setTitle(nameWithoutExt);

      setIsLoading(false);
    } catch (error) {
      console.error('Error selecting file:', error);
      Alert.alert('Error', 'Failed to select file. Please try again.', [
        { text: 'OK' },
      ]);
      setIsLoading(false);
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setTitle('');
    setDescription('');
  };

  const handleSave = async () => {
    if (!selectedFile) return;

    try {
      setIsSaving(true);
      setLoadingMessage('Copying file...');

      // Create a permanent directory for audio files using new expo-file-system API
      const audioDir = new Directory(Paths.document, 'audio');
      if (!audioDir.exists) {
        audioDir.create();
      }

      // Generate unique filename
      const timestamp = Date.now();
      const extension = selectedFile.name.match(/\.[^/.]+$/)?.[0] || '.mp3';
      const newFileName = `external_${timestamp}${extension}`;

      // Create source and destination file references
      const sourceFile = new File(selectedFile.uri);
      const destinationFile = new File(audioDir, newFileName);

      // Copy file to permanent storage
      sourceFile.copy(destinationFile);

      const destinationUri = destinationFile.uri;

      setLoadingMessage('Saving to database...');

      // Insert recording into database
      await insertRecording({
        file_path: destinationUri,
        duration_ms: selectedFile.durationMs,
        type: 'external',
        word_id: null,
        title: title.trim() || null,
        description: description.trim() || null,
        original_filename: selectedFile.name,
      });

      setIsSaving(false);

      Alert.alert('Success', 'Audio file uploaded successfully!', [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error) {
      console.error('Error saving file:', error);
      setIsSaving(false);
      Alert.alert('Error', 'Failed to save audio file. Please try again.', [
        { text: 'OK' },
      ]);
    }
  };

  const isProcessing = isLoading || isSaving;

  return (
    <Box flex={1} backgroundColor="$coolGray100">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <VStack space="lg" padding="$4">
          {/* File Selection Area */}
          {!selectedFile ? (
            <Pressable
              onPress={handleSelectFile}
              disabled={isProcessing}
              style={({ pressed }) => [
                styles.uploadArea,
                pressed && styles.uploadAreaPressed,
              ]}
            >
              <VStack alignItems="center" space="md">
                {isLoading ? (
                  <>
                    <ActivityIndicator size="large" color="#4f46e5" />
                    <Text color="$coolGray600">{loadingMessage}</Text>
                  </>
                ) : (
                  <>
                    <Box
                      backgroundColor="$indigo100"
                      padding="$4"
                      borderRadius="$full"
                    >
                      <Upload size={48} color="#4f46e5" />
                    </Box>
                    <VStack alignItems="center" space="xs">
                      <Heading size="md" color="$coolGray800">
                        Select Audio File
                      </Heading>
                      <Text color="$coolGray500" textAlign="center">
                        Supported formats: MP3, M4A, WAV
                      </Text>
                    </VStack>
                  </>
                )}
              </VStack>
            </Pressable>
          ) : (
            <VStack space="lg">
              {/* Selected File Card */}
              <Box
                backgroundColor="$white"
                borderRadius="$xl"
                padding="$4"
                borderWidth={1}
                borderColor="$coolGray200"
              >
                <HStack justifyContent="space-between" alignItems="flex-start">
                  <HStack space="md" flex={1}>
                    <Box
                      backgroundColor="$indigo100"
                      padding="$3"
                      borderRadius="$lg"
                    >
                      <FileAudio size={24} color="#4f46e5" />
                    </Box>
                    <VStack flex={1} space="xs">
                      <Text
                        fontWeight="$semibold"
                        color="$coolGray900"
                        numberOfLines={2}
                      >
                        {selectedFile.name}
                      </Text>
                      <HStack space="md" alignItems="center">
                        <HStack space="xs" alignItems="center">
                          <Clock size={14} color="#6b7280" />
                          <Text fontSize="$sm" color="$coolGray600">
                            {formatDuration(selectedFile.durationMs)}
                          </Text>
                        </HStack>
                        <Text fontSize="$sm" color="$coolGray400">
                          |
                        </Text>
                        <Text fontSize="$sm" color="$coolGray600">
                          {formatFileSize(selectedFile.size)}
                        </Text>
                      </HStack>
                    </VStack>
                  </HStack>
                  <Pressable
                    onPress={handleClearFile}
                    disabled={isProcessing}
                    style={({ pressed }) => [
                      styles.clearButton,
                      pressed && styles.clearButtonPressed,
                    ]}
                  >
                    <Trash2 size={20} color="#ef4444" />
                  </Pressable>
                </HStack>
              </Box>

              {/* Title Input */}
              <VStack space="xs">
                <Text fontWeight="$medium" color="$coolGray700">
                  Title (optional)
                </Text>
                <TextInput
                  style={styles.textInput}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Enter a title for this audio"
                  placeholderTextColor="#9ca3af"
                  editable={!isProcessing}
                />
              </VStack>

              {/* Description Input */}
              <VStack space="xs">
                <Text fontWeight="$medium" color="$coolGray700">
                  Description (optional)
                </Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Add notes about this audio..."
                  placeholderTextColor="#9ca3af"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  editable={!isProcessing}
                />
              </VStack>

              {/* Action Buttons */}
              <VStack space="sm" marginTop="$4">
                <Pressable
                  onPress={handleSave}
                  disabled={isProcessing}
                  style={({ pressed }) => [
                    styles.saveButton,
                    pressed && styles.saveButtonPressed,
                    isProcessing && styles.buttonDisabled,
                  ]}
                >
                  <HStack space="sm" alignItems="center" justifyContent="center">
                    {isSaving ? (
                      <>
                        <ActivityIndicator size="small" color="#ffffff" />
                        <Text color="$white" fontWeight="$semibold">
                          {loadingMessage}
                        </Text>
                      </>
                    ) : (
                      <>
                        <Check size={20} color="#ffffff" />
                        <Text color="$white" fontWeight="$semibold">
                          Upload Audio
                        </Text>
                      </>
                    )}
                  </HStack>
                </Pressable>

                <Pressable
                  onPress={() => navigation.goBack()}
                  disabled={isProcessing}
                  style={({ pressed }) => [
                    styles.cancelButton,
                    pressed && styles.cancelButtonPressed,
                    isProcessing && styles.buttonDisabled,
                  ]}
                >
                  <HStack space="sm" alignItems="center" justifyContent="center">
                    <X size={20} color="#6b7280" />
                    <Text color="$coolGray700" fontWeight="$medium">
                      Cancel
                    </Text>
                  </HStack>
                </Pressable>
              </VStack>
            </VStack>
          )}

          {/* Info Section */}
          {!selectedFile && !isLoading && (
            <Box
              backgroundColor="$blue50"
              padding="$4"
              borderRadius="$lg"
              marginTop="$2"
            >
              <VStack space="sm">
                <Heading size="sm" color="$blue800">
                  About Audio Upload
                </Heading>
                <Text fontSize="$sm" color="$blue700">
                  Upload Dutch podcasts, lessons, or audio content. After
                  uploading, you can get them transcribed and extract new
                  vocabulary to learn.
                </Text>
              </VStack>
            </Box>
          )}
        </VStack>
      </ScrollView>
    </Box>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  uploadArea: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#e0e7ff',
    borderStyle: 'dashed',
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  uploadAreaPressed: {
    backgroundColor: '#f0f4ff',
  },
  textInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  clearButton: {
    padding: 8,
    borderRadius: 8,
  },
  clearButtonPressed: {
    backgroundColor: '#fee2e2',
  },
  saveButton: {
    backgroundColor: '#4f46e5',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonPressed: {
    backgroundColor: '#4338ca',
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonPressed: {
    backgroundColor: '#e5e7eb',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
