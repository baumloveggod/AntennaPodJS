// ─────────────────────────────────────────────
//  Global Audio Service – Singleton Player
//  Läuft weiter wenn App minimiert oder Screen wechselt
// ─────────────────────────────────────────────
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { AppState } from 'react-native';
import { usePlayerStore } from '../store';

let _player = null;
let _statusInterval = null;
let _appStateSubscription = null;

// Audio-Modus einmalig setzen
async function initAudioMode() {
  try {
    await setAudioModeAsync({
      playsInSilentModeIOS: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
  } catch (e) {
    console.warn('[AudioService] setAudioMode error:', e.message);
  }
}

function startStatusPolling() {
  stopStatusPolling();
  _statusInterval = setInterval(() => {
    if (!_player) return;
    try {
      const store = usePlayerStore.getState();
      store.setPlaying(_player.playing ?? false);
      store.setPosition((_player.currentTime ?? 0) * 1000);
      store.setDuration((_player.duration ?? 0) * 1000);

      // Episode als gehört markieren wenn fertig
      if (_player.currentTime > 0 && _player.duration > 0) {
        const progress = _player.currentTime / _player.duration;
        if (progress >= 0.95) {
          store.markCurrentPlayed();
        }
      }
    } catch {}
  }, 500);
}

function stopStatusPolling() {
  if (_statusInterval) {
    clearInterval(_statusInterval);
    _statusInterval = null;
  }
}

// AppState-Listener: Audio im Hintergrund weiterspielen
function setupAppStateListener() {
  if (_appStateSubscription) return;
  _appStateSubscription = AppState.addEventListener('change', (state) => {
    // Nichts tun - Audio läuft im Hintergrund weiter
    // (shouldPlayInBackground: true erledigt das)
  });
}

export async function loadAndPlay(url, startPositionMs = 0) {
  await initAudioMode();
  setupAppStateListener();

  // Alten Player aufräumen
  if (_player) {
    try { _player.pause(); } catch {}
    try { _player.remove(); } catch {}
    _player = null;
  }

  stopStatusPolling();

  _player = createAudioPlayer({ uri: url });

  // Startposition setzen
  if (startPositionMs > 0) {
    try { _player.seekTo(startPositionMs / 1000); } catch {}
  }

  _player.play();
  usePlayerStore.getState().setPlaying(true);
  startStatusPolling();
}

export function togglePlay() {
  if (!_player) return;
  if (_player.playing) {
    _player.pause();
    usePlayerStore.getState().setPlaying(false);
  } else {
    _player.play();
    usePlayerStore.getState().setPlaying(true);
  }
}

export function seekTo(ms) {
  if (!_player) return;
  _player.seekTo(ms / 1000);
  usePlayerStore.getState().setPosition(ms);
}

export function setRate(rate) {
  if (!_player) return;
  try { _player.setPlaybackRate(rate); } catch {}
}

export function getPlayer() {
  return _player;
}

export function isReady() {
  return _player !== null;
}

export function destroy() {
  stopStatusPolling();
  if (_player) {
    try { _player.pause(); } catch {}
    try { _player.remove(); } catch {}
    _player = null;
  }
  if (_appStateSubscription) {
    _appStateSubscription.remove();
    _appStateSubscription = null;
  }
}
