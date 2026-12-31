import { Colors } from '@/constants/theme';

/** L'app est en mode clair uniquement (voir `userInterfaceStyle` dans app.json) : ses écrans sont dessinés sur fond blanc. */
export function useTheme() {
  return Colors.light;
}
