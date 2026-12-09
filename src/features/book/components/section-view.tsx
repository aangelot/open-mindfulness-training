import { Image } from 'expo-image';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { BOOK_IMAGES } from '@/content/generated/book-images';
import { fontFamily, radius, spacing, useTheme } from '@/core/theme';
import { Text } from '@/ui';

import type { Block, Inline, Section } from '@/core/book/types';

import { saveBookImage } from '../save-image';
import { ImageViewer } from './image-viewer';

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
      return <Figure block={block} />;
    case 'table':
      return <Table block={block} />;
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

/** Tap: full screen with zoom. Long press: save the image. */
function Figure({ block }: { block: Extract<Block, { type: 'image' }> }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const source = BOOK_IMAGES[block.url] ?? { uri: block.url };
  const aspectRatio = block.width / block.height;
  const save = () => void saveBookImage(block.url);
  return (
    <>
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel={t('book.image.open')}
        accessibilityHint={t('book.image.hint')}
        onPress={() => setOpen(true)}
        onLongPress={save}
        // On a white panel: the diagrams have a transparent background and dark lines.
        style={({ pressed }) => [styles.figure, { maxWidth: block.width + 2 * spacing.sm, opacity: pressed ? 0.8 : 1 }]}>
        <Image source={source} style={{ width: '100%', aspectRatio }} contentFit="contain" accessibilityIgnoresInvertColors />
      </Pressable>
      {open ? <ImageViewer source={source} aspectRatio={aspectRatio} onClose={() => setOpen(false)} onSave={save} /> : null}
    </>
  );
}

/** Columns keep the site's proportions; a bold first row is a header. */
function Table({ block }: { block: Extract<Block, { type: 'table' }> }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.table, { borderColor: colors.border }]}>
      {block.rows.map((row, r) => {
        const header = block.header && r === 0;
        return (
          <View
            key={r}
            style={[
              styles.row,
              r > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
              header && { backgroundColor: colors.surfaceAccent },
            ]}>
            {row.map((cell, c) => (
              <View
                key={c}
                style={[
                  styles.cell,
                  { flex: block.widths[c] ?? 1 },
                  c > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
                ]}>
                {cell.map((line, l) => (
                  <Text key={l} variant="small" selectable color={header ? 'heading' : 'text'} style={header && styles.bold}>
                    <Inlines runs={header ? line.map(({ text }) => ({ text })) : line} />
                  </Text>
                ))}
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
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
  table: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, overflow: 'hidden' },
  row: { flexDirection: 'row' },
  cell: { padding: spacing.sm, gap: 2 },
  list: { gap: spacing.sm },
  item: { flexDirection: 'row', gap: spacing.sm, paddingLeft: spacing.xs },
  marker: { minWidth: 16 },
  itemText: { flex: 1 },
  bold: { fontFamily: fontFamily(700), fontWeight: '700' },
  italic: { fontFamily: fontFamily(400, true), fontStyle: 'italic' },
});
