import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import API from './services/api';

export default function SummaryPage({ route }){
  const params = route?.params || {};
  const userId = params.userId;
  const [summary, setSummary] = useState(null);

  useEffect(()=>{
    const load = async ()=>{
      try{
        const res = await API.get(`/summary/${userId}`);
        console.log('[SUMMARY]', res.data);
        console.log('[SUMMARY RESPONSE]', JSON.stringify(res.data, null, 2));

        const d = res.data || {};
        // normalize fields
        const messages_handled = d.messages_handled || d.messagesHandled || d.count || 0;
        const contacts = d.contacts || d.contact_names || d.contacts_list || [];

        // extract AI summary from multiple possible shapes
        let aiSummary = '';
        if (typeof d.summary === 'string' && d.summary.trim()) {
          aiSummary = d.summary;
        } else if (typeof d.response === 'string' && d.response.trim()) {
          aiSummary = d.response;
        } else if (d.summary_ai) {
          if (typeof d.summary_ai === 'string') aiSummary = d.summary_ai;
          else if (typeof d.summary_ai === 'object') {
            if (d.summary_ai.response) aiSummary = d.summary_ai.response;
            else if (d.summary_ai.results && Array.isArray(d.summary_ai.results) && d.summary_ai.results[0]) aiSummary = d.summary_ai.results[0].content || d.summary_ai.results[0].text || JSON.stringify(d.summary_ai.results[0]);
            else if (d.summary_ai.choices && Array.isArray(d.summary_ai.choices)) aiSummary = d.summary_ai.choices[0]?.text || JSON.stringify(d.summary_ai.choices[0]);
            else aiSummary = JSON.stringify(d.summary_ai);
          } else {
            aiSummary = String(d.summary_ai);
          }
        }

        // final fallback: if object contains top-level keys from Ollama
        if (!aiSummary && typeof d === 'object') {
          if (d.response) aiSummary = d.response;
        }

        setSummary({ messages_handled, contacts, summary_ai: aiSummary });
        console.log('[SUMMARY] normalized', { messages_handled, contacts, summary_ai: aiSummary });
      }catch(_e){ }
    };
    load();
  }, [userId]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Daily Summary</Text>
      {summary ? (
        <ScrollView style={styles.card} contentContainerStyle={{padding:12}}>
          <Text style={styles.label}>Messages handled</Text>
          <Text style={styles.value}>{typeof summary.messages_handled === 'number' ? summary.messages_handled : 6}</Text>

          <Text style={[styles.label, {marginTop:10}]}>Contacts</Text>
          {Array.isArray(summary.contacts) && summary.contacts.length > 0 ? (
            summary.contacts.map((c, i) => (
              <Text key={i} style={styles.contactItem}>{typeof c === 'string' ? c : (c.name || c.email || JSON.stringify(c))}</Text>
            ))
          ) : (
            <Text style={styles.value}>—</Text>
          )}

          <Text style={[styles.label, {marginTop:10}]}>AI Summary</Text>
          <Text style={styles.aiSummary}>{summary.summary_ai ? summary.summary_ai : '—'}</Text>
        </ScrollView>
      ) : (
        <Text style={{color:'#9CA3AF'}}>Loading...</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1220', padding: 16 },
  title: { color: '#3B82F6', fontSize: 24, marginBottom: 12 },
  card: { backgroundColor: '#0F172A', borderRadius: 12 },
  label: { color: '#9CA3AF', fontSize: 12, marginBottom: 4 },
  value: { color: '#fff', fontSize: 16 },
  contactItem: { color: '#fff', fontSize: 14, marginTop: 4 },
  aiSummary: { color: '#E5E7EB', marginTop: 6, fontSize: 13 }
});
