import { ThemedText } from '@/components/themed-text';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { Brand, Spacing } from '@/constants/theme';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function DocumentViewerScreen() {
  const { uri, title } = useLocalSearchParams<{ uri: string; title?: string }>();

  return (
    <Screen tabs>
      <ScreenHeader title={title || 'Document'} />

      {uri ? (
        <WebView
          style={styles.webview}
          source={{ uri }}
          originWhitelist={['*']}
          allowFileAccess
          allowUniversalAccessFromFileURLs
          allowingReadAccessToURL={uri}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator color={Brand.green} size="large" />
            </View>
          )}
        />
      ) : (
        <ThemedText style={styles.emptyText}>Document introuvable.</ThemedText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  webview: { flex: 1, width: '100%' },
  loadingOverlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
  emptyText: { color: '#666', textAlign: 'center', marginTop: Spacing.four },
});
