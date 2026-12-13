import React, { useRef, useState, useEffect } from 'react';
import { WebView } from 'react-native-webview';
import { StyleSheet, View, ActivityIndicator, Animated } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

interface Props {
  uri: string;
  fontSize: number;
  theme: 'dark' | 'light' | 'sepia';
  initialProgress: number;
  onProgressChange: (data: { percentage: number; chapterName: string }) => void;
  readingIndex?: number; 
  onTextExtracted?: (text: string) => void;
}

const EPUBReader = ({ 
  uri, fontSize, theme, initialProgress, onProgressChange, readingIndex, onTextExtracted 
}: Props) => {
  const webViewRef = useRef<WebView>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  const active = {
    sepia: { bg: '#F4ECD8', text: '#5B4636', accent: '#8D6E63' },
    light: { bg: '#FFFFFF', text: '#1A1A1A', accent: '#6200EE' },
    dark: { bg: '#121212', text: '#E0E0E0', accent: '#BB86FC' }
  }[theme];

  useEffect(() => {
    if (isReady && readingIndex !== undefined && webViewRef.current) {
      const highlightJs = `
        (function() {
          var content = document.getElementById('content');
          var index = ${readingIndex};
          var charCount = 0;
          var targetNode = null;
          var walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT, null, false);
          
          while(node = walker.nextNode()) {
            if (charCount + node.textContent.length > index) {
              targetNode = node;
              break;
            }
            charCount += node.textContent.length;
          }

          if (targetNode) {
            var range = document.createRange();
            var relativeIndex = index - charCount;
            var text = targetNode.textContent;
            var end = text.indexOf(' ', relativeIndex);
            if (end === -1) end = text.length;

            range.setStart(targetNode, relativeIndex);
            range.setEnd(targetNode, end);

            var selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);

            var rect = range.getBoundingClientRect();
            if (rect.top < 100 || rect.bottom > window.innerHeight - 100) {
              window.scrollTo({ top: window.pageYOffset + rect.top - 200, behavior: 'smooth' });
            }
          }
        })();
      `;
      webViewRef.current.injectJavaScript(highlightJs);
    }
  }, [readingIndex, isReady]);

  useEffect(() => {
    let isMounted = true;
    const loadContent = async () => {
      try {
        let rawHtml = uri.startsWith('http') 
            ? await (await fetch(uri)).text() 
            : await FileSystem.readAsStringAsync(uri);

        if (!isMounted) return;

        const styledHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
            <style>
              body {
                background-color: ${active.bg} !important;
                color: ${active.text} !important;
                font-size: ${fontSize}% !important;
                font-family: -apple-system, 'Georgia', serif;
                line-height: 1.8;
                padding: 40px 24px 100px 24px;
                margin: 0;
              }
              h1, h2, h3 { color: ${active.accent}; }
              p { margin-bottom: 1.5em; text-align: justify; }
              img { max-width: 100%; border-radius: 12px; }
              .highlight-word { background-color: ${active.accent}44; border-radius: 2px; }
            </style>
          </head>
          <body>
            <div id="content">${rawHtml}</div>
            <script>
              function report() {
                var limit = document.documentElement.scrollHeight - window.innerHeight;
                var pct = limit > 0 ? (window.pageYOffset / limit) * 100 : 0;
                var chapter = "Introduction";
                var heads = document.querySelectorAll('h1, h2, h3');
                for (var i = 0; i < heads.length; i++) {
                  if (heads[i].getBoundingClientRect().top < 150) chapter = heads[i].innerText;
                }
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'progress', data: { percentage: Math.round(pct), chapterName: chapter }
                }));
              }
              window.onscroll = report;
              window.onload = function() {
                var limit = document.documentElement.scrollHeight - window.innerHeight;
                window.scrollTo(0, (${initialProgress} / 100) * limit);
                var content = document.getElementById('content');
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready', text: content.innerText }));
              };
            </script>
          </body>
          </html>
        `;
        setHtmlContent(styledHtml);
      } catch (e) { console.error(e); }
    };
    loadContent();
    return () => { isMounted = false; };
  }, [uri, fontSize, theme]);

  return (
    <View style={[styles.container, { backgroundColor: active.bg }]}>
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        {htmlContent && (
          <WebView
            ref={webViewRef}
            source={{ html: htmlContent }}
            onMessage={(e) => {
              const msg = JSON.parse(e.nativeEvent.data);
              if (msg.type === 'ready') {
                setIsReady(true);
                onTextExtracted?.(msg.text);
                Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
              } else if (msg.type === 'progress') onProgressChange(msg.data);
            }}
            textZoom={100}
            style={{ backgroundColor: 'transparent' }}
          />
        )}
      </Animated.View>
      {!isReady && <ActivityIndicator style={StyleSheet.absoluteFill} color={active.accent} />}
    </View>
  );
};

const styles = StyleSheet.create({ container: { flex: 1 } });
export default EPUBReader;
