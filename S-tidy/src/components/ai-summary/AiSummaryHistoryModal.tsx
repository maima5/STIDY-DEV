import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  Pressable,
  ScrollView,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { AiSummaryColors } from '@/constants/ai-summary-theme';
import { AI_HISTORY_COPY } from '@/constants/ai-summary-data';
import { AiSummaryItem } from '@/types/ai-summary';
import AiSummaryHistoryItemCard from './AiSummaryHistoryItemCard';

interface AiSummaryHistoryModalProps {
  visible: boolean;
  history: AiSummaryItem[];
  onClose: () => void;
  onSelectItem: (item: AiSummaryItem) => void;
  onDeleteItem?: (id: string) => void;
}

const SCREEN_HEIGHT = Dimensions.get('window').height;

export default function AiSummaryHistoryModal({
  visible,
  history,
  onClose,
  onSelectItem,
}: AiSummaryHistoryModalProps) {
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(false);
  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          damping: 24,
          stiffness: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: SCREEN_HEIGHT,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [visible]);

  if (!mounted && !visible) return null;

  return (
    <Modal
      transparent
      visible={mounted}
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Backdrop */}
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        {/* Bottom Sheet Card */}
        <Animated.View
          style={[
            styles.sheet,
            {
              paddingBottom: Math.max(insets.bottom, 16) + 8,
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Drag Handle Bar */}
          <View style={styles.handleBar} />

          {/* Centered Header */}
          <View style={styles.header}>
            <Text style={styles.eyebrow}>{AI_HISTORY_COPY.eyebrow}</Text>
            <Text style={styles.title}>{AI_HISTORY_COPY.title}</Text>
            <Text style={styles.subtitle}>{AI_HISTORY_COPY.subtitle}</Text>
          </View>

          {/* Scrollable History List */}
          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {history.length === 0 ? (
              <View style={styles.emptyBox}>
                <Feather
                  name="file-text"
                  size={30}
                  color={AiSummaryColors.textMuted}
                />
                <Text style={styles.emptyText}>{AI_HISTORY_COPY.emptyText}</Text>
              </View>
            ) : (
              history.map((item) => (
                <AiSummaryHistoryItemCard
                  key={item.id}
                  item={item}
                  onPress={onSelectItem}
                />
              ))
            )}
          </ScrollView>

          {/* Centered Footer Close Button */}
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
            accessibilityRole="button"
            accessibilityLabel={AI_HISTORY_COPY.closeLabel}
          >
            <Text style={styles.closeBtnText}>{AI_HISTORY_COPY.closeLabel}</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    backgroundColor: AiSummaryColors.cardBg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    maxHeight: '75%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -6 },
        shadowOpacity: 0.12,
        shadowRadius: 18,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0 -6px 24px rgba(0, 0, 0, 0.12)',
      },
    }),
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: AiSummaryColors.border,
    alignSelf: 'center',
    marginBottom: 18,
  },
  header: {
    alignItems: 'center',
    marginBottom: 18,
    paddingHorizontal: 12,
  },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: AiSummaryColors.primary,
    marginBottom: 6,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: AiSummaryColors.textPrimary,
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 12,
    color: AiSummaryColors.textSecondary,
    textAlign: 'center',
    marginTop: 5,
    lineHeight: 17,
  },
  listScroll: {
    flexGrow: 0,
  },
  listContent: {
    paddingBottom: 6,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    gap: 10,
  },
  emptyText: {
    fontSize: 13.5,
    color: AiSummaryColors.textMuted,
  },
  closeBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  closeBtnPressed: {
    opacity: 0.6,
  },
  closeBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: AiSummaryColors.textSecondary,
  },
});
