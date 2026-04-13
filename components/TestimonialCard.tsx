import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../lib/theme';

interface TestimonialCardProps {
  name: string;
  role: string;
  text: string;
  rating: number;
}

export default function TestimonialCard({ name, role, text, rating }: TestimonialCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.quoteIcon}>
        <Ionicons name="chatbubble-ellipses" size={20} color={COLORS.primary} />
      </View>
      <Text style={styles.text}>{text}</Text>
      <View style={styles.ratingRow}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Ionicons
            key={i}
            name={i < rating ? 'star' : 'star-outline'}
            size={16}
            color={COLORS.gold}
          />
        ))}
      </View>
      <View style={styles.authorRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{name.charAt(0)}</Text>
        </View>
        <View>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.role}>{role}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginRight: SPACING.md,
    width: 280,
    ...SHADOWS.small,
  },
  quoteIcon: {
    marginBottom: SPACING.sm,
  },
  text: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
    marginBottom: SPACING.md,
    fontStyle: 'italic',
  },
  ratingRow: {
    flexDirection: 'row',
    gap: 2,
    marginBottom: SPACING.md,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  role: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});
