import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import PredictScreen from './src/screens/PredictScreen';
import { loadSession } from './src/utils/sessionStore';

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadSession().finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0d0d1a', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#a855f7" />
      </View>
    );
  }

  return <PredictScreen />;
}
