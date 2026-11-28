/**
 * 16kHz Mono Audio Recorder using Web Audio API
 * Encodes audio directly into PCM WAV format for exact compatibility with SraVaani-0.5-live.
 */
export class AudioRecorder {
  private mediaStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private pcmChunks: Float32Array[] = [];
  private isRecording = false;
  private targetSampleRate = 16000;
  private onAudioLevelCallback?: (level: number) => void;

  public setOnAudioLevel(cb: (level: number) => void) {
    this.onAudioLevelCallback = cb;
  }

  async start(): Promise<void> {
    this.pcmChunks = [];
    this.isRecording = true;

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioCtx();
      this.sourceNode = this.audioContext.createMediaStreamSource(this.mediaStream);

      this.processorNode = this.audioContext.createScriptProcessor(4096, 1, 1);

      const inputSampleRate = this.audioContext.sampleRate;

      this.processorNode.onaudioprocess = (e) => {
        if (!this.isRecording) return;
        const inputData = e.inputBuffer.getChannelData(0);

        if (this.onAudioLevelCallback) {
          let sum = 0;
          for (let i = 0; i < inputData.length; i++) {
            sum += inputData[i] * inputData[i];
          }
          const rms = Math.sqrt(sum / inputData.length);
          this.onAudioLevelCallback(Math.min(1, rms * 4));
        }

        const resampled = this.resample(inputData, inputSampleRate, this.targetSampleRate);
        this.pcmChunks.push(new Float32Array(resampled));
      };

      this.sourceNode.connect(this.processorNode);
      this.processorNode.connect(this.audioContext.destination);
    } catch (err) {
      this.isRecording = false;
      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach((track) => track.stop());
        this.mediaStream = null;
      }
      if (this.audioContext && this.audioContext.state !== 'closed') {
        this.audioContext.close().catch(() => {});
        this.audioContext = null;
      }
      throw err;
    }
  }

  stop(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      this.isRecording = false;

      try {
        if (this.processorNode && this.sourceNode) {
          this.processorNode.disconnect();
          this.sourceNode.disconnect();
        }

        if (this.mediaStream) {
          this.mediaStream.getTracks().forEach((track) => track.stop());
          this.mediaStream = null;
        }

        if (this.audioContext && this.audioContext.state !== 'closed') {
          this.audioContext.close().catch(() => {});
          this.audioContext = null;
        }

        // Calculate total samples
        const totalLength = this.pcmChunks.reduce((acc, chunk) => acc + chunk.length, 0);
        const mergedPcm = new Float32Array(totalLength);
        let offset = 0;
        for (const chunk of this.pcmChunks) {
          mergedPcm.set(chunk, offset);
          offset += chunk.length;
        }

        // Encode merged PCM into 16-bit PCM WAV
        const wavBlob = this.encodeWAV(mergedPcm, this.targetSampleRate);
        resolve(wavBlob);
      } catch (err) {
        reject(err);
      }
    });
  }

  private resample(source: Float32Array, sourceRate: number, targetRate: number): Float32Array {
    if (sourceRate === targetRate) return source;
    const ratio = sourceRate / targetRate;
    const newLength = Math.round(source.length / ratio);
    const result = new Float32Array(newLength);
    for (let i = 0; i < newLength; i++) {
      const srcIndex = Math.min(Math.floor(i * ratio), source.length - 1);
      result[i] = source[srcIndex];
    }
    return result;
  }

  private encodeWAV(samples: Float32Array, sampleRate: number): Blob {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);

    // RIFF chunk descriptor
    this.writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + samples.length * 2, true);
    this.writeString(view, 8, 'WAVE');

    // fmt sub-chunk
    this.writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // AudioFormat 1 = PCM
    view.setUint16(22, 1, true); // NumChannels = 1 (Mono)
    view.setUint32(24, sampleRate, true); // SampleRate
    view.setUint32(28, sampleRate * 2, true); // ByteRate = SampleRate * NumChannels * BitsPerSample/8
    view.setUint16(32, 2, true); // BlockAlign = NumChannels * BitsPerSample/8
    view.setUint16(34, 16, true); // BitsPerSample = 16

    // data sub-chunk
    this.writeString(view, 36, 'data');
    view.setUint32(40, samples.length * 2, true);

    // Write PCM 16-bit audio samples
    let index = 44;
    for (let i = 0; i < samples.length; i++) {
      let s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(index, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      index += 2;
    }

    return new Blob([view], { type: 'audio/wav' });
  }

  private writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }
}
