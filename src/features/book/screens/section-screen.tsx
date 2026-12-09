import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { AudioPlayerBar } from '@/core/audio/player-bar';
import { openSittingSession } from '@/core/links';
import { MIN_RECORDED_SECONDS, recordSession } from '@/core/meditation-sessions';
import { weekSittingSessions } from '@/core/program';
import { spacing, useTheme } from '@/core/theme';
import { BackLink, Button, Card, Icon, Screen, Text } from '@/ui';

import { SectionView } from '../components/section-view';
import { getNeighbors, getSection, refLabel, type SectionEntry } from '@/core/book/content';
import { markOpened, markRead } from '@/core/book/progress';

/** Distance from the bottom (px) at which the section counts as read. */
const READ_THRESHOLD = 120;

/**
 * `embedded`: opened from another tab's stack (e.g. a practice linked from the carnet).
 * Back returns there, and there is no previous / next navigation, which would switch to the Livre tab.
 */
export function SectionScreen({ id, embedded = false }: { id: string; embedded?: boolean }) {
  const { t } = useTranslation();
  const entry = getSection(id);
  const { prev, next } = getNeighbors(id);
  const back = embedded ? (
    <BackLink label={t('common.back')} fallback="/carnet" />
  ) : (
    <BackLink label={t('book.toc')} fallback="/livre" />
  );
  const readMarked = useRef(false);
  const viewport = useRef(0);
  const content = useRef(0);

  useEffect(() => {
    readMarked.current = false;
    if (entry) void markOpened(id);
  }, [id, entry]);

  const maybeMarkRead = (visibleBottom: number, contentHeight: number) => {
    if (readMarked.current || contentHeight === 0 || visibleBottom < contentHeight - READ_THRESHOLD) return;
    readMarked.current = true;
    void markRead(id);
  };

  if (!entry) {
    return (
      <Screen header={back}>
        <Text>{t('book.notFound')}</Text>
      </Screen>
    );
  }
  const { section, part } = entry;

  return (
    <Screen
      header={back}
      title={section.title}
      subtitle={[section.ref && refLabel(section.ref), part.title].filter(Boolean).join(' · ')}
      scrollProps={{
        scrollEventThrottle: 200,
        // A short section fits on screen: displaying it is reading it.
        onLayout: (e) => {
          viewport.current = e.nativeEvent.layout.height;
          maybeMarkRead(viewport.current, content.current);
        },
        onContentSizeChange: (_w, h) => {
          content.current = h;
          maybeMarkRead(viewport.current, h);
        },
        onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
          const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
          maybeMarkRead(contentOffset.y + layoutMeasurement.height, contentSize.height);
        },
      }}>
      {section.audioUrl ? (
        <AudioPlayerBar
          key={section.id}
          url={section.audioUrl}
          title={section.title}
          // Practices count as meditations, as when played from Méditations (not talks or summaries).
          onListened={
            section.kind === 'pratique'
              ? ({ startedAt, listenedSeconds }) => {
                  if (listenedSeconds >= MIN_RECORDED_SECONDS) {
                    void recordSession({ kind: 'guided', contentRef: section.ref, startedAt, durationSeconds: listenedSeconds });
                  }
                }
              : undefined
          }
        />
      ) : null}
      <SectionView section={section} />
      {section.kind === 'pratique-type' && part.step !== null ? <GuidedPractice step={part.step} /> : null}
      {embedded ? null : (
        <View style={styles.nav}>
          {next ? <NeighborCard entry={next} label={t('book.next')} direction="next" /> : null}
          {prev ? <NeighborCard entry={prev} label={t('book.previous')} direction="prev" /> : null}
        </View>
      )}
    </Screen>
  );
}

function NeighborCard({ entry, label, direction }: { entry: SectionEntry; label: string; direction: 'prev' | 'next' }) {
  const { colors } = useTheme();
  // Replace instead of push: reading the whole book must not stack 148 screens.
  const go = () => router.replace({ pathname: '/livre/[id]', params: { id: entry.section.id } });
  const icon = direction === 'next' ? <Icon name="arrow_forward" ios="arrow.right" color={colors.primary} /> : <Icon name="arrow_back" ios="arrow.left" color={colors.primary} />;
  return (
    <Card onPress={go}>
      <View style={styles.neighbor}>
        {direction === 'prev' ? icon : null}
        <View style={styles.grow}>
          <Text variant="label" color="primary">
            {label.toUpperCase()}
          </Text>
          <Text>{entry.section.title}</Text>
        </View>
        {direction === 'next' ? icon : null}
      </View>
    </Card>
  );
}

/** End of a step's "pratique type": play it, guided, in Méditations. */
function GuidedPractice({ step }: { step: number }) {
  const { t } = useTranslation();
  const sessions = weekSittingSessions(step);
  return (
    <Card>
      <Text variant="label" color="primary">
        {t('book.guided.title').toUpperCase()}
      </Text>
      <Text color="textMuted">{t('book.guided.body')}</Text>
      {sessions.map(({ id, group }) => (
        <Button
          key={id}
          label={group ? t(`meditations.sitting.groups.${group}`) : t('book.guided.start')}
          icon="self_improvement"
          iosIcon="figure.mind.and.body"
          onPress={() => openSittingSession(id)}
        />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  nav: { gap: spacing.sm, marginTop: spacing.lg },
  neighbor: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  grow: { flex: 1, gap: 2 },
});
