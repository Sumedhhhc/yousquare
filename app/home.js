import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import API from './services/api';

export default function HomePage({ navigation, route }){
  const params = route?.params || {};
  const userId = params.userId;
  const userName = params.name;
  const [aiEnabled, setAiEnabled] = useState(false);
  const [cloneReady, setCloneReady] = useState(false);

  useEffect(()=>{
    const load = async ()=>{
      if (userId){
        try{
          const res = await API.get(`/user/${userId}`);
          if(res.data?.ai_enabled) setAiEnabled(res.data.ai_enabled);
        }catch(_e){ }

        // check personality existence
        try{
          const p = await API.get(`/personality/${userId}`);
          if (p?.data) setCloneReady(true);
          else setCloneReady(false);
        }catch(err){
          // if 404 or other error, treat as not configured
          setCloneReady(false);
        }
      }
    };
    load();
  }, [userId]);

  const toggle = async (val)=>{
    // Prevent enabling AI if personality is not configured
    if (val === true && !cloneReady){
      Alert.alert('Please complete Personality Setup first.');
      return;
    }

    // Call backend first, only update local state after success
    try{
      await API.post('/toggle-ai', { user_id: userId, enabled: val });
      setAiEnabled(val);
    }catch(err){
      console.error('Failed to toggle AI mode', err);
      // keep previous state (do not update)
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcome}>Welcome, {userName || 'User'}</Text>
        <View style={styles.aiRow}><Text style={styles.aiLabel}>AI Mode</Text><Switch value={aiEnabled} onValueChange={toggle} thumbColor="#fff" trackColor={{false:'#111827', true:'#3B82F6'}} /></View>
      </View>

      {/* Status card */}
      <View style={styles.statusCard}>
        <Text style={styles.statusTitle}>You² Clone Status</Text>
        {cloneReady ? (
          <View>
            <Text style={styles.statusLine}>✓ Personality Configured</Text>
            <Text style={styles.statusLine}>✓ AI Clone Ready</Text>
          </View>
        ) : (
          <View>
            <Text style={styles.statusLine}>⚠ Personality Setup Required</Text>
            <Text style={styles.statusNote}>Complete Personality Profile to activate your clone</Text>
          </View>
        )}
        <Text style={[styles.statusLine, { marginTop: 8 }]}>AI Mode: {aiEnabled ? 'ON' : 'OFF'}</Text>
      </View>

      <View style={styles.grid}>
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Personality', { userId, name: userName })}>
          <Text style={styles.cardTitle}>Setup Your You²</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Contacts', { userId })}>
          <Text style={styles.cardTitle}>Chats & Contacts</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Summary', { userId })}>
          <Text style={styles.cardTitle}>Activity History</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Personality', { userId, name: userName })}>
          <Text style={styles.cardTitle}>Personality Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', padding: 16 },
  header: { marginBottom: 16 },
  welcome: { color: '#E6EEF8', fontSize: 20, fontWeight: '700' },
  aiRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  aiLabel: { color: '#9CA3AF' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  card: { width: '48%', backgroundColor: '#0F172A', padding: 16, borderRadius: 12, marginBottom: 12 },
  cardTitle: { color: '#E6EEF8', fontWeight: '700' },

  statusCard: { width: '100%', backgroundColor: '#0B1220', padding: 12, borderRadius: 12, marginBottom: 12 },
  statusTitle: { color: '#3B82F6', fontWeight: '700', marginBottom: 8 },
  statusLine: { color: '#E6EEF8', fontWeight: '600' },
  statusNote: { color: '#94A3B8' },
});
