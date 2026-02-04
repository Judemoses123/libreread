import React, { useEffect, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';
import { StyleSheet, View, ActivityIndicator } from 'react-native';

interface Props {
  uri: string;
  fontSize: number;
  theme: 'dark' | 'light' | 'sepia';
  initialProgress: number;
  onProgressChange: (data: { percentage: number; chapterName: string }) => void;
}

const EPUBReader = ({ uri, fontSize, theme, initialProgress, onProgressChange }: Props) => {
  const webViewRef = useRef<WebView>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const themeColors = {
    sepia: { bg: '#F4ECD8', text: '#5B4636' },
    light: { bg: '#FFFFFF', text: '#1A1A1A' },
    dark: { bg: '#121212', text: '#E0E0E0' }
  };

  const applyStyles = () => {
    const active = themeColors[theme];
    const jsCode = `
      (function() {
        document.body.style.backgroundColor = '${active.bg}';
        document.body.style.color = '${active.text}';
        document.body.style.fontSize = '${fontSize}%';
        document.body.style.fontFamily = '-apple-system, system-ui, sans-serif';
        document.body.style.padding = '30px 24px'; // Comfortable margins
        document.body.style.lineHeight = '1.8'; // Optimal readability
        document.body.style.transition = 'background-color 0.3s, color 0.3s';
        
        // Optimize text rendering
        document.body.style.webkitFontSmoothing = 'antialiased';
        document.body.style.textRendering = 'optimizeLegibility';
      })();
      true;
    `;
    webViewRef.current?.injectJavaScript(jsCode);
  };

  useEffect(() => { applyStyles(); }, [fontSize, theme]);

  const scrollMonitorScript = `
    (function() {
      var lastUpdate = 0;
      window.onscroll = function() {
        var now = Date.now();
        if (now - lastUpdate < 500) return;
        lastUpdate = now;

        var limit = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight) - window.innerHeight;
        var curr = window.pageYOffset || document.documentElement.scrollTop;
        var percentage = Math.max(0, Math.min(100, (curr / limit) * 100));

        var chapterName = "Introduction";
        var headings = document.querySelectorAll('h1, h2, h3, h4, b');
        for (var i = 0; i < headings.length; i++) {
          var rect = headings[i].getBoundingClientRect();
          if (rect.top <= 120) chapterName = headings[i].innerText.trim();
        }

        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'progress', 
          data: { percentage: percentage, chapterName: chapterName }
        }));
      };
    })();
    true;
  `;

  const handleLoadEnd = () => {
    applyStyles();
    webViewRef.current?.injectJavaScript(scrollMonitorScript);
    
    if (initialProgress > 0) {
      const skipScript = `
        (function() {
          var attempts = 0;
          function tryScroll() {
            var limit = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight) - window.innerHeight;
            if (limit > 0) {
              window.scrollTo(0, (${initialProgress} / 100) * limit);
              setTimeout(() => { window.scrollTo(0, (${initialProgress} / 100) * limit); }, 100);
            } else if (attempts < 15) {
              attempts++;
              setTimeout(tryScroll, 150);
            }
          }
          tryScroll();
        })();
        true;
      `;
      webViewRef.current?.injectJavaScript(skipScript);
    }
    setTimeout(() => setIsLoaded(true), 400);
  };

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ uri }}
        style={[styles.webview, { backgroundColor: themeColors[theme].bg, opacity: isLoaded ? 1 : 0 }]}
        javaScriptEnabled
        onLoadEnd={handleLoadEnd}
        onMessage={(event) => {
          try {
            const msg = JSON.parse(event.nativeEvent.data);
            if (msg.type === 'progress') onProgressChange(msg.data);
          } catch (e) {}
        }}
        scalesPageToFit={false}
        showsVerticalScrollIndicator={false}
      />
      {!isLoaded && (
        <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: themeColors[theme].bg }]}>
          <ActivityIndicator color={themeColors[theme].text} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  webview: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center' }
});

export default EPUBReader;