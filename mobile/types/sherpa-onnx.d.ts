declare module "*.onnx" {
  const value: any;
  export default value;
}

declare module "*.txt" {
  const value: any;
  export default value;
}

declare module 'react-native-sherpa-onnx/tts' {
    export interface VitsConfig {
        model: string;
        tokens: string;
        lexicon?: string;
        noiseScale?: number;
        noiseScaleW?: number;
        lengthScale?: number;
    }

    export interface TtsConfig {
        vits: VitsConfig;
        numThreads?: number;
        sampleRate?: number;
    }

    export class SherpaOnnxTts {
        static create(config: TtsConfig): Promise<SherpaOnnxTts>;
        generate(text: string): Promise<{
            samples: Float32Array;
            sampleRate: number;
        }>;
    }
}
