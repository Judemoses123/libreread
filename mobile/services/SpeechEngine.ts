import * as Sherpa from 'react-native-sherpa-onnx/tts';
import * as FileSystem from 'expo-file-system/legacy';
import { Asset } from 'expo-asset';
import { Audio } from 'expo-av';
import { WavHelper } from './WavHelper';

const SherpaOnnxTts = Sherpa.SherpaOnnxTts || (Sherpa as any).default;

let ttsInstance: any = null;

export const TTS = {
  init: async () => {
    if (ttsInstance) return ttsInstance;

    if (!SherpaOnnxTts?.create) {
      throw new Error("sherpa-onnx native module not found, TTS needs a dev build (not Expo Go)");
    }

    try {
      const modelAsset = Asset.fromModule(require('../assets/models/tts/model.onnx'));
      const tokensAsset = Asset.fromModule(require('../assets/models/tts/tokens.txt'));

      await Promise.all([modelAsset.downloadAsync(), tokensAsset.downloadAsync()]);

      if (!modelAsset.localUri || !tokensAsset.localUri) {
        throw new Error("Could not load the voice model");
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      ttsInstance = await SherpaOnnxTts.create({
        vits: {
          model: modelAsset.localUri,
          tokens: tokensAsset.localUri,
          noiseScale: 0.667,
          noiseScaleW: 0.8,
          lengthScale: 1.0,
        },
        numThreads: 2,
      });

      return ttsInstance;
    } catch (error) {
      console.error("TTS init failed", error);
      throw error;
    }
  },

  clean: (text: string): string => {
    return text
      .replace(/START OF.*?EBOOK/gi, "")
      .replace(/END OF.*?EBOOK/gi, "")
      .replace(/\[\d+\]/g, "")
      .replace(/[\*\_\#\~]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  },

  speak: async (text: string): Promise<void> => {
    const engine = ttsInstance || (await TTS.init());
    let tempUri: string | null = null;

    try {
      const { samples, sampleRate } = await engine.generate(text);

      tempUri = await WavHelper.createWavFile(samples, sampleRate);

      const { sound } = await Audio.Sound.createAsync(
        { uri: tempUri },
        { shouldPlay: true }
      );

      return new Promise((resolve, reject) => {
        sound.setOnPlaybackStatusUpdate(async (status) => {
          if (status.isLoaded && status.didJustFinish) {
            try {
              await sound.unloadAsync();
              if (tempUri) await FileSystem.deleteAsync(tempUri, { idempotent: true });
              resolve();
            } catch (cleanupError) {
              console.warn("TTS cleanup failed", cleanupError);
              resolve();
            }
          }
        });
      });
    } catch (error) {
      if (tempUri) await FileSystem.deleteAsync(tempUri, { idempotent: true }).catch(() => {});
      console.error("TTS playback failed", error);
      throw error;
    }
  },

  stop: async () => {
    await Audio.setAudioModeAsync({ 
      allowsRecordingIOS: false, 
      staysActiveInBackground: false 
    });
  }
};

export default TTS;
