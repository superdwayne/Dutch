import { useCallback, useState, useMemo, useEffect } from 'react';
import { FlatList, Pressable, TextInput, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { Box, Text, VStack, HStack, Heading } from '@gluestack-ui/themed';
import { Search, ChevronDown, Star, X, Plus, ChevronRight } from 'lucide-react-native';
import { getWords, getCategories } from '../services/database';
import type { Word } from '../types/database';
import type { RootStackParamList } from '../navigation/RootNavigator';

const PRIMARY_COLOR = '#4f46e5';
const CUSTOM_BADGE_COLOR = '#f59e0b';

interface WordItemProps {
  word: Word;
  onPress: () => void;
}

function WordItem({ word, onPress }: WordItemProps) {
  return (
    <Pressable onPress={onPress}>
      {({ pressed }) => (
        <Box
          backgroundColor={pressed ? '$coolGray50' : '$white'}
          borderRadius="$lg"
          padding="$4"
          marginHorizontal="$4"
          marginBottom="$2"
          shadowColor="$black"
          shadowOffset={{ width: 0, height: 1 }}
          shadowOpacity={0.05}
          shadowRadius={2}
          sx={{ elevation: 1 }}
        >
          <HStack justifyContent="space-between" alignItems="center">
            <VStack flex={1}>
              <HStack alignItems="center" space="sm">
                <Text fontSize="$lg" fontWeight="$semibold" color="$coolGray900">
                  {word.dutch}
                </Text>
                {word.is_custom && (
                  <Box
                    backgroundColor={CUSTOM_BADGE_COLOR}
                    borderRadius="$full"
                    paddingHorizontal="$2"
                    paddingVertical="$0.5"
                  >
                    <HStack alignItems="center" space="xs">
                      <Star size={10} color="white" fill="white" />
                      <Text fontSize="$2xs" color="$white" fontWeight="$medium">
                        Custom
                      </Text>
                    </HStack>
                  </Box>
                )}
              </HStack>
              <Text fontSize="$md" color="$coolGray600" marginTop="$1">
                {word.english}
              </Text>
            </VStack>
            <HStack alignItems="center" space="sm">
              <Text fontSize="$xs" color="$coolGray400">
                {word.category}
              </Text>
              <ChevronRight size={18} color="#9ca3af" />
            </HStack>
          </HStack>
        </Box>
      )}
    </Pressable>
  );
}

interface CategoryDropdownProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

function CategoryDropdown({
  categories,
  selectedCategory,
  onSelectCategory,
  isOpen,
  onToggle,
}: CategoryDropdownProps) {
  const allCategories = ['All', ...categories];

  return (
    <Box marginHorizontal="$4" marginBottom="$3">
      <Pressable onPress={onToggle}>
        <Box
          backgroundColor="$white"
          borderRadius="$lg"
          padding="$3"
          borderWidth={1}
          borderColor="$coolGray200"
        >
          <HStack justifyContent="space-between" alignItems="center">
            <Text color="$coolGray700">
              {selectedCategory === 'All' ? 'All Categories' : selectedCategory}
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
        >
          {allCategories.map((category) => (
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
                  borderBottomWidth={category !== allCategories[allCategories.length - 1] ? 1 : 0}
                  borderBottomColor="$coolGray100"
                >
                  <Text
                    color={selectedCategory === category ? PRIMARY_COLOR : '$coolGray700'}
                    fontWeight={selectedCategory === category ? '$semibold' : '$normal'}
                  >
                    {category === 'All' ? 'All Categories' : category}
                  </Text>
                </Box>
              )}
            </Pressable>
          ))}
        </Box>
      )}
    </Box>
  );
}

type WordListNavigationProp = NativeStackNavigationProp<RootStackParamList, 'WordList'>;
type WordListRouteProp = RouteProp<RootStackParamList, 'WordList'>;

export function WordListScreen() {
  const navigation = useNavigation<WordListNavigationProp>();
  const route = useRoute<WordListRouteProp>();
  const initialCategory = route.params?.category ?? 'All';
  const [words, setWords] = useState<Word[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Update selected category when route params change
  useEffect(() => {
    if (route.params?.category) {
      setSelectedCategory(route.params.category);
    }
  }, [route.params?.category]);

  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        try {
          setIsLoading(true);
          const [loadedWords, loadedCategories] = await Promise.all([
            getWords(),
            getCategories(),
          ]);
          setWords(loadedWords);
          setCategories(loadedCategories);
        } catch (error) {
          console.error('Failed to load words:', error);
        } finally {
          setIsLoading(false);
        }
      }
      loadData();
    }, [])
  );

  const filteredWords = useMemo(() => {
    let result = words;

    // Filter by category
    if (selectedCategory !== 'All') {
      result = result.filter((word) => word.category === selectedCategory);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (word) =>
          word.dutch.toLowerCase().includes(query) ||
          word.english.toLowerCase().includes(query)
      );
    }

    return result;
  }, [words, selectedCategory, searchQuery]);

  const handleClearSearch = () => {
    setSearchQuery('');
  };

  return (
    <Box flex={1} backgroundColor="$coolGray100">
      {/* Header */}
      <Box backgroundColor="$white" paddingTop="$12" paddingBottom="$4" paddingHorizontal="$4">
        <Heading size="xl" color="$coolGray900">
          Word List
        </Heading>
        <Text color="$coolGray600" marginTop="$1">
          {filteredWords.length} {filteredWords.length === 1 ? 'word' : 'words'}
        </Text>
      </Box>

      {/* Search Bar */}
      <Box paddingHorizontal="$4" paddingVertical="$3" backgroundColor="$white">
        <Box
          backgroundColor="$coolGray100"
          borderRadius="$lg"
          paddingHorizontal="$3"
          flexDirection="row"
          alignItems="center"
        >
          <Search size={20} color="#9ca3af" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search words..."
            placeholderTextColor="#9ca3af"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={handleClearSearch}>
              <X size={20} color="#9ca3af" />
            </Pressable>
          )}
        </Box>
      </Box>

      {/* Category Dropdown */}
      <Box paddingTop="$3">
        <CategoryDropdown
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          isOpen={isDropdownOpen}
          onToggle={() => setIsDropdownOpen(!isDropdownOpen)}
        />
      </Box>

      {/* Word List */}
      {isLoading ? (
        <Box flex={1} alignItems="center" justifyContent="center">
          <Text color="$coolGray500">Loading words...</Text>
        </Box>
      ) : filteredWords.length === 0 ? (
        <Box flex={1} alignItems="center" justifyContent="center" padding="$4">
          <Text color="$coolGray500" textAlign="center">
            {searchQuery || selectedCategory !== 'All'
              ? 'No words match your filters'
              : 'No words yet'}
          </Text>
        </Box>
      ) : (
        <FlatList
          data={filteredWords}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <WordItem
              word={item}
              onPress={() => navigation.navigate('WordDetail', { wordId: item.id })}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Floating Add Button */}
      <Pressable
        onPress={() => navigation.navigate('AddWord')}
        style={styles.fab}
      >
        {({ pressed }) => (
          <Box
            backgroundColor={pressed ? '$indigo500' : PRIMARY_COLOR}
            width={56}
            height={56}
            borderRadius="$full"
            alignItems="center"
            justifyContent="center"
            shadowColor="$black"
            shadowOffset={{ width: 0, height: 4 }}
            shadowOpacity={0.3}
            shadowRadius={4}
            sx={{ elevation: 6 }}
          >
            <Plus size={28} color="white" />
          </Box>
        )}
      </Pressable>
    </Box>
  );
}

const styles = StyleSheet.create({
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    fontSize: 16,
    color: '#111827',
  },
  listContent: {
    paddingBottom: 80,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
  },
});
