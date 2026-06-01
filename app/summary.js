import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import API from './services/api';

export default function SummaryPage(){
  const params = useLocalSearchParams();
  const userId = params.userId;
  const [summary, setSummary] = useState(null);

  useEffect(()=>{
    const load = async ()=>{
      try{ const res = await API.get(`/summary/${userId}`); setSummary(res.data); }catch(e){ console.warn(e); }
    };
    load();
  }, [userId]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Daily Summary</Text>
      {summary ? (
        <View style={styles.card}>
          <Text style={{color:'#fff'}}>Messages handled: {summary.messages_handled}</Text>
          <Text style={{color:'#fff'}}>Contacts: {(summary.contacts || []).join(', ')}</Text>
          <Text style={{color:'#fff'}}>AI Summary: {JSON.stringify(summary.summary_ai)}</Text>
        </View>
      ) : (
        <Text style={{color:'#9CA3AF'}}>Loading...</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', padding: 16 },
  title: { color: '#3B82F6', fontSize: 24, marginBottom: 12 },
  card: { backgroundColor: '#0B1220', padding: 12, borderRadius: 12 }
});
