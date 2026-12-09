import { Image } from 'expo-image';
import { Linking, StyleSheet, View } from 'react-native';

import { BOOK_IMAGES } from '@/content/generated/book-images';
import { fontFamily, radius, spacing, useTheme } from '@/core/theme';
import { Text } from '@/ui';

import type { Block, Inline, Section } from '@/core/book/types';

/** Renders the structured blocks of a book section. */
export function SectionView({ section }: { section: Section }) {
  return (
    <View style={styles.body}>
      {section.blocks.map((block, i) => (
        <BlockView key={i} block={block} />
      ))}
    </View>
  );
}

function BlockView({ block }: { block: Block }) {
  const { colors } = useTheme();
  switch (block.type) {
    case 'heading':
      return (
        <Text
          variant="subtitle"
          color="heading"
          accessibilityRole="header"
          style={block.level === 3 ? styles.h3 : styles.h4}>
          <Inlines runs={block.inlines} />
        </Text>
      );
    case 'image':
      return (
        // On a white panel: the diagrams have a transparent background and dark lines.
        <View style={[styles.figure, { maxWidth: block.width + 2 * spacing.sm }]}>
          <Image
            source={BOOK_IMAGES[block.url] ?? { uri: block.url }}
            style={{ width: '100%', aspectRatio: block.width / block.height }}
            contentFit="contain"
            accessibilityIgnoresInvertColors
          />
        </View>
      );
    case 'caption':
      return (
        <Text variant="small" color="textMuted" style={styles.caption}>
          {block.text}
        </Text>
      );
    case 'paragraph':
      return (
        <Text selectable>
          <Inlines runs={block.inlines} />
        </Text>
      );
    case 'list':
      return (
        <View style={styles.list}>
          {block.items.map((item, i) => (
            <View key={i} style={styles.item}>
              <Text style={[styles.marker, { color: colors.primary }]}>{block.ordered ? `${i + 1}.` : '•'}</Text>
              <Text selectable style={styles.itemText}>
                <Inlines runs={item} />
              </Text>
            </View>
          ))}
        </View>
      );
  }
}

function Inlines({ runs }: { runs: Inline[] }) {
  const { colors } = useTheme();
  return runs.map((run, i) => (
    <Text
      key={i}
      style={[
        run.bold && styles.bold,
        run.italic && styles.italic,
        run.href ? { color: colors.link, textDecorationLine: 'underline' } : null,
      ]}
      onPress={run.href ? () => Linking.openURL(run.href!) : undefined}>
      {run.text}
    </Text>
  ));
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  h3: { marginTop: spacing.lg },
  h4: { fontSize: 18, lineHeight: 26, marginTop: spacing.sm },
  figure: { width: '100%', alignSelf: 'center', backgroundColor: '#ffffff', borderRadius: radius.md, padding: spacing.sm },
  caption: { textAlign: 'center', marginTop: -spacing.sm },
  list: { gap: spacing.sm },
  item: { flexDirection: 'row', gap: spacing.sm, paddingLeft: spacing.xs },
  marker: { minWidth: 16 },
  itemText: { flex: 1 },
  bold: { fontFamily: fontFamily(700), fontWeight: '700' },
  italic: { fontFamily: fontFamily(400, true), fontStyle: 'italic' },
});
