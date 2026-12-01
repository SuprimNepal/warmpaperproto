import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.warmpaper.app',
  appName: 'Warm Paper',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  android: {
    backgroundColor: '#FAF6F0',
    allowMixedContent: true,
  },
};

export default config;


