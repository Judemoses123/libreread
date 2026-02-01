export const HTML = `<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>EPUB Reader</title>
    <script src="https://unpkg.com/epubjs/dist/epub.min.js"></script>
    <style>
        body {
            margin: 0;
            background-color: #ffffff;
            color: black;
        }

        #viewer {
            width: 100%;
            height: 100%;
        }
    </style>
    <script>
        
    </script>
</head>

<body>
    <div id="viewer">
        
    </div>

    <script>
        let currentBook;
        let rendition;

        function loadEPUBFromBase64(base64String) {
            const binary = atob(base64String);
            const len = binary.length;
            const buffer = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                buffer[i] = binary.charCodeAt(i);
            }

            const blob = new Blob([buffer], { type: 'application/epub+zip' });
            currentBook = ePub(blob);
            rendition = currentBook.renderTo("viewer", {
                width: "100%",
                height: "100%"
            });
            rendition.display();
        }

        function changeFontSize(percent) {
            if (rendition) rendition.themes.fontSize(percent + "%");
        }

        function toggleDarkMode() {
            const body = document.body;
            body.style.backgroundColor = body.style.backgroundColor === 'black' ? 'white' : 'black';
            body.style.color = body.style.color === 'white' ? 'black' : 'white';
        }

        function goToNextChapter() {
            if (rendition) rendition.next();
        }

        function goToPreviousChapter() {
            if (rendition) rendition.prev();
        }

        document.addEventListener("message", (event) => {
            const data = JSON.parse(event.data);
            if (data.type === "loadEPUB") {
                loadEPUBFromBase64(data.base64);
            }
        });

    </script>

</body>

</html>`