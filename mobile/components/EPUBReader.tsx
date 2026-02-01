import React, { useEffect, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';
import { View, StyleSheet, Text, Button, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';


const EPUBReader = ({ uri }) => {
    const webViewRef = useRef(null);
    const [htmlContent, setHtmlContent] = useState('');
    const [fontSize, setFontSize] = useState(100); // in percentage
    const [darkMode, setDarkMode] = useState(false);

    useEffect(() => {
        const fetchHTML = async () => {
            try {
                const response = await fetch(uri);
                const html = await response.text();

                // Inject an ID to <body> or <html> to easily manipulate later
                const modifiedHTML = html.replace(
                    '<body',
                    `<body style="font-size: ${fontSize}%; background-color: ${darkMode ? '#000' : '#fff'}; color: ${darkMode ? '#fff' : '#000'}"`
                );

                setHtmlContent(modifiedHTML);
            } catch (error) {
                console.error('Failed to load HTML:', error);
            }
        };

        if (uri) fetchHTML();
    }, [uri, fontSize, darkMode]);

    // Inject font size change JS
    const injectFontSize = (newFontSize) => {
        const jsCode = `
            document.body.style.fontSize = '${newFontSize}%';
            true;
        `;
        webViewRef.current?.injectJavaScript(jsCode);
    };

    const injectDarkMode = (enabled) => {
        const bg = enabled ? '#000' : '#fff';
        const color = enabled ? '#fff' : '#000';
        const jsCode = `
            document.body.style.backgroundColor = '${bg}';
            document.body.style.color = '${color}';
            true;
        `;
        webViewRef.current?.injectJavaScript(jsCode);
    };

    const handleFontSizeChange = (delta) => {
        const newSize = fontSize + delta;
        setFontSize(newSize);
        injectFontSize(newSize);
    };

    const handleDarkModeToggle = () => {
        const newDarkMode = !darkMode;
        setDarkMode(newDarkMode);
        injectDarkMode(newDarkMode);
    };

    return (
        <View style={styles.container}>
            {!htmlContent ? (
                <Text style={styles.loadingText}>Loading book content...</Text>
            ) : (
                <>

                    <WebView
                        ref={webViewRef}
                        originWhitelist={['*']}
                        source={{ html: htmlContent }}
                        javaScriptEnabled
                        style={styles.webview}
                        onLoadEnd={() => {
                            injectFontSize(fontSize);
                            injectDarkMode(darkMode);
                        }}
                    />
                    {/* <View style={styles.controls}>
                        <Button title="A+" onPress={() => handleFontSizeChange(10)} />
                        <Button title="A−" onPress={() => handleFontSizeChange(-10)} />
                        <Button title={darkMode ? 'Light Mode' : 'Dark Mode'} onPress={handleDarkModeToggle} />
                    </View> */}
                </>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    webview: {
        flex: 1,
    },
    controls: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        backgroundColor: '#111',
        paddingVertical: 10,
    },
    loadingText: {
        color: 'white',
        padding: 10,
        textAlign: 'center',
    },
});

export default EPUBReader;
