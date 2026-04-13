import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../lib/theme';

interface PricingCardProps {
  title: string;
  subtitle: string;
  price: string;
  normalPrice: string;
  features: string[];
  isPopular: boolean;
  onPress?: () => void;
}

export default function PricingCard({
  title,
  subtitle,
  price,
  normalPrice,
  features,
  isPopular,
  onPress,
}: PricingCardProps) {
  return (
    <View style={[styles.card, isPopular && styles.popularCard]}>
      {isPopular && (
        <View style={styles.popularBadge}>
          <Ionicons name="star" size={12} color={COLORS.white} />
          <Text style={styles.popularText}>MOST POPULAR</Text>
        </View>
      )}
      <Text style={[styles.title, isPopular && styles.popularTitle]}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <View style={styles.priceContainer}>
        <Text style={[styles.price, isPopular && styles.popularPrice]}>{price}</Text>
        <Text style={styles.normalPrice}>Normal: {normalPrice}</Text>
      </View>
      <View style={styles.divider} />
      {features.map((feature, index) => (
        <View key={index} style={styles.featureRow}>
          <Ionicons
            name="checkmark-circle"
            size={18}
            color={isPopular ? COLORS.primary : COLORS.success}
          />
          <Text style={styles.featureText}>{feature}</Text>
        </View>
      ))}
      <TouchableOpacity
        style={[styles.button, isPopular && styles.popularButton]}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <Text style={[styles.buttonText, isPopular && styles.popularButtonText]}>
          Get Started
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    ...SHADOWS.medium,
  },
  popularCard: {
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
  popularBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: SPACING.sm,
    gap: 4,
  },
  popularText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  popularTitle: {
    color: COLORS.primary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  priceContainer: {
    marginBottom: SPACING.md,
  },
  price: {
    fontSize: 36,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  popularPrice: {
    color: COLORS.primary,
  },
  normalPrice: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textDecorationLine: 'line-through',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.lightGray,
    marginBottom: SPACING.md,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    gap: 8,
  },
  featureText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    flex: 1,
  },
  button: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.offWhite,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  popularButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  popularButtonText: {
    color: COLORS.white,
  },
});
