import { useCallback, useEffect, useMemo, useState } from 'react';
import { StatusBar } from 'expo-status-bar';

import { initCues } from './src/cues';
import HistoryScreen from './src/screens/HistoryScreen';
import HomeScreen from './src/screens/HomeScreen';
import RatingScreen from './src/screens/RatingScreen';
import SessionScreen from './src/screens/SessionScreen';
import SummaryScreen from './src/screens/SummaryScreen';
import { countToday, streakDays } from './src/stats';
import {
  DEFAULT_SETTINGS,
  deleteSession,
  findPrevious,
  loadHistory,
  loadSettings,
  saveSession,
  saveSettings,
} from './src/storage';

// Five screens doesn't earn a navigation library, so this is a plain switch.
// Flow: home → session → rating → summary → home
export default function App() {
  const [screen, setScreen] = useState('home');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [history, setHistory] = useState([]);
  const [ready, setReady] = useState(false);

  // 'routine' | 'quick' — which shape of session is running.
  const [mode, setMode] = useState('routine');

  // A finished session hands over a *builder* rather than a session, because the
  // difficulty rating isn't known until the next screen.
  const [pendingBuilder, setPendingBuilder] = useState(null);
  const [saved, setSaved] = useState(null);
  const [previous, setPrevious] = useState(null);

  useEffect(() => {
    (async () => {
      const [loadedSettings, loadedHistory] = await Promise.all([loadSettings(), loadHistory()]);
      setSettings(loadedSettings);
      setHistory(loadedHistory);
      setReady(true);
      initCues();
    })();
  }, []);

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  // setState treats a bare function as an updater, hence the extra arrow.
  const handleFinish = useCallback((builder) => {
    setPendingBuilder(() => builder);
    setScreen('rating');
  }, []);

  const handleRating = useCallback(
    async (rating) => {
      if (!pendingBuilder) return;
      const session = pendingBuilder(rating);

      // Resolve the comparison target before the new session lands in history.
      setPrevious(findPrevious(history, { type: session.type, level: session.level }));

      const nextHistory = await saveSession(session);
      setHistory(nextHistory);
      setSaved(session);
      setPendingBuilder(null);
      setScreen('summary');
    },
    [history, pendingBuilder]
  );

  const handleDelete = useCallback(async (id) => {
    setHistory(await deleteSession(id));
  }, []);

  const start = useCallback((nextMode) => {
    setMode(nextMode);
    setScreen('session');
  }, []);

  const goHome = useCallback(() => {
    setSaved(null);
    setPrevious(null);
    setPendingBuilder(null);
    setScreen('home');
  }, []);

  const todayCount = useMemo(() => countToday(history), [history]);
  const streak = useMemo(() => streakDays(history), [history]);

  if (!ready) return <StatusBar style="light" />;

  return (
    <>
      <StatusBar style="light" />

      {screen === 'home' && (
        <HomeScreen
          settings={settings}
          history={history}
          todayCount={todayCount}
          streak={streak}
          onChangeLevel={(level) => updateSettings({ level })}
          onToggleSound={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
          onToggleHaptics={() => updateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
          onStartRoutine={() => start('routine')}
          onStartQuick={() => start('quick')}
          onOpenHistory={() => setScreen('history')}
        />
      )}

      {screen === 'session' && (
        <SessionScreen
          levelKey={settings.level}
          mode={mode}
          settings={settings}
          onFinish={handleFinish}
          onQuit={goHome}
        />
      )}

      {screen === 'rating' && <RatingScreen onSubmit={handleRating} />}

      {screen === 'summary' && saved && (
        <SummaryScreen
          session={saved}
          previous={previous}
          todayCount={todayCount}
          onDone={goHome}
        />
      )}

      {screen === 'history' && (
        <HistoryScreen history={history} onBack={() => setScreen('home')} onDelete={handleDelete} />
      )}
    </>
  );
}
