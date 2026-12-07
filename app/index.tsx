import { View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";

export default function Home() {
  const router = useRouter();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Native Device Access</Text>
      <Text style={styles.subtitle}>Contoh akses fitur perangkat menggunakan Expo</Text>

      <Pressable style={styles.button} onPress={() => router.push("/camera")}>
        <Text style={styles.buttonText}>Camera</Text>
      </Pressable>
      <Pressable style={styles.button} onPress={() => router.push("/location")}>
        <Text style={styles.buttonText}>Location / GPS</Text>
      </Pressable>
      <Pressable style={styles.button} onPress={() => router.push("/document")}>
        <Text style={styles.buttonText}>Document Picker</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "flex-end", padding: 20, paddingBottom: 60, backgroundColor: "#f2f2f2" },
  title: { fontSize: 24, fontWeight: "800", marginBottom: 4 },
  subtitle: { fontSize: 13, color: "#555", marginBottom: 20 },
  button: { backgroundColor: "#222", padding: 14, borderRadius: 10, marginBottom: 10, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "700" },
});
