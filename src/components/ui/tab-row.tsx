import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Brand, Spacing, TouchTarget } from '@/constants/theme';

/** Onglets internes à un écran (Modules / Vidéo / …). */
export function TabRow<T extends string>({ tabs, active, onChange }: { tabs: readonly T[]; active: T; onChange: (tab: T) => void }) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {tabs.map((tab) => {
        const selected = active === tab;
        return (
          <TouchableOpacity
            key={tab}
            onPress={() => onChange(tab)}
            style={[styles.item, selected && styles.itemActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected }}>
            <ThemedText style={[styles.label, selected && styles.labelActive]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {tab}
            </ThemedText>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginTop: Spacing.two, borderBottomWidth: 1, borderBottomColor: '#e6e6e6' },
  item: { flex: 1, minHeight: TouchTarget, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  itemActive: { borderBottomColor: Brand.green },
  label: { fontSize: 14, lineHeight: 20, color: '#666' },
  labelActive: { color: Brand.green, fontWeight: '700' },
});
