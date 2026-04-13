import AsyncStorage from '@react-native-async-storage/async-storage';

const RATE_LIMIT_KEY = '@rate_limit_';

export async function checkRateLimit(key: string, cooldownSeconds: number = 30): Promise<boolean> {
  try {
    const lastSubmit = await AsyncStorage.getItem(RATE_LIMIT_KEY + key);
    if (!lastSubmit) return true;
    
    const elapsed = Date.now() - parseInt(lastSubmit, 10);
    return elapsed >= cooldownSeconds * 1000;
  } catch (e) {
    return true;
  }
}

export async function setRateLimit(key: string) {
  try {
    await AsyncStorage.setItem(RATE_LIMIT_KEY + key, Date.now().toString());
  } catch (e) {
    console.error('Failed to set rate limit', e);
  }
}

export async function getRemainingCooldown(key: string, cooldownSeconds: number = 30): Promise<number> {
  try {
    const lastSubmit = await AsyncStorage.getItem(RATE_LIMIT_KEY + key);
    if (!lastSubmit) return 0;
    
    const elapsed = Date.now() - parseInt(lastSubmit, 10);
    const remaining = cooldownSeconds * 1000 - elapsed;
    return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
  } catch (e) {
    return 0;
  }
}
