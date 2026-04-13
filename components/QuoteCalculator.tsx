import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../lib/theme';

const QUOTE_ITEMS = [
  { id: 'ck', label: 'Company Registration (CK)', price: 300 },
  { id: 'bbbee', label: 'BBBEE Certificate', price: 200 },
  { id: 'csd', label: 'CSD Registration', price: 200 },
  { id: 'sars', label: 'SARS Registration', price: 200 },
  { id: 'profile', label: 'Business Profile', price: 900 },
  { id: 'plan', label: 'Business Plan', price: 900 },
  { id: 'proposal', label: 'Thesis Proposal', price: 800 },
  { id: 'litreview', label: 'Literature Review', price: 1000 },
  { id: 'methodology', label: 'Research Methodology', price: 900 },
  { id: 'dataanalysis', label: 'Data Analysis', price: 1200 },
  { id: 'editing', label: 'Language Editing', price: 500 },
  { id: 'proofreading', label: 'Proofreading', price: 400 },
];

interface QuoteCalculatorProps {
  onRequestQuote?: (items: string[], total: number) => void;
}

export default function QuoteCalculator({ onRequestQuote }: QuoteCalculatorProps) {
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const toggleItem = (id: string) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const total = QUOTE_ITEMS.filter((item) => selectedItems.includes(item.id)).reduce(
    (sum, item) => sum + item.price,
    0
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Instant Quote Calculator</Text>
      <Text style={styles.subtitle}>Select the services you need</Text>
      <View style={styles.itemsGrid}>
        {QUOTE_ITEMS.map((item) => {
          const isSelected = selectedItems.includes(item.id);
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.item, isSelected && styles.itemSelected]}
              onPress={() => toggleItem(item.id)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={isSelected ? 'checkbox' : 'square-outline'}
                size={20}
                color={isSelected ? COLORS.primary : COLORS.mediumGray}
              />
              <View style={styles.itemContent}>
                <Text style={[styles.itemLabel, isSelected && styles.itemLabelSelected]}>
                  {item.label}
                </Text>
                <Text style={styles.itemPrice}>R{item.price.toLocaleString()}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={styles.totalContainer}>
        <View>
          <Text style={styles.totalLabel}>Estimated Total</Text>
          <Text style={styles.totalValue}>R{total.toLocaleString()}</Text>
        </View>
        <TouchableOpacity
          style={[styles.quoteBtn, selectedItems.length === 0 && styles.quoteBtnDisabled]}
          onPress={() => onRequestQuote?.(selectedItems, total)}
          disabled={selectedItems.length === 0}
          activeOpacity={0.8}
        >
          <Ionicons name="send" size={16} color={COLORS.white} />
          <Text style={styles.quoteBtnText}>Request Quote</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.medium,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  itemsGrid: {
    gap: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.offWhite,
    gap: 10,
  },
  itemSelected: {
    backgroundColor: COLORS.primary + '10',
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
  },
  itemContent: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemLabel: {
    fontSize: 13,
    color: COLORS.textPrimary,
    flex: 1,
  },
  itemLabelSelected: {
    fontWeight: '600',
    color: COLORS.primary,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  totalContainer: {
    marginTop: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  totalLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  totalValue: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.primary,
  },
  quoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.md,
    gap: 6,
  },
  quoteBtnDisabled: {
    opacity: 0.5,
  },
  quoteBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
