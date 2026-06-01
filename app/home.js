import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import API from './services/api';

export default function HomePage(){
  const params = useLocalSearchParams();
  const router = useRouter();
  const userId = params.userId;
  const userName = params.name;
  const [aiEnabled, setAiEnabled] = useState(false);
  const [personality, setPersonality] = useState(null);

  useEffect(()=>{
    const load = async ()=>{
      if (userId){
        try{ const res = await API.get(`/personality/${userId}`); setPersonality(res.data); }catch(_e){ }
      }
    };
    load();
  }, [userId]);

  const toggle = async (val)=>{
    setAiEnabled(val);
    try{ await API.post('/toggle-ai', { user_id: userId, enabled: val }); }catch(e){ console.warn(e); }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.welcome}>Welcome back, {userName || 'User'}</Text>
        <View style={styles.row}>
          <Text style={styles.label}>AI Mode</Text>
          <Switch value={aiEnabled} onValueChange={toggle} thumbColor="#fff" trackColor={{false:'#111827', true:'#3B82F6'}} />
        </View>
        <Text style={styles.summary}>Personality summary:</Text>
        {personality ? (
          <Text style={{color:'#fff'}}>{`Kindness ${personality.kindness} • Humor ${personality.humor} • Confidence ${personality.confidence}`}</Text>
        ) : (
          <TouchableOpacity onPress={() => router.push({ pathname: '/personality', params: { userId } })}><Text style={{color:'#3B82F6'}}>Complete personality</Text></TouchableOpacity>
        )}
      </View>

      <View style={styles.quickRow}>
        <TouchableOpacity style={styles.quickCard} onPress={() => router.push({ pathname: '/contacts', params: { userId } })}><Text style={{color:'#fff'}}>Contacts</Text></TouchableOpacity>
        <TouchableOpacity style={styles.quickCard} onPress={() => router.push({ pathname: '/summary', params: { userId } })}><Text style={{color:'#fff'}}>Daily Summary</Text></TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', padding: 16 },
  card: { backgroundColor: '#0B1220', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8 },
  welcome: { color: '#fff', fontSize: 20, marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: '#fff' },
  summary: { color: '#9CA3AF', marginTop: 12 }
  ,
  quickRow: { flexDirection: 'row', marginTop: 12, justifyContent: 'space-between' },
  quickCard: { backgroundColor: '#1E293B', padding: 16, borderRadius: 12, width: '48%', alignItems: 'center' }
});
