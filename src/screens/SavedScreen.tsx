import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useBookmarks } from '../hooks/useBookmarks';
import type { AppNavigationProp } from '../navigation/types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { formatRelativeTime } from '../utils/time';

export default function SavedScreen() {
  const navigation = useNavigation<AppNavigationProp<'Saved'>>();
  const { records, toggleBookmark } = useBookmarks();

  return (
    <View style={styles.container}>
      <FlatList
        data={records}
        keyExtractor={(r) => String(r.id)}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Pressable
              style={styles.rowMain}
              onPress={() => navigation.navigate('Detail', { articleId: item.id })}
            >
              <Text style={styles.title} numberOfLines={2}>
                {item.item.title ?? '(untitled)'}
              </Text>
              <Text style={styles.meta}>
                {item.item.score ?? 0} pts · {formatRelativeTime(item.item.time)}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => toggleBookmark(item.item)}
              accessibilityLabel="Remove bookmark"
              style={styles.bookmarkBtn}
            >
              <Text style={styles.bookmarkIcon}>★</Text>
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.hint}>No saved articles yet.</Text>
          </View>
        }
        contentContainerStyle={records.length === 0 ? styles.emptyList : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  emptyList: {
    flexGrow: 1,
  },
  empty: {
    flex: 1,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    color: colors.textSecondary,
    ...typography.body,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowMain: {
    flex: 1,
    paddingRight: 8,
  },
  title: {
    ...typography.body,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  meta: {
    marginTop: spacing.xs,
    ...typography.caption,
    color: colors.textSecondary,
  },
  bookmarkBtn: {
    padding: 8,
  },
  bookmarkIcon: {
    fontSize: 20,
  },
});
