import React from 'react';
import { StyleSheet, Text, View, Pressable, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AiSummaryColors } from '@/constants/ai-summary-theme';

export interface BreadcrumbItem {
  label: string;
  onPress?: () => void;
}

interface AiSummaryPageTitleProps {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  onBackPress: () => void;
  onBreadcrumbHomePress?: () => void;
}

export default function AiSummaryPageTitle({
  eyebrow = 'ASISTEN BELAJAR',
  title = 'Tambah Ringkasan',
  subtitle,
  breadcrumbs,
  onBackPress,
  onBreadcrumbHomePress,
}: AiSummaryPageTitleProps) {
  const trail: BreadcrumbItem[] = breadcrumbs ?? [
    { label: 'Beranda', onPress: onBreadcrumbHomePress || onBackPress },
    { label: 'Ringkasan AI' },
  ];

  return (
    <View style={styles.wrapper}>
      {/* Breadcrumb Trail */}
      <View style={styles.breadcrumbRow}>
        {trail.map((crumb, idx) => {
          const isLast = idx === trail.length - 1;
          return (
            <React.Fragment key={`${crumb.label}-${idx}`}>
              {idx > 0 && (
                <Feather
                  name="chevron-right"
                  size={12}
                  color={AiSummaryColors.textMuted}
                  style={styles.breadcrumbSeparator}
                />
              )}
              {crumb.onPress && !isLast ? (
                <Pressable
                  onPress={crumb.onPress}
                  hitSlop={6}
                  accessibilityRole="link"
                  accessibilityLabel={crumb.label}
                >
                  <Text style={styles.breadcrumbMuted}>{crumb.label}</Text>
                </Pressable>
              ) : (
                <Text
                  style={
                    isLast ? styles.breadcrumbActive : styles.breadcrumbMuted
                  }
                >
                  {crumb.label}
                </Text>
              )}
            </React.Fragment>
          );
        })}
      </View>

      <View style={[styles.topRow, !subtitle && styles.topRowCentered]}>
        <Pressable
          onPress={onBackPress}
          style={({ pressed }) => [
            styles.backBtn,
            !subtitle && styles.backBtnCompact,
            pressed && styles.backBtnPressed,
          ]}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Feather name="chevron-left" size={20} color={AiSummaryColors.textPrimary} />
        </Pressable>

        <View style={styles.titleCol}>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
          <Text style={styles.title}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 12,
    marginBottom: 18,
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  breadcrumbMuted: {
    fontSize: 11.5,
    fontWeight: '500',
    color: AiSummaryColors.textSecondary,
  },
  breadcrumbSeparator: {
    marginHorizontal: 6,
  },
  breadcrumbActive: {
    fontSize: 11.5,
    fontWeight: '700',
    color: AiSummaryColors.primaryDark,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  topRowCentered: {
    alignItems: 'center',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: AiSummaryColors.cardBg,
    borderWidth: 1,
    borderColor: AiSummaryColors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  backBtnCompact: {
    marginTop: 0,
  },
  backBtnPressed: {
    backgroundColor: '#F1F5F9',
  },
  titleCol: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: AiSummaryColors.primary,
    marginBottom: 3,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: AiSummaryColors.textPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 11.5,
    color: AiSummaryColors.textSecondary,
    marginTop: 4,
    lineHeight: 16,
  },
});
