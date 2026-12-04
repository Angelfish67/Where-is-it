import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ch.woischdas.app',
  appName: "Where's That?",
  webDir: 'www',
  plugins: {
    SplashScreen: {
      // The app hides it as soon as the settings are loaded (AppComponent)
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
