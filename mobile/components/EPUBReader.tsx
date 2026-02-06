import React, { useRef, useState, useEffect } from 'react';
import { WebView } from 'react-native-webview';
import { StyleSheet, View, ActivityIndicator, Animated } from 'react-native';
// CHANGE: Import from legacy to support readAsStringAsync in newer Expo versions
import * as FileSystem from 'expo-file-system/legacy';

interface Props {
  uri: string;
  fontSize: number;
  theme: 'dark' | 'light' | 'sepia';
  initialProgress: number;
  onProgressChange: (data: { percentage: number; chapterName: string }) => void;
}

const EPUBReader = ({ uri, fontSize, theme, initialProgress, onProgressChange }: Props) => {
  const webViewRef = useRef<WebView>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  const themeColors = {
    sepia: { bg: '#F4ECD8', text: '#5B4636', accent: '#8D6E63' },
    light: { bg: '#FFFFFF', text: '#1A1A1A', accent: '#6200EE' },
    dark: { bg: '#121212', text: '#E0E0E0', accent: '#BB86FC' }
  };

  const active = themeColors[theme];

  useEffect(() => {
    let isMounted = true;
    
    const loadContent = async () => {
      try {
        let rawHtml = '';
        if (uri.startsWith('http')) {
          const res = await fetch(uri);
          rawHtml = await res.text();
        } else {
          // Clean the URI for local file system
          const cleanPath = uri.replace('file://', '');
          rawHtml = await FileSystem.readAsStringAsync(cleanPath);
        }

        if (!isMounted) return;

        const styledHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
            <style>
              body {
                background-color: ${active.bg} !important;
                color: ${active.text} !important;
                font-size: ${fontSize}% !important;
                font-family: -apple-system, system-ui, 'Georgia', serif;
                line-height: 1.8;
                padding: 40px 24px 100px 24px;
                margin: 0;
                word-wrap: break-word;
              }
              h1, h2, h3 { color: ${active.accent}; border-bottom: 1px solid ${active.text}20; padding-bottom: 8px; }
              p { margin-bottom: 1.5em; text-align: justify; }
              img { max-width: 100% !important; height: auto !important; border-radius: 12px; margin: 20px 0; }
              * { max-width: 100% !important; }
            </style>
          </head>
          <body>
            <div id="content">${rawHtml}</div>
            <script>
              var jumped = false;
              function report() {
                var limit = document.documentElement.scrollHeight - window.innerHeight;
                var curr = window.pageYOffset;
                var pct = limit > 0 ? (curr / limit) * 100 : 0;
                
                var chapter = "Introduction";
                var heads = document.querySelectorAll('h1, h2, h3, b');
                for (var i = 0; i < heads.length; i++) {
                  if (heads[i].getBoundingClientRect().top < 150) chapter = heads[i].innerText;
                }

                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'progress', 
                  data: { percentage: Math.round(pct), chapterName: chapter.substring(0, 30).trim() }
                }));
              }

              window.onscroll = report;

              function init() {
                if(jumped) return;
                var limit = document.documentElement.scrollHeight - window.innerHeight;
                window.scrollTo(0, (${initialProgress} / 100) * limit);
                jumped = true;
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
              }

              window.onload = function() { setTimeout(init, 100); };
              setTimeout(init, 1500); // Safety fallback
            </script>
          </body>
          </html>
        `;
        setHtmlContent(styledHtml);
      } catch (e) {
        console.error("Reader Content Load Error:", e);
      }
    };

    loadContent();
    return () => { isMounted = false; };
  }, [uri, fontSize, theme]); // Re-render when theme/size changes to keep it snappy

  const handleMessage = (event: any) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'ready' && !isReady) {
        setIsReady(true);
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
      } else if (msg.type === 'progress') {
        onProgressChange(msg.data);
      }
    } catch (e) {}
  };

  return (
    <View style={[styles.container, { backgroundColor: active.bg }]}>
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        {htmlContent && (
          <WebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: htmlContent, baseUrl: uri.includes('file://') ? uri.substring(0, uri.lastIndexOf('/') + 1) : undefined }}
            onMessage={handleMessage}
            style={{ backgroundColor: 'transparent' }}
            textZoom={100}
            showsVerticalScrollIndicator={false}
            javaScriptEnabled={true}
            domStorageEnabled={true}
          />
        )}
      </Animated.View>
      {!isReady && (
        <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: active.bg }]}>
          <ActivityIndicator color={active.accent} size="large" />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center', zIndex: 10 }
});

export default EPUBReader;