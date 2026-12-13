import * as FileSystem from 'expo-file-system/legacy';
import { Buffer } from 'buffer';

export const WavHelper = {
  createWavFile: async (samples: Float32Array, sampleRate: number): Promise<string> => {
    const fileName = `${FileSystem.cacheDirectory}tts_${Date.now()}.wav`;
    
    const pcm16 = new Int16Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }

    const header = Buffer.alloc(44);
    
    header.write('RIFF', 0);                             // ChunkID
    header.writeUInt32LE(36 + pcm16.length * 2, 4);      // ChunkSize
    header.write('WAVE', 8);                             // Format
    header.write('fmt ', 12);                            // Subchunk1ID
    header.writeUInt32LE(16, 16);                        // Subchunk1Size (16 for PCM)
    header.writeUInt16LE(1, 20);                         // AudioFormat (1 = PCM)
    header.writeUInt16LE(1, 22);                         // NumChannels (1 = Mono)
    header.writeUInt32LE(sampleRate, 24);                // SampleRate
    header.writeUInt32LE(sampleRate * 2, 28);            // ByteRate (SampleRate * NumChannels * BitsPerSample/8)
    header.writeUInt16LE(2, 32);                         // BlockAlign (NumChannels * BitsPerSample/8)
    header.writeUInt16LE(16, 34);                        // BitsPerSample
    header.write('data', 36);                            // Subchunk2ID
    header.writeUInt32LE(pcm16.length * 2, 40);          // Subchunk2Size

    const combined = Buffer.concat([header, Buffer.from(pcm16.buffer)]);

    await FileSystem.writeAsStringAsync(fileName, combined.toString('base64'), {
      encoding: FileSystem.EncodingType.Base64,
    });

    return fileName;
  },

  clearCache: async (): Promise<void> => {
    try {
      const cacheDir = FileSystem.cacheDirectory;
      if (!cacheDir) return;
      
      const files = await FileSystem.readDirectoryAsync(cacheDir);
      const ttsFiles = files.filter(f => f.startsWith('tts_') && f.endsWith('.wav'));
      
      await Promise.all(
        ttsFiles.map(file => FileSystem.deleteAsync(`${cacheDir}${file}`, { idempotent: true }))
      );
    } catch (e) {
      console.error("Failed to clear audio cache", e);
    }
  }
};
