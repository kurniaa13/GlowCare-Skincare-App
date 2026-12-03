// Route /modul4-vault: Codelab 1 Modul 4 (Brankas Terenkripsi).
import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SecureVaultDemo from '@/asset/SecureVaultDemo';
import { colors } from '@/styles';

export default function VaultScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <SecureVaultDemo />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.rose50 },
  content: { padding: 20, justifyContent: 'center', flexGrow: 1, maxWidth: 480, width: '100%', alignSelf: 'center' },
});
