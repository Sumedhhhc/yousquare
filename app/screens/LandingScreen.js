import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function LandingScreen({ navigation }) {
  const goToRegister = () => {
    console.log('LandingScreen: Get Started pressed, navigating to Register');
    if (navigation && typeof navigation.navigate === 'function') {
      navigation.navigate('Register');
    } else {
      console.warn('LandingScreen: navigation prop missing');
    }
  };

  const goToLogin = () => {
    console.log('LandingScreen: Login pressed, navigating to Login');
    if (navigation && typeof navigation.navigate === 'function') {
      navigation.navigate('Login');
    } else {
      console.warn('LandingScreen: navigation prop missing');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>You²</Text>
      <Text style={styles.tagline}>Not Just AI. It's You — Reimagined.</Text>
      <Text style={styles.description}>A personalized AI companion that reflects you.</Text>

      <TouchableOpacity style={styles.primary} onPress={goToRegister}>
        <Text style={styles.primaryText}>Get Started</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.link} onPress={goToLogin}>
        <Text style={styles.linkText}>Login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center', padding: 24 },
  logo: { fontSize: 64, color: '#3B82F6', fontWeight: '900', marginBottom: 8 },
  tagline: { fontSize: 18, color: '#E6EEF8', marginBottom: 8 },
  description: { color: '#9CA3AF', textAlign: 'center', marginBottom: 20 },
  primary: { backgroundColor: '#3B82F6', paddingVertical: 14, paddingHorizontal: 40, borderRadius: 12, marginBottom: 12 },
  primaryText: { color: '#fff', fontWeight: '700' },
  link: { padding: 12 },
  linkText: { color: '#fff' },
});
