import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Header from '../../components/Header';
import ServiceCard from '../../components/ServiceCard';
import CategoryFilter from '../../components/CategoryFilter';
import QuoteCalculator from '../../components/QuoteCalculator';
import Footer from '../../components/Footer';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS, SERVICES } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';

const CATEGORIES = ['All', 'Research', 'Technical', 'Business'];

export default function ServicesScreen() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);

  const filteredServices = useMemo(() => {
    let results = SERVICES;
    if (selectedCategory !== 'All') {
      results = results.filter((s) => s.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      results = results.filter(
        (s) =>
          s.title.toLowerCase().includes(query) ||
          s.description.toLowerCase().includes(query) ||
          s.category.toLowerCase().includes(query)
      );
    }
    return results;
  }, [selectedCategory, searchQuery]);

  const handleRequestQuote = async (items: string[], total: number) => {
    setQuoteSubmitting(true);
    try {
      const { error } = await supabase.from('quote_requests').insert({
        full_name: profile?.full_name || user?.email?.split('@')[0] || 'Guest',
        email: user?.email || '',
        user_id: user?.id || null,
        services: items,
        total_estimate: total,
      });
      if (error) throw error;
      Alert.alert(
        'Quote Submitted!',
        `Your quote for R${total.toLocaleString()} has been submitted. We will contact you shortly.`,
        [{ text: 'OK' }]
      );
    } catch (err: any) {
      Alert.alert(
        'Quote Noted',
        `Your estimated quote of R${total.toLocaleString()} has been noted. Please proceed to booking or contact us for a detailed quote.`
      );
    }
    setQuoteSubmitting(false);
  };

  return (
    <View style={styles.container}>
      <Header title="Our Services" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color={COLORS.mediumGray} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search services..."
              placeholderTextColor={COLORS.mediumGray}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color={COLORS.mediumGray} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Category Filter */}
        <CategoryFilter
          categories={CATEGORIES}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />

        {/* Results Count */}
        <View style={styles.resultsRow}>
          <Text style={styles.resultsText}>
            {filteredServices.length} service{filteredServices.length !== 1 ? 's' : ''} found
          </Text>
          {(selectedCategory !== 'All' || searchQuery) && (
            <TouchableOpacity
              onPress={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
            >
              <Text style={styles.clearText}>Clear Filters</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Service Cards */}
        <View style={styles.servicesList}>
          {filteredServices.length > 0 ? (
            filteredServices.map((service) => (
              <ServiceCard
                key={service.id}
                {...service}
                onPress={() => router.push('/(tabs)/booking')}
              />
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={48} color={COLORS.mediumGray} />
              <Text style={styles.emptyTitle}>No services found</Text>
              <Text style={styles.emptyDesc}>
                Try adjusting your search or category filter
              </Text>
            </View>
          )}
        </View>

        {/* Quote Calculator */}
        <View style={styles.calculatorSection}>
          <QuoteCalculator onRequestQuote={handleRequestQuote} />
        </View>

        {/* CTA */}
        <View style={styles.ctaSection}>
          <View style={styles.ctaCard}>
            <Ionicons name="chatbubbles" size={32} color={COLORS.primary} />
            <Text style={styles.ctaTitle}>Need a Custom Service?</Text>
            <Text style={styles.ctaDesc}>
              Don't see what you're looking for? Contact us for a tailored solution.
            </Text>
            <TouchableOpacity
              style={styles.ctaBtn}
              onPress={() => router.push('/(tabs)/contact')}
              activeOpacity={0.8}
            >
              <Text style={styles.ctaBtnText}>Contact Us</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Footer />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  searchContainer: {
    padding: SPACING.md,
    paddingBottom: 0,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    gap: 10,
    ...SHADOWS.small,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  resultsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  resultsText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  clearText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
  },
  servicesList: {
    paddingHorizontal: SPACING.md,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
  },
  emptyDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  calculatorSection: {
    padding: SPACING.md,
  },
  ctaSection: {
    padding: SPACING.md,
  },
  ctaCard: {
    backgroundColor: COLORS.primary + '08',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary + '20',
  },
  ctaTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
    textAlign: 'center',
  },
  ctaDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  ctaBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.lg,
  },
  ctaBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
});
