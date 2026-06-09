import { registerRootComponent } from 'expo';
import App from './App';

// Lightweight wrapper so if Metro scans app/index.js it registers the correct root.
registerRootComponent(App);
