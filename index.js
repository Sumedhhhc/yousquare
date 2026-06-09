import { registerRootComponent } from 'expo';
import App from './app/App';

// This will ensure the app registers correctly across native and web and prevents
// the Expo dev server from injecting the Expo Router root when we want to use
// our custom React Navigation App component.
registerRootComponent(App);
