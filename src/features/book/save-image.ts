/**
 * Saves a book image where the user chooses (Android's folder picker, Storage Access Framework):
 * no permission and no extra native module.
 */
import { Asset } from 'expo-asset';
import { Directory, File } from 'expo-file-system';
import { Alert, Platform, ToastAndroid } from 'react-native';

import { BOOK_IMAGES } from '@/content/generated/book-images';
import { i18n } from '@/core/i18n';

const t = i18n.t.bind(i18n);

/** "…/2019/05/SCHEMA-2-LE-REGARD-PANORAMIQUE.png" → "SCHEMA-2-LE-REGARD-PANORAMIQUE.png" */
const fileName = (url: string) => decodeURIComponent(url.split('/').at(-1) ?? 'image.png');

async function imageBytes(url: string): Promise<Uint8Array> {
  const embedded = BOOK_IMAGES[url];
  if (embedded) {
    try {
      const asset = await Asset.fromModule(embedded).downloadAsync();
      if (asset.localUri) return await new File(asset.localUri).bytes();
    } catch {
      // Fall back to the site.
    }
  }
  let res = await fetch(url);
  // Some files are stored on the site with decomposed accents.
  if (!res.ok) res = await fetch(url.normalize('NFD'));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

const notify = (message: string) =>
  Platform.OS === 'android' ? ToastAndroid.show(message, ToastAndroid.SHORT) : Alert.alert(message);

/** Asks for a folder, then writes the image there. Cancelling the picker does nothing. */
export async function saveBookImage(url: string) {
  let directory: Directory;
  try {
    directory = await Directory.pickDirectoryAsync();
  } catch {
    return; // Picker cancelled.
  }
  try {
    const bytes = await imageBytes(url);
    // An existing name gets a " (1)" suffix from Android.
    await directory.createFile(fileName(url), 'image/png').write(bytes);
    notify(t('book.image.saved', { folder: directory.name }));
  } catch {
    notify(t('book.image.saveFailed'));
  }
}
