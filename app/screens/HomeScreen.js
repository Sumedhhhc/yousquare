import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import HomePage from '../home';
import eventBus from '../services/eventBus';

export default function HomeScreen(props) {
  // HomePage wrapper remains the same, but we attach event listeners inside
  useFocusEffect(() => {
    const onUpdate = async () => {
      try{
        const userId = await AsyncStorage.getItem('userId');
        if (!userId) return;
        // emit event to cause HomePage to reload via its existing useEffect tied to userId
        eventBus.emit('user_updated', { id: userId });
      }catch(_e){}
    };
    eventBus.on('personality_updated', onUpdate);
    eventBus.on('presence_update', onUpdate);
    eventBus.on('ai_toggle', onUpdate);
    eventBus.on('contacts_updated', onUpdate);
    return () => { eventBus.off('personality_updated', onUpdate); eventBus.off('presence_update', onUpdate); eventBus.off('ai_toggle', onUpdate); eventBus.off('contacts_updated', onUpdate); };
  });

  return <HomePage {...props} />;
}