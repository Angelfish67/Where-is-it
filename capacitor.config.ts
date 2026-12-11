import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ch.woischdas.app',
  appName: 'Daily Spot',
  webDir: 'www',
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#000000',
      showSpinner: false,
    },
    LocalNotifications: {
      iconColor: '#c8f73a',
    },
  },
};

export default config;
