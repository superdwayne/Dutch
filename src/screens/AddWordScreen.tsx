import { useState, useCallback } from 'react';
import { TextInput, StyleSheet, Pressable, Alert, Keyboard, ScrollView } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Box, Text, VStack, HStack, Heading } from '@gluestack-ui/themed';
import { ChevronDown, Check } from 'lucide-react-native';
import { getCategories, insertWord, wordExists } from '../services/database';
import type { WordCategory } from '../types/database';

const PRIMARY_COLOR = '#4f46e5';
const ERROR_COLOR = '#ef4444';

const PRESET_CATEGORIES: WordCategory[] = [
  'Common Words',
  'Food & Drink',
  'Travel',
  'Numbers',
  'Greetings & Phrases',
  'Custom',
];

interface CategorySelectorProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  isOpen: boolean;
  onToggle: () => void;
  hasError?: boolean;
}

function CategorySelector({
  categories,
  selectedCategory,
  onSelectCategory,
  isOpen,
  onToggle,
  hasError,
}: CategorySelectorProps) {
  // Combine preset categories with any additional categories from the database
  const allCategories = Array.from(new Set([...PRESET_CATEGORIES, ...categories]));

  return (
    <Box>
      <Pressable onPress={onToggle}>
        <Box
          backgroundColor="$white"
          borderRadius="$lg"
          padding="$3"
          borderWidth={1}
          borderColor={hasError ? ERROR_COLOR : '$coolGray200'}
        >
          <HStack justifyContent="space-between" alignItems="center">
            <Text color={selectedCategory ? '$coolGray700' : '$coolGray400'}>
              {selectedCategory || 'Select a category'}
            </Text>
            <ChevronDown
              size={20}
              color="#6b7280"
              style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}
            />
          </HStack>
        </Box>
      </Pressable>
      {isOpen && (
        <Box
          backgroundColor="$white"
          borderRadius="$lg"
          marginTop="$1"
          borderWidth={1}
          borderColor="$coolGray200"
          overflow="hidden"
          position="absolute"
          top={52}
          left={0}
          right={0}
          zIndex={1000}
          sx={{ elevation: 5 }}
          shadowColor="$black"
          shadowOffset={{ width: 0, height: 2 }}
          shadowOpacity={0.15}
          shadowRadius={4}
        >
          {allCategories.map((category, index) => (
            <Pressable
              key={category}
              onPress={() => {
                onSelectCategory(category);
                onToggle();
              }}
            >
              {({ pressed }) => (
                <Box
                  padding="$3"
                  backgroundColor={
                    pressed
                      ? '$coolGray100'
                      : selectedCategory === category
                      ? '$indigo50'
                      : '$white'
                  }
                  borderBottomWidth={index !== allCategories.length - 1 ? 1 : 0}
                  borderBottomColor="$coolGray100"
                >
                  <HStack justifyContent="space-between" alignItems="center">
                    <Text
                      color={selectedCategory === category ? PRIMARY_COLOR : '$coolGray700'}
                      fontWeight={selectedCategory === category ? '$semibold' : '$normal'}
                    >
                      {category}
                    </Text>
                    {selectedCategory === category && (
                      <Check size={18} color={PRIMARY_COLOR} />
                    )}
                  </HStack>
                </Box>
              )}
            </Pressable>
          ))}
        </Box>
      )}
    </Box>
  );
}

export function AddWordScreen() {
  const navigation = useNavigation();
  const [dutchWord, setDutchWord] = useState('');
  const [englishWord, setEnglishWord] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Validation errors
  const [dutchError, setDutchError] = useState('');
  const [englishError, setEnglishError] = useState('');
  const [categoryError, setCategoryError] = useState('');

  useFocusEffect(
    useCallback(() => {
      async function loadCategories() {
        try {
          const loadedCategories = await getCategories();
          setCategories(loadedCategories);
        } catch (error) {
          console.error('Failed to load categories:', error);
        }
      }
      loadCategories();
    }, [])
  );

  const clearErrors = () => {
    setDutchError('');
    setEnglishError('');
    setCategoryError('');
  };

  const validateForm = (): boolean => {
    clearErrors();
    let isValid = true;

    const trimmedDutch = dutchWord.trim();
    const trimmedEnglish = englishWord.trim();

    if (!trimmedDutch) {
      setDutchError('Dutch word is required');
      isValid = false;
    }

    if (!trimmedEnglish) {
      setEnglishError('English translation is required');
      isValid = false;
    }

    if (!selectedCategory) {
      setCategoryError('Please select a category');
      isValid = false;
    }

    return isValid;
  };

  const handleSave = async () => {
    Keyboard.dismiss();
    setIsDropdownOpen(false);

    if (!validateForm()) {
      return;
    }

    const trimmedDutch = dutchWord.trim();
    const trimmedEnglish = englishWord.trim();

    setIsSaving(true);

    try {
      // Check for duplicates
      const exists = await wordExists(trimmedDutch);
      if (exists) {
        setDutchError('This Dutch word already exists');
        setIsSaving(false);
        return;
      }

      // Insert the word
      await insertWord({
        dutch: trimmedDutch,
        english: trimmedEnglish,
        category: selectedCategory,
        is_custom: true,
      });

      // Show success and navigate back
      Alert.alert(
        'Word Added',
        `"${trimmedDutch}" has been added to your word list.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Failed to save word:', error);
      Alert.alert('Error', 'Failed to save the word. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDropdownToggle = () => {
    Keyboard.dismiss();
    setIsDropdownOpen(!isDropdownOpen);
  };

  return (
    <Box flex={1} backgroundColor="$coolGray100">
      {/* Header */}
      <Box backgroundColor="$white" paddingTop="$12" paddingBottom="$4" paddingHorizontal="$4">
        <Heading size="xl" color="$coolGray900">
          Add Custom Word
        </Heading>
        <Text color="$coolGray600" marginTop="$1">
          Add a new Dutch word to your vocabulary
        </Text>
      </Box>

      <ScrollView style={styles.scrollView} keyboardShouldPersistTaps="handled">
        <VStack padding="$4" space="lg">
          {/* Dutch Word Input */}
          <Box>
            <Text color="$coolGray700" fontWeight="$medium" marginBottom="$2">
              Dutch Word
            </Text>
            <Box
              backgroundColor="$white"
              borderRadius="$lg"
              borderWidth={1}
              borderColor={dutchError ? ERROR_COLOR : '$coolGray200'}
            >
              <TextInput
                style={styles.input}
                placeholder="e.g., huis"
                placeholderTextColor="#9ca3af"
                value={dutchWord}
                onChangeText={(text) => {
                  setDutchWord(text);
                  if (dutchError) setDutchError('');
                }}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </Box>
            {dutchError ? (
              <Text color={ERROR_COLOR} fontSize="$sm" marginTop="$1">
                {dutchError}
              </Text>
            ) : null}
          </Box>

          {/* English Translation Input */}
          <Box>
            <Text color="$coolGray700" fontWeight="$medium" marginBottom="$2">
              English Translation
            </Text>
            <Box
              backgroundColor="$white"
              borderRadius="$lg"
              borderWidth={1}
              borderColor={englishError ? ERROR_COLOR : '$coolGray200'}
            >
              <TextInput
                style={styles.input}
                placeholder="e.g., house"
                placeholderTextColor="#9ca3af"
                value={englishWord}
                onChangeText={(text) => {
                  setEnglishWord(text);
                  if (englishError) setEnglishError('');
                }}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </Box>
            {englishError ? (
              <Text color={ERROR_COLOR} fontSize="$sm" marginTop="$1">
                {englishError}
              </Text>
            ) : null}
          </Box>

          {/* Category Selector */}
          <Box zIndex={1000}>
            <Text color="$coolGray700" fontWeight="$medium" marginBottom="$2">
              Category
            </Text>
            <CategorySelector
              categories={categories}
              selectedCategory={selectedCategory}
              onSelectCategory={(category) => {
                setSelectedCategory(category);
                if (categoryError) setCategoryError('');
              }}
              isOpen={isDropdownOpen}
              onToggle={handleDropdownToggle}
              hasError={!!categoryError}
            />
            {categoryError ? (
              <Text color={ERROR_COLOR} fontSize="$sm" marginTop="$1">
                {categoryError}
              </Text>
            ) : null}
          </Box>

          {/* Save Button */}
          <Box marginTop="$4">
            <Pressable onPress={handleSave} disabled={isSaving}>
              {({ pressed }) => (
                <Box
                  backgroundColor={pressed || isSaving ? '$indigo500' : PRIMARY_COLOR}
                  borderRadius="$lg"
                  padding="$4"
                  alignItems="center"
                  opacity={isSaving ? 0.7 : 1}
                >
                  <Text color="$white" fontWeight="$semibold" fontSize="$md">
                    {isSaving ? 'Saving...' : 'Save Word'}
                  </Text>
                </Box>
              )}
            </Pressable>
          </Box>
        </VStack>
      </ScrollView>
    </Box>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  input: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#111827',
  },
});
