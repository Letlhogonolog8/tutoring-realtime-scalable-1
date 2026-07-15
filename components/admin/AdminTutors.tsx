import { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../lib/theme';
import {
  getAllTutors,
  createTutor,
  updateTutor,
  toggleTutorActive,
  deleteTutor,
  TutorProfile,
} from '../../lib/admin';
import { useDebouncedValue } from '../../lib/useDebouncedValue';

const EMPTY_FORM = {
  full_name: '',
  email: '',
  phone: '',
  bio: '',
  specializations: [] as string[],
  qualifications: '',
  experience_years: 0,
  hourly_rate: null as number | null,
};

type FormData = typeof EMPTY_FORM;

export default function AdminTutors() {
  const [tutors, setTutors] = useState<TutorProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingTutor, setEditingTutor] = useState<TutorProfile | null>(null);
  const [formData, setFormData] = useState<FormData>(EMPTY_FORM);
  const [specializationInput, setSpecializationInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [createdTutorCredentials, setCreatedTutorCredentials] = useState<{
    email: string;
    password: string;
  } | null>(null);

  const debouncedSearch = useDebouncedValue(searchQuery, 350);

  const loadTutors = useCallback(async (targetPage = 1, append = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    const result = await getAllTutors({
      search: debouncedSearch.trim() || undefined,
      showInactive,
      limit: 20,
      page: targetPage,
    });

    setTutors((prev) => (append ? [...prev, ...result.data] : result.data));
    setPage(targetPage);
    setHasMore(result.hasMore);
    setTotalCount(result.total);
    setLoading(false);
    setLoadingMore(false);
  }, [debouncedSearch, showInactive]);

  useEffect(() => {
    loadTutors(1, false);
  }, [loadTutors]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTutors(1, false);
    setRefreshing(false);
  };

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore) return;
    loadTutors(page + 1, true);
  }, [hasMore, loading, loadingMore, loadTutors, page]);

  const openAddModal = () => {
    setEditingTutor(null);
    setFormData(EMPTY_FORM);
    setSpecializationInput('');
    setModalVisible(true);
  };

  const openEditModal = (tutor: TutorProfile) => {
    setEditingTutor(tutor);
    setFormData({
      full_name: tutor.full_name,
      email: tutor.email,
      phone: tutor.phone ?? '',
      bio: tutor.bio ?? '',
      specializations: tutor.specializations ?? [],
      qualifications: tutor.qualifications ?? '',
      experience_years: tutor.experience_years ?? 0,
      hourly_rate: tutor.hourly_rate,
    });
    setSpecializationInput('');
    setModalVisible(true);
  };

  const addSpecialization = () => {
    const trimmed = specializationInput.trim();
    if (!trimmed || formData.specializations.includes(trimmed)) return;
    setFormData((prev) => ({
      ...prev,
      specializations: [...prev.specializations, trimmed],
    }));
    setSpecializationInput('');
  };

  const removeSpecialization = (item: string) => {
    setFormData((prev) => ({
      ...prev,
      specializations: prev.specializations.filter((s) => s !== item),
    }));
  };

  const handleSave = async () => {
    if (!formData.full_name.trim() || !formData.email.trim()) {
      Alert.alert('Validation', 'Full name and email are required.');
      return;
    }

    setSaving(true);
    if (editingTutor) {
      const { success, error } = await updateTutor(editingTutor.id, {
        full_name: formData.full_name.trim(),
        phone: formData.phone.trim() || null,
        bio: formData.bio.trim() || null,
        specializations: formData.specializations,
        qualifications: formData.qualifications.trim() || null,
        experience_years: formData.experience_years,
        hourly_rate: formData.hourly_rate,
      });
      if (!success) {
        Alert.alert('Error', error || 'Failed to update tutor.');
        setSaving(false);
        return;
      }
    } else {
      const email = formData.email.trim();
      const { error, temporaryPassword } = await createTutor({
        full_name: formData.full_name.trim(),
        email,
        phone: formData.phone.trim() || null,
        bio: formData.bio.trim() || null,
        specializations: formData.specializations,
        qualifications: formData.qualifications.trim() || null,
        experience_years: formData.experience_years,
        hourly_rate: formData.hourly_rate,
      });
      if (error) {
        Alert.alert('Error', error || 'Failed to create tutor.');
        setSaving(false);
        return;
      }
      if (!temporaryPassword) {
        Alert.alert(
          'Temporary Password Missing',
          'Tutor was saved, but no temporary password was returned. Redeploy the admin-create-tutor function and try again.'
        );
        setSaving(false);
        return;
      }
      setCreatedTutorCredentials({
        email,
        password: temporaryPassword,
      });
    }

    setSaving(false);
    setModalVisible(false);
    await loadTutors(1, false);
  };

  const handleToggleActive = (tutor: TutorProfile) => {
    const action = tutor.is_active ? 'deactivate' : 'activate';
    Alert.alert(
      `${tutor.is_active ? 'Deactivate' : 'Activate'} Tutor`,
      `Are you sure you want to ${action} ${tutor.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: tutor.is_active ? 'Deactivate' : 'Activate',
          style: tutor.is_active ? 'destructive' : 'default',
          onPress: async () => {
            const { success, error } = await toggleTutorActive(tutor.id, !tutor.is_active);
            if (!success) {
              Alert.alert('Error', error || 'Failed to update tutor.');
            } else {
              await loadTutors(1, false);
            }
          },
        },
      ]
    );
  };

  const handleDelete = (tutor: TutorProfile) => {
    Alert.alert(
      'Delete Tutor',
      `Permanently delete ${tutor.full_name}? This will revoke their login access and cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { success, error } = await deleteTutor(tutor.id);
            if (!success) {
              Alert.alert('Error', error || 'Failed to delete tutor.');
            } else {
              await loadTutors(1, false);
            }
          },
        },
      ]
    );
  };

  const handleGenerateTemporaryPassword = (tutor: TutorProfile) => {
    Alert.alert(
      'Generate Temporary Password',
      `Generate a new temporary password for ${tutor.full_name}? The tutor must change it after signing in.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Generate',
          onPress: async () => {
            const { error, temporaryPassword } = await createTutor({
              full_name: tutor.full_name,
              email: tutor.email,
              phone: tutor.phone,
              bio: tutor.bio,
              specializations: tutor.specializations,
              qualifications: tutor.qualifications,
              experience_years: tutor.experience_years,
              hourly_rate: tutor.hourly_rate,
            });

            if (error || !temporaryPassword) {
              Alert.alert('Error', error || 'Failed to generate a temporary password.');
              return;
            }

            setCreatedTutorCredentials({
              email: tutor.email,
              password: temporaryPassword,
            });
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {createdTutorCredentials ? (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
          <View style={{ flex: 1 }}>
            <Text style={styles.successBannerText}>
              Tutor account created successfully!
            </Text>
            <Text style={[styles.successBannerText, { fontSize: 11, marginTop: 2 }]}>
              Send these login details to the tutor manually.
            </Text>
            <Text style={styles.credentialText}>Email: {createdTutorCredentials.email}</Text>
            <Text style={styles.credentialText}>Temporary Password: {createdTutorCredentials.password}</Text>
            <TouchableOpacity
              style={styles.copyCredentialsBtn}
              onPress={async () => {
                await Clipboard.setStringAsync(
                  `Kindleah InvePro Tutor Login\nEmail: ${createdTutorCredentials.email}\nTemporary Password: ${createdTutorCredentials.password}\nPlease sign in and change your password.`
                );
                Alert.alert('Copied', 'Tutor login details copied.');
              }}
            >
              <Ionicons name="copy-outline" size={14} color={COLORS.success} />
              <Text style={styles.copyCredentialsText}>Copy login details</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={() => setCreatedTutorCredentials(null)}>
            <Ionicons name="close" size={18} color={COLORS.success} />
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.controls}>
        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={18} color={COLORS.mediumGray} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search tutors..."
              placeholderTextColor={COLORS.mediumGray}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
            <Ionicons name="person-add" size={18} color={COLORS.white} />
            <Text style={styles.addButtonText}>Add</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterRow}>
          <Text style={styles.totalText}>{totalCount} tutor{totalCount !== 1 ? 's' : ''}</Text>
          <View style={styles.inactiveToggle}>
            <Text style={styles.inactiveLabel}>Show inactive</Text>
            <Switch
              value={showInactive}
              onValueChange={setShowInactive}
              trackColor={{ false: COLORS.lightGray, true: COLORS.primary + '60' }}
              thumbColor={showInactive ? COLORS.primary : COLORS.mediumGray}
            />
          </View>
        </View>
      </View>

      <FlatList
        data={tutors}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={tutors.length === 0 ? styles.emptyContent : undefined}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        renderItem={({ item }) => (
          <View style={[styles.tutorCard, !item.is_active && styles.tutorCardInactive]}>
            <View style={styles.cardHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {item.full_name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.tutorInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.tutorName}>{item.full_name}</Text>
                  <View style={[styles.statusBadge, item.is_active ? styles.activeBadge : styles.inactiveBadge]}>
                    <Text style={[styles.statusText, { color: item.is_active ? COLORS.success : COLORS.error }]}>
                      {item.is_active ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.tutorEmail}>{item.email}</Text>
                {item.phone ? <Text style={styles.tutorPhone}>{item.phone}</Text> : null}
              </View>
            </View>

            {item.bio ? (
              <Text style={styles.tutorBio} numberOfLines={2}>{item.bio}</Text>
            ) : null}

            {item.specializations.length > 0 && (
              <View style={styles.tagsRow}>
                {item.specializations.slice(0, 4).map((spec) => (
                  <View key={spec} style={styles.tag}>
                    <Text style={styles.tagText}>{spec}</Text>
                  </View>
                ))}
                {item.specializations.length > 4 && (
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>+{item.specializations.length - 4}</Text>
                  </View>
                )}
              </View>
            )}

            <View style={styles.metaRow}>
              {item.experience_years > 0 && (
                <View style={styles.metaItem}>
                  <Ionicons name="school-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.metaText}>{item.experience_years} yr{item.experience_years !== 1 ? 's' : ''} exp</Text>
                </View>
              )}
              {item.hourly_rate != null && (
                <View style={styles.metaItem}>
                  <Ionicons name="cash-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.metaText}>R{item.hourly_rate}/hr</Text>
                </View>
              )}
            </View>

            <View style={styles.cardActions}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.editBtn]}
                onPress={() => openEditModal(item)}
              >
                <Ionicons name="pencil" size={14} color={COLORS.primary} />
                <Text style={[styles.actionBtnText, { color: COLORS.primary }]}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.resetBtn]}
                onPress={() => handleGenerateTemporaryPassword(item)}
              >
                <Ionicons name="key-outline" size={14} color="#7C3AED" />
                <Text style={[styles.actionBtnText, { color: '#7C3AED' }]}>Password</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, item.is_active ? styles.deactivateBtn : styles.activateBtn]}
                onPress={() => handleToggleActive(item)}
              >
                <Ionicons
                  name={item.is_active ? 'pause-circle-outline' : 'play-circle-outline'}
                  size={14}
                  color={item.is_active ? COLORS.warning : COLORS.success}
                />
                <Text style={[styles.actionBtnText, { color: item.is_active ? COLORS.warning : COLORS.success }]}>
                  {item.is_active ? 'Pause' : 'Activate'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.deleteBtn]}
                onPress={() => handleDelete(item)}
              >
                <Ionicons name="trash-outline" size={14} color={COLORS.error} />
                <Text style={[styles.actionBtnText, { color: COLORS.error }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={56} color={COLORS.mediumGray} />
            <Text style={styles.emptyTitle}>No Tutors Found</Text>
            <Text style={styles.emptyText}>
              {searchQuery ? 'Try a different search term' : 'Tap "Add" to add your first tutor'}
            </Text>
          </View>
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={COLORS.primary} />
            </View>
          ) : null
        }
      />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingTutor ? 'Edit Tutor' : 'Add Tutor'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalClose}>
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Full Name *</Text>
              <TextInput
                style={styles.fieldInput}
                value={formData.full_name}
                onChangeText={(v) => setFormData((p) => ({ ...p, full_name: v }))}
                placeholder="e.g. Jane Smith"
                placeholderTextColor={COLORS.mediumGray}
              />

              <Text style={styles.fieldLabel}>Email *</Text>
              <TextInput
                style={[styles.fieldInput, editingTutor ? styles.fieldInputDisabled : null]}
                value={formData.email}
                onChangeText={editingTutor ? undefined : (v) => setFormData((p) => ({ ...p, email: v }))}
                placeholder="tutor@example.com"
                placeholderTextColor={COLORS.mediumGray}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!editingTutor}
              />
              {editingTutor ? (
                <Text style={styles.fieldNote}>Email cannot be changed. Use "Password" to generate a new temporary password.</Text>
              ) : (
                <View style={styles.infoBox}>
                  <Ionicons name="information-circle" size={16} color={COLORS.primary} />
                  <Text style={styles.infoBoxText}>
                    A temporary password will be generated. Copy it and send it to the tutor manually. The tutor must change it after signing in.
                  </Text>
                </View>
              )}

              <Text style={styles.fieldLabel}>Phone</Text>
              <TextInput
                style={styles.fieldInput}
                value={formData.phone}
                onChangeText={(v) => setFormData((p) => ({ ...p, phone: v }))}
                placeholder="+27 82 000 0000"
                placeholderTextColor={COLORS.mediumGray}
                keyboardType="phone-pad"
              />

              <Text style={styles.fieldLabel}>Bio</Text>
              <TextInput
                style={[styles.fieldInput, styles.textArea]}
                value={formData.bio}
                onChangeText={(v) => setFormData((p) => ({ ...p, bio: v }))}
                placeholder="Short description about the tutor..."
                placeholderTextColor={COLORS.mediumGray}
                multiline
                numberOfLines={3}
              />

              <Text style={styles.fieldLabel}>Specializations</Text>
              <View style={styles.specRow}>
                <TextInput
                  style={[styles.fieldInput, styles.specInput]}
                  value={specializationInput}
                  onChangeText={setSpecializationInput}
                  placeholder="e.g. Mathematics"
                  placeholderTextColor={COLORS.mediumGray}
                  onSubmitEditing={addSpecialization}
                  returnKeyType="done"
                />
                <TouchableOpacity style={styles.addSpecBtn} onPress={addSpecialization}>
                  <Ionicons name="add" size={20} color={COLORS.white} />
                </TouchableOpacity>
              </View>
              {formData.specializations.length > 0 && (
                <View style={styles.tagsRow}>
                  {formData.specializations.map((spec) => (
                    <TouchableOpacity
                      key={spec}
                      style={[styles.tag, styles.tagRemovable]}
                      onPress={() => removeSpecialization(spec)}
                    >
                      <Text style={styles.tagText}>{spec}</Text>
                      <Ionicons name="close-circle" size={14} color={COLORS.primary} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.fieldLabel}>Qualifications</Text>
              <TextInput
                style={styles.fieldInput}
                value={formData.qualifications}
                onChangeText={(v) => setFormData((p) => ({ ...p, qualifications: v }))}
                placeholder="e.g. BSc Mathematics, PGCE"
                placeholderTextColor={COLORS.mediumGray}
              />

              <View style={styles.rowFields}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Years Experience</Text>
                  <TextInput
                    style={styles.fieldInput}
                    value={String(formData.experience_years)}
                    onChangeText={(v) => setFormData((p) => ({ ...p, experience_years: parseInt(v) || 0 }))}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={COLORS.mediumGray}
                  />
                </View>
                <View style={{ width: 12 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Hourly Rate (R)</Text>
                  <TextInput
                    style={styles.fieldInput}
                    value={formData.hourly_rate != null ? String(formData.hourly_rate) : ''}
                    onChangeText={(v) => setFormData((p) => ({ ...p, hourly_rate: v ? parseFloat(v) : null }))}
                    keyboardType="decimal-pad"
                    placeholder="e.g. 250"
                    placeholderTextColor={COLORS.mediumGray}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                {saving ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.saveBtnText}>{editingTutor ? 'Update' : 'Add Tutor'}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },

  controls: { backgroundColor: COLORS.white, padding: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.offWhite,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.md,
    gap: 6,
  },
  addButtonText: { fontSize: 14, fontWeight: '700', color: COLORS.white },

  filterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalText: { fontSize: 13, color: COLORS.textSecondary },
  inactiveToggle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inactiveLabel: { fontSize: 13, color: COLORS.textSecondary },

  list: { flex: 1, padding: SPACING.md },
  emptyContent: { flexGrow: 1 },
  footerLoader: { paddingVertical: SPACING.md, alignItems: 'center' },

  tutorCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.small,
  },
  tutorCardInactive: { opacity: 0.65 },

  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 10 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  avatarText: { fontSize: 20, fontWeight: '900', color: COLORS.white },
  tutorInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  tutorName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: BORDER_RADIUS.full },
  activeBadge: { backgroundColor: COLORS.success + '20' },
  inactiveBadge: { backgroundColor: COLORS.error + '20' },
  statusText: { fontSize: 11, fontWeight: '700' },
  tutorEmail: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  tutorPhone: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },

  tutorBio: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 10, lineHeight: 18 },

  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
  },
  tagRemovable: { backgroundColor: COLORS.primary + '20' },
  tagText: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },

  metaRow: { flexDirection: 'row', gap: 16, marginBottom: 12 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: COLORS.textSecondary },

  cardActions: { flexDirection: 'row', gap: 8, borderTopWidth: 1, borderTopColor: COLORS.lightGray, paddingTop: 10 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.sm,
    gap: 4,
  },
  editBtn: { backgroundColor: COLORS.primary + '12' },
  resetBtn: { backgroundColor: '#7C3AED12' },
  deactivateBtn: { backgroundColor: COLORS.warning + '12' },
  activateBtn: { backgroundColor: COLORS.success + '12' },
  deleteBtn: { backgroundColor: COLORS.error + '12' },
  actionBtnText: { fontSize: 12, fontWeight: '600' },

  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.success + '15',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.success,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  successBannerText: { flex: 1, fontSize: 13, color: COLORS.success, fontWeight: '600' },
  credentialText: {
    fontSize: 12,
    color: COLORS.textPrimary,
    fontWeight: '700',
    marginTop: 4,
  },
  copyCredentialsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingVertical: 4,
  },
  copyCredentialsText: { fontSize: 12, color: COLORS.success, fontWeight: '700' },

  fieldInputDisabled: { backgroundColor: COLORS.lightGray, color: COLORS.mediumGray },
  fieldNote: { fontSize: 11, color: COLORS.textSecondary, marginTop: 4, fontStyle: 'italic' },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primary + '10',
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    marginTop: 6,
    gap: SPACING.xs,
  },
  infoBoxText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.primary,
    lineHeight: 16,
  },

  emptyContainer: { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginTop: SPACING.md },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContainer: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  modalClose: { padding: 4 },
  modalBody: { padding: SPACING.lg },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },

  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6, marginTop: 14 },
  fieldInput: {
    backgroundColor: COLORS.offWhite,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  specRow: { flexDirection: 'row', gap: 8 },
  specInput: { flex: 1 },
  addSpecBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    width: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowFields: { flexDirection: 'row' },

  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
  saveBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.white },
});
