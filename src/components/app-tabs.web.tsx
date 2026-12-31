import { TabList, Tabs, TabSlot, TabTrigger, TabTriggerSlotProps } from 'expo-router/ui';
import { SymbolView, SymbolViewProps } from 'expo-symbols';
import { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ICON, sym } from '@/constants/icons';
import { Brand, MaxContentWidth } from '@/constants/theme';

/** Barre d'onglets web : en bas et dans le flux, elle ne recouvre jamais le contenu. */
export default function AppTabs() {
  return (
    <Tabs style={styles.root}>
      <TabSlot style={styles.slot} />
      <TabList style={styles.bar}>
        <TabTrigger name="home" href="/home" asChild>
          <TabButton icon={sym('house.fill', 'home')}>Accueil</TabButton>
        </TabTrigger>
        <TabTrigger name="formations" href="/formations" asChild>
          <TabButton icon={ICON.book}>Formations</TabButton>
        </TabTrigger>
        <TabTrigger name="mes-projets" href="/mes-projets" asChild>
          <TabButton icon={sym('checklist', 'checklist')}>Mes projets</TabButton>
        </TabTrigger>
        <TabTrigger name="profil" href="/profil" asChild>
          <TabButton icon={ICON.person}>Profil</TabButton>
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

function TabButton({ children, isFocused, icon, ...props }: TabTriggerSlotProps & { icon: SymbolViewProps['name'] }) {
  const color = isFocused ? Brand.green : '#60646C';
  return (
    <Pressable {...(props as unknown as ComponentProps<typeof Pressable>)} style={styles.button}>
      <SymbolView tintColor={color} name={icon} size={24} />
      <ThemedText style={[styles.label, { color }]}>{children}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  slot: { flex: 1 },
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e6e6e6',
  },
  button: { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
});
