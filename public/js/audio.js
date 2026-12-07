/* ============================================================
   Unity Beatz Lab â€“ Audio Utilities
   ============================================================ */

class VocalRecorder {
  constructor() {
    this.mediaRecorder = null;
    this.chunks = [];
    this.stream = null;
    this.timerInterval = null;
    this.startTime = 0;
    this.duration = 0;
  }

  async requestPermission() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      return true;
    } catch {
      return false;
    }
  }

  start(onData) {
    if (!this.stream) throw new Error('No microphone stream. Call requestPermission() first.');
    this.chunks = [];
    this.mediaRecorder = new MediaRecorder(this.stream, {
      mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/ogg;codecs=opus',
    });
    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.chunks.push(e.data);
    };
    this.mediaRecorder.onstop = () => {
      const blob = new Blob(this.chunks, { type: this.mediaRecorder.mimeType });
      if (onData) onData(blob);
    };
    this.mediaRecorder.start(100);
    this.startTime = Date.now();
    this.timerInterval = setInterval(() => {
      this.duration = Math.floor((Date.now() - this.startTime) / 1000);
    }, 1000);
  }

  stop() {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) return reject(new Error('Not recording'));
      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: this.mediaRecorder.mimeType });
        resolve(blob);
      };
      this.mediaRecorder.stop();
      if (this.timerInterval) clearInterval(this.timerInterval);
    });
  }

  destroy() {
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.mediaRecorder = null;
    this.stream = null;
  }
}

async function mixVocalAndBeat(vocalBlob, beatUrl, vocalGain = 1.0, beatGain = 0.7) {
  const audioContext = new AudioContext();
  const [vocalBuffer, beatBuffer] = await Promise.all([
    blobToAudioBuffer(vocalBlob, audioContext),
    urlToAudioBuffer(beatUrl, audioContext),
  ]);
  const duration = Math.max(vocalBuffer.duration, beatBuffer.duration);
  const offlineCtx = new OfflineAudioContext(2, duration * audioContext.sampleRate, audioContext.sampleRate);
  const vocalSource = offlineCtx.createBufferSource();
  vocalSource.buffer = vocalBuffer;
  const vocalGainNode = offlineCtx.createGain();
  vocalGainNode.gain.value = vocalGain;
  vocalSource.connect(vocalGainNode).connect(offlineCtx.destination);
  vocalSource.start(0);
  const beatSource = offlineCtx.createBufferSource();
  beatSource.buffer = beatBuffer;
  const beatGainNode = offlineCtx.createGain();
  beatGainNode.gain.value = beatGain;
  beatSource.connect(beatGainNode).connect(offlineCtx.destination);
  beatSource.start(0);
  const rendered = await offlineCtx.startRendering();
  return audioBufferToWavBlob(rendered);
}

async function blobToAudioBuffer(blob, ctx) {
  const arrayBuffer = await blob.arrayBuffer();
  return ctx.decodeAudioData(arrayBuffer);
}

async function urlToAudioBuffer(url, ctx) {
  const res = await fetch(url);
  const arrayBuffer = await res.arrayBuffer();
  return ctx.decodeAudioData(arrayBuffer);
}

function audioBufferToWavBlob(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const dataLength = length * numChannels * bytesPerSample;
  const arrayBuffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(arrayBuffer);
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataLength, true);
  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function writeString(view, offset, str) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

class AudioPlayer {
  constructor() {
    this.audio = null;
    this.listeners = {};
  }

  load(src) {
    if (this.audio) { this.audio.pause(); this.audio.src = ''; }
    this.audio = new Audio(src);
    this.audio.addEventListener('loadedmetadata', () => this._emit('metadata', { duration: this.audio.duration }));
    this.audio.addEventListener('timeupdate', () => this._emit('timeupdate', { currentTime: this.audio.currentTime }));
    this.audio.addEventListener('ended', () => { this._emit('ended'); this._emit('playing', { isPlaying: false }); });
    this.audio.addEventListener('play', () => this._emit('playing', { isPlaying: true }));
    this.audio.addEventListener('pause', () => this._emit('playing', { isPlaying: false }));
  }

  play() { this.audio?.play(); }
  pause() { this.audio?.pause(); }
  toggle() { if (this.audio?.paused) this.play(); else this.pause(); }
  seek(time) { if (this.audio) { this.audio.currentTime = time; } }
  setVolume(v) { if (this.audio) { this.audio.volume = v; } }
  destroy() { if (this.audio) { this.audio.pause(); this.audio.src = ''; } this.audio = null; }

  on(event, fn) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(fn);
  }
  _emit(event, data) {
    (this.listeners[event] || []).forEach(fn => fn(data));
  }
}

