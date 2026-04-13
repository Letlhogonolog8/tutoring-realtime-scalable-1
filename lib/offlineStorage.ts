import AsyncStorage from '@react-native-async-storage/async-storage';

const DRAFT_BOOKING_KEY = '@draft_booking';
const DRAFT_CONTACT_KEY = '@draft_contact';

export async function saveDraftBooking(data: any) {
  try {
    await AsyncStorage.setItem(DRAFT_BOOKING_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save draft booking', e);
  }
}

export async function getDraftBooking() {
  try {
    const draft = await AsyncStorage.getItem(DRAFT_BOOKING_KEY);
    return draft ? JSON.parse(draft) : null;
  } catch (e) {
    console.error('Failed to load draft booking', e);
    return null;
  }
}

export async function clearDraftBooking() {
  try {
    await AsyncStorage.removeItem(DRAFT_BOOKING_KEY);
  } catch (e) {
    console.error('Failed to clear draft booking', e);
  }
}

export async function saveDraftContact(data: any) {
  try {
    await AsyncStorage.setItem(DRAFT_CONTACT_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save draft contact', e);
  }
}

export async function getDraftContact() {
  try {
    const draft = await AsyncStorage.getItem(DRAFT_CONTACT_KEY);
    return draft ? JSON.parse(draft) : null;
  } catch (e) {
    console.error('Failed to load draft contact', e);
    return null;
  }
}

export async function clearDraftContact() {
  try {
    await AsyncStorage.removeItem(DRAFT_CONTACT_KEY);
  } catch (e) {
    console.error('Failed to clear draft contact', e);
  }
}
