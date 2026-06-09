import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import AppNavigator from './navigation/AppNavigator';

const navigationRef = createNavigationContainerRef();

export default function App() {
  return (
    <NavigationContainer ref={navigationRef}>
      <AppNavigator />
    </NavigationContainer>
  );
}