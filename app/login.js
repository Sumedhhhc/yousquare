import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import API from './services/api';

export default function LoginPage(){
  const router = useRouter();
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [loading,setLoading] = useState(false);

  const onLogin = async ()=>{
    setLoading(true);
    try{
      const res = await API.post('/login',{ email, password, name: '' });
      const user = res.data;
      router.replace({ pathname: '/home', params: { userId: user.id, name: user.name } });
    }catch(e){
      console.warn(e);
      alert('Login failed');
    }finally{ setLoading(false); }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>You²</Text>
      <TextInput placeholder="Email" style={styles.input} value={email} onChangeText={setEmail} />
      <TextInput placeholder="Password" secureTextEntry style={styles.input} value={password} onChangeText={setPassword} />
      <TouchableOpacity style={styles.button} onPress={onLogin}>
        <Text style={styles.buttonText}>{loading ? 'Signing in...' : 'Sign In'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => router.push('/register')}>
        <Text style={styles.link}>Create account</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center', padding: 16 },
  title: { fontSize: 48, color: '#3B82F6', marginBottom: 24, fontWeight: '700' },
  input: { width: '100%', padding: 12, borderRadius: 12, backgroundColor: '#1E293B', color: '#fff', marginBottom: 12 },
  button: { width: '100%', padding: 14, borderRadius: 12, backgroundColor: '#3B82F6', alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  link: { color: '#fff', marginTop: 12 }
});
