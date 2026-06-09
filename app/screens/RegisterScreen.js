import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState } from 'react';
import { Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import API from '../services/api';
import eventBus from '../services/eventBus';

export default function RegisterScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [confirm, setConfirm] = useState('');
  const [gender, setGender] = useState('');
  const [showGenderDropdown, setShowGenderDropdown] = useState(false);

  const onRegister = async () => {
    if (password !== confirm) { alert('Passwords must match'); return; }
    try {
      const res = await API.post('/register', { email, password, name, gender });
      const user = res.data;
      try{ console.log('[SESSION] saving user', user.id); await AsyncStorage.setItem('userId', user.id); await AsyncStorage.setItem('userName', user.name || ''); await AsyncStorage.setItem('aiEnabled', String(user.ai_enabled || false)); await AsyncStorage.setItem('sessionActive','true'); console.log('[SESSION] saved user'); }catch(_e){}
      eventBus.emit('user_updated', { id: user.id, name: user.name, ai_enabled: user.ai_enabled });
      navigation.replace('Home', { userId: user.id, name: user.name });
    } catch (e) { console.warn(e); alert('Register failed'); }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create Account</Text>
      <TextInput placeholder="Name" style={styles.input} value={name} onChangeText={setName} />
      <TouchableOpacity style={[styles.input, { justifyContent: 'center' }]} onPress={() => setShowGenderDropdown(true)}>
        <Text style={{ color: gender ? '#fff' : '#f4f4f4ff' }}>{gender || 'Gender'}</Text>
      </TouchableOpacity>
      <TextInput placeholder="Email" style={styles.input} value={email} onChangeText={setEmail} />
      <TextInput placeholder="Password" secureTextEntry style={styles.input} value={password} onChangeText={setPassword} />
      <TextInput placeholder="Confirm Password" secureTextEntry style={styles.input} value={confirm} onChangeText={setConfirm} />
      <TouchableOpacity style={styles.button} onPress={onRegister}>
        <Text style={styles.buttonText}>Sign Up</Text>
      </TouchableOpacity>

      <Modal visible={showGenderDropdown} transparent animationType="fade">
        <TouchableOpacity style={{ flex:1, backgroundColor:'rgba(0,0,0,0.4)', justifyContent:'center', padding:20 }} onPress={() => setShowGenderDropdown(false)}>
          <View style={{ backgroundColor:'#0F172A', borderRadius:12, padding:8 }}>
            {['Male','Female','Prefer not to say'].map(opt => (
              <TouchableOpacity key={opt} style={{ padding:12 }} onPress={() => { setGender(opt); setShowGenderDropdown(false); }}>
                <Text style={{ color:'#E6EEF8' }}>{opt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center', padding: 16 },
  title: { fontSize: 28, color: '#3B82F6', marginBottom: 24, fontWeight: '700' },
  input: { width: '100%', padding: 12, borderRadius: 12, backgroundColor: '#1E293B', color: '#fff', marginBottom: 12 },
  button: { width: '100%', padding: 14, borderRadius: 12, backgroundColor: '#3B82F6', alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' }
});