import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import API from './services/api';

export default function RegisterPage({ navigation }){
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [name,setName] = useState('');
  const [confirm,setConfirm] = useState('');

  const onRegister = async ()=>{
    if(password !== confirm){ alert('Passwords must match'); return; }
    try{
      const res = await API.post('/register',{ email, password, name });
      const user = res.data;
      navigation.replace('Home', { userId: user.id, name: user.name });
    }catch(e){ console.warn(e); alert('Register failed'); }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create Account</Text>
      <TextInput placeholder="Name" style={styles.input} value={name} onChangeText={setName} />
      <TextInput placeholder="Email" style={styles.input} value={email} onChangeText={setEmail} />
      <TextInput placeholder="Password" secureTextEntry style={styles.input} value={password} onChangeText={setPassword} />
      <TextInput placeholder="Confirm Password" secureTextEntry style={styles.input} value={confirm} onChangeText={setConfirm} />
      <TouchableOpacity style={styles.button} onPress={onRegister}>
        <Text style={styles.buttonText}>Sign Up</Text>
      </TouchableOpacity>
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
