import AsyncStorage from '@react-native-async-storage/async-storage';
import Slider from '@react-native-community/slider';
import { useEffect, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import API from '../services/api';
import eventBus from '../services/eventBus';

const traitList = [
  { key: 'kindness', label: 'Kindness', desc: 'How kind and caring are you when talking to others?' },
  { key: 'patience', label: 'Patience', desc: 'How patient are you during conversations?' },
  { key: 'humor', label: 'Humor', desc: 'How often do you joke and make conversations fun?' },
  { key: 'sarcasm', label: 'Sarcasm', desc: 'How sarcastic are you?' },
  { key: 'formality', label: 'Formality', desc: 'How formal is your communication style?' },
  { key: 'confidence', label: 'Confidence', desc: 'How confident are you while speaking?' },
  { key: 'helpfulness', label: 'Helpfulness', desc: 'How willing are you to help others?' },
  { key: 'anger', label: 'Anger', desc: 'How easily do you get angry?' },
];

const communicationOptions = ['Friendly', 'Professional', 'Casual', 'Direct'];
const decisionOptions = ['Emotional', 'Logical', 'Balanced'];

export default function PersonalityScreen({ navigation, route }) {
  const userId = route?.params?.userId;
  const [values, setValues] = useState({
    kindness: 5,
    patience: 5,
    humor: 5,
    sarcasm: 5,
    formality: 5,
    confidence: 5,
    helpfulness: 5,
    anger: 1,
  });
  const [communicationStyle, setCommunicationStyle] = useState(communicationOptions[0]);
  const [decisionStyle, setDecisionStyle] = useState(decisionOptions[2]);
  const [bio, setBio] = useState('');
  const [goals, setGoals] = useState('');
  const [cloneInstructions, setCloneInstructions] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCommDropdown, setShowCommDropdown] = useState(false);
  const [showDecisionDropdown, setShowDecisionDropdown] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!userId) return;
      try {
        const res = await API.get(`/personality/${userId}`);
        const doc = res.data;
        if (doc) {
          setValues(prev => ({ ...prev,
            kindness: doc.kindness ?? prev.kindness,
            patience: doc.patience ?? prev.patience,
            humor: doc.humor ?? prev.humor,
            sarcasm: doc.sarcasm ?? prev.sarcasm,
            formality: doc.formality ?? prev.formality,
            confidence: doc.confidence ?? prev.confidence,
            helpfulness: doc.helpfulness ?? prev.helpfulness,
            anger: doc.anger ?? prev.anger,
          }));
          setCommunicationStyle(doc.communication_style || communicationOptions[0]);
          setDecisionStyle(doc.decision_style || decisionOptions[2]);
          setBio(doc.bio || '');
          setGoals(doc.goals || '');
          setCloneInstructions(doc.clone_instructions || '');
        }
      } catch (e) {
        // not found is okay, otherwise warn
        // console.warn(e);
      }
    };
    load();
  }, [userId]);

  const setTrait = (key, val) => setValues(v => ({ ...v, [key]: Math.max(1, Math.min(10, Math.round(val))) }));

  const onSave = async () => {
    if (!userId) { Alert.alert('Error', 'No user id found. Please login again.'); return; }
    setLoading(true);
    const payload = {
      user_id: userId,
      ...values,
      communication_style: communicationStyle,
      decision_style: decisionStyle,
      bio,
      goals,
      clone_instructions: cloneInstructions,
    };
    try {
      await API.post('/personality', payload);
      Alert.alert('Success', 'Personality saved');
      try{ await AsyncStorage.setItem('cloneReady', 'true'); eventBus.emit('personality_updated', { user_id: userId }); }catch(_e){}
      navigation.navigate('Home', { userId, name: route?.params?.name });
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Failed to save personality');
    } finally { setLoading(false); }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>Personality Profile</Text>

      {traitList.map((t) => (
        <View key={t.key} style={styles.traitRow}>
          <View style={styles.traitHeader}>
            <Text style={styles.traitLabel}>{t.label}</Text>
            <Text style={styles.traitValue}>{values[t.key]}</Text>
          </View>
          <Text style={styles.traitDesc}>{t.desc}</Text>
          <Slider
            style={{ width: '100%', height: 40 }}
            minimumValue={1}
            maximumValue={10}
            step={1}
            minimumTrackTintColor="#3B82F6"
            maximumTrackTintColor="#94A3B8"
            thumbTintColor="#fff"
            value={values[t.key]}
            onValueChange={(v) => setTrait(t.key, v)}
          />
        </View>
      ))}

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Communication Style</Text>
        <TouchableOpacity style={styles.picker} onPress={() => setShowCommDropdown(true)}>
          <Text style={styles.pickerText}>{communicationStyle}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Decision Making Style</Text>
        <TouchableOpacity style={styles.picker} onPress={() => setShowDecisionDropdown(true)}>
          <Text style={styles.pickerText}>{decisionStyle}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Bio</Text>
        <TextInput style={styles.textarea} value={bio} onChangeText={setBio} placeholder="Describe yourself in a few sentences." placeholderTextColor="#94A3B8" multiline />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Goals</Text>
        <TextInput style={styles.textarea} value={goals} onChangeText={setGoals} placeholder="What are your major goals?" placeholderTextColor="#94A3B8" multiline />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Clone Instructions</Text>
        <TextInput style={styles.textarea} value={cloneInstructions} onChangeText={setCloneInstructions} placeholder="Special notes for your AI clone." placeholderTextColor="#94A3B8" multiline />
      </View>

      <TouchableOpacity style={styles.saveButton} onPress={onSave} disabled={loading}>
        <Text style={styles.saveButtonText}>{loading ? 'Saving...' : 'Save My Personality'}</Text>
      </TouchableOpacity>

      {/* Communication dropdown modal */}
      <Modal visible={showCommDropdown} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setShowCommDropdown(false)}>
          <View style={styles.modalContent}>
            {communicationOptions.map((opt) => (
              <TouchableOpacity key={opt} style={styles.modalItem} onPress={() => { setCommunicationStyle(opt); setShowCommDropdown(false); }}>
                <Text style={styles.modalItemText}>{opt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Decision dropdown modal */}
      <Modal visible={showDecisionDropdown} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setShowDecisionDropdown(false)}>
          <View style={styles.modalContent}>
            {decisionOptions.map((opt) => (
              <TouchableOpacity key={opt} style={styles.modalItem} onPress={() => { setDecisionStyle(opt); setShowDecisionDropdown(false); }}>
                <Text style={styles.modalItemText}>{opt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#0F172A', paddingBottom: 40 },
  header: { color: '#3B82F6', fontSize: 24, fontWeight: '700', marginBottom: 12 },
  traitRow: { marginBottom: 12, backgroundColor: 'transparent' },
  traitHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  traitLabel: { color: '#E6EEF8', fontWeight: '700' },
  traitValue: { color: '#9CA3AF' },
  traitDesc: { color: '#94A3B8', marginBottom: 6 },
  fieldGroup: { marginBottom: 12 },
  label: { color: '#E6EEF8', fontWeight: '700', marginBottom: 6 },
  picker: { width: '100%', padding: 12, borderRadius: 12, backgroundColor: '#1E293B' },
  pickerText: { color: '#fff' },
  textarea: { width: '100%', minHeight: 80, padding: 12, borderRadius: 12, backgroundColor: '#1E293B', color: '#fff', textAlignVertical: 'top' },
  saveButton: { width: '100%', padding: 14, borderRadius: 12, backgroundColor: '#3B82F6', alignItems: 'center', marginTop: 8 },
  saveButtonText: { color: '#fff', fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#0F172A', borderRadius: 12, padding: 8 },
  modalItem: { padding: 12 },
  modalItemText: { color: '#E6EEF8' },
});