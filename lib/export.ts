import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';

export interface ExportColumn {
  key: string;
  label: string;
  format?: (value: any) => string;
}

export async function exportToCSV<T extends Record<string, any>>(
  data: T[],
  columns: ExportColumn[],
  filename: string
): Promise<void> {
  try {
    if (data.length === 0) {
      Alert.alert('No Data', 'There is no data to export.');
      return;
    }

    // Create CSV header
    const header = columns.map((col) => `"${col.label}"`).join(',');

    // Create CSV rows
    const rows = data.map((item) => {
      return columns
        .map((col) => {
          const value = item[col.key];
          const formatted = col.format ? col.format(value) : value;
          const stringValue = formatted != null ? String(formatted) : '';
          // Escape quotes and wrap in quotes
          return `"${stringValue.replace(/"/g, '""')}"`;
        })
        .join(',');
    });

    // Combine header and rows
    const csv = [header, ...rows].join('\n');

    // Save to file
    const fileUri = `${FileSystem.documentDirectory}${filename}`;
    await FileSystem.writeAsStringAsync(fileUri, csv, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    // Share the file
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: `Export ${filename}`,
        UTI: 'public.comma-separated-values-text',
      });
    } else {
      Alert.alert('Success', `File saved to: ${fileUri}`);
    }
  } catch (error: any) {
    console.error('Export error:', error);
    Alert.alert('Export Failed', error.message || 'Unable to export data');
  }
}

export function formatDate(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-ZA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString('en-ZA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatCurrency(amount: number | null): string {
  if (amount == null) return 'R0.00';
  return `R${amount.toFixed(2)}`;
}
