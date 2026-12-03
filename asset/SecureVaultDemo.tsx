// 1.1 IMPORT SECTION
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { notify } from '@/lib/notify';
import { colors, radius, shadow } from '@/styles';

export default function SecureVaultDemo() {
  // 1.2 STATE DECLARATION
  const [tokenInput, setTokenInput] = useState('');
  const [storedToken, setStoredToken] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // 1.3 FUNCTION: SAVE TOKEN
  const saveToken = async () => {
    if (!tokenInput.trim()) {
      const msg = 'Masukkan token terlebih dahulu.';
      setStatusMessage(msg);
      notify('Error', msg);
      return;
    }

    try {
      if (Platform.OS === 'web') {
        localStorage.setItem('hero_license_token', tokenInput.trim());
        setTokenInput('');
        const msg = 'Token disimpan di localStorage browser (mode Web).';
        setStatusMessage(msg);
        notify('Berhasil', msg);
        return;
      }

      // 1. Simpan token ke Hardware Vault
      await SecureStore.setItemAsync('hero_license_token', tokenInput.trim());
      setTokenInput('');
      const msg = 'Token terenkripsi dan tersimpan di SecureStore.';
      setStatusMessage(msg);
      notify('Berhasil', msg);
    } catch (err: any) {
      setStatusMessage(`Gagal menyimpan: ${err.message}`);
      notify('Error', err.message);
    }
  };

  // 1.4 FUNCTION: LOAD TOKEN
  const loadToken = async () => {
    try {
      if (Platform.OS === 'web') {
        const token = localStorage.getItem('hero_license_token');
        setStoredToken(token);
        setStatusMessage(token ? 'Token dimuat dari localStorage.' : 'Tidak ada token tersimpan.');
        return;
      }

      // 2. Baca token dari Hardware Vault
      const token = await SecureStore.getItemAsync('hero_license_token');
      setStoredToken(token);
      setStatusMessage(token ? 'Token dimuat dari SecureStore.' : 'Tidak ada token di brankas.');
    } catch (err: any) {
      setStatusMessage(`Gagal memuat: ${err.message}`);
      notify('Error', err.message);
    }
  };

  // 1.5 FUNCTION: WIPE TOKEN
  const wipeToken = async () => {
    try {
      if (Platform.OS === 'web') {
        localStorage.removeItem('hero_license_token');
        setStoredToken(null);
        const msg = 'Token dihapus dari penyimpanan.';
        setStatusMessage(msg);
        notify('Dihapus', msg);
        return;
      }

      // 3. Hapus token dari Hardware Vault
      await SecureStore.deleteItemAsync('hero_license_token');
      setStoredToken(null);
      const msg = 'Token dihapus dari brankas.';
      setStatusMessage(msg);
      notify('Dihapus', msg);
    } catch (err: any) {
      setStatusMessage(`Gagal menghapus: ${err.message}`);
      notify('Error', err.message);
    }
  };

  // 1.6 MAIN UI RENDER
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>🔐</Text>
      <Text style={styles.title}>Brankas Token Terenkripsi</Text>
      <Text style={styles.subtitle}>Simpan token member GlowSpa Care dengan aman di perangkatmu.</Text>

      <View style={styles.badge}>
        <Text style={styles.badgeText}>
          Platform: {Platform.OS === 'web' ? 'Web Browser (localStorage)' : 'Mobile Native (SecureStore)'}
        </Text>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Masukkan token member..."
        placeholderTextColor="#9CA3AF"
        value={tokenInput}
        onChangeText={setTokenInput}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <TouchableOpacity style={styles.btnPrimary} onPress={saveToken} activeOpacity={0.85}>
        <Text style={styles.btnPrimaryText}>Simpan Token</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.btnSecondary} onPress={loadToken} activeOpacity={0.85}>
        <Text style={styles.btnSecondaryText}>Muat Token</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.btnDanger} onPress={wipeToken} activeOpacity={0.85}>
        <Text style={styles.btnDangerText}>Hapus Token</Text>
      </TouchableOpacity>

      {statusMessage && (
        <View style={styles.statusBox}>
          <Text style={styles.statusText}>{statusMessage}</Text>
        </View>
      )}

      {storedToken !== null && (
        <View style={styles.resultBox}>
          <Text style={styles.resultLabel}>ISI BRANKAS</Text>
          <Text style={styles.tokenText}>{storedToken || '(Kosong / Dihapus)'}</Text>
        </View>
      )}
    </View>
  );
}

// 1.7 STYLESHEET SECTION
const styles = StyleSheet.create({
  container: {
    padding: 22,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    width: '100%',
    ...shadow.card,
  },
  icon: { fontSize: 38, textAlign: 'center' },
  title: { color: colors.primaryDark, fontSize: 21, fontWeight: '800', marginTop: 6, textAlign: 'center' },
  subtitle: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 4, marginBottom: 14, lineHeight: 18 },
  badge: {
    backgroundColor: colors.goldSoft,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    marginBottom: 18,
    alignSelf: 'center',
  },
  badgeText: { color: '#7A5C14', fontSize: 11, fontWeight: '700' },
  input: {
    backgroundColor: colors.rose50,
    color: colors.text,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.rose200,
    marginBottom: 12,
    fontSize: 14,
  },
  btnPrimary: { backgroundColor: colors.primary, paddingVertical: 14, borderRadius: radius.pill, alignItems: 'center', marginBottom: 10 },
  btnPrimaryText: { color: colors.white, fontWeight: '800', fontSize: 14 },
  btnSecondary: { backgroundColor: colors.rose100, paddingVertical: 14, borderRadius: radius.pill, alignItems: 'center', marginBottom: 10 },
  btnSecondaryText: { color: colors.primaryDark, fontWeight: '800', fontSize: 14 },
  btnDanger: { backgroundColor: colors.white, paddingVertical: 14, borderRadius: radius.pill, alignItems: 'center', marginBottom: 10, borderWidth: 1, borderColor: colors.rose300 },
  btnDangerText: { color: colors.primary, fontWeight: '800', fontSize: 14 },
  statusBox: { marginTop: 6, padding: 12, backgroundColor: colors.rose50, borderRadius: radius.md, alignItems: 'center' },
  statusText: { color: colors.primaryDeep, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  resultBox: { marginTop: 14, padding: 14, backgroundColor: colors.goldSoft, borderRadius: radius.md, borderWidth: 1, borderColor: '#F1E2B5' },
  resultLabel: { color: '#7A5C14', fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 4 },
  tokenText: { color: colors.text, fontSize: 15, fontWeight: '700', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
});
