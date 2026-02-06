const getDiscoveryFeed = async (req, res) => {
    try {
        const categories = [
            { title: "Gothic & Dark Academia", query: "topic=gothic" },
            { title: "Philosophical Giants", query: "topic=philosophy" },
            { title: "Epic Adventures", query: "topic=adventure" },
            { title: "The Art of War & Strategy", query: "topic=strategy" },
            { title: "Mind & Consciousness", query: "topic=psychology" },
            { title: "Victorian Mysteries", query: "topic=detective" },
            { title: "Futuristic Visions", query: "topic=science-fiction" },
            { title: "Supernatural Tales", query: "topic=horror" },
            { title: "Timeless Romantics", query: "topic=romance" },
            { title: "Legends & Folklore", query: "topic=mythology" },
            { title: "The High Seas", query: "topic=sea" },
            { title: "Poetic Expressions", query: "topic=poetry" },
            { title: "Pioneering Women", query: "topic=feminism" },
            { title: "Early Sci-Fi & Space", query: "topic=space" },
            { title: "Political Intrigue", query: "topic=politics" },
            { title: "Children's Classics", query: "topic=children" },
            { title: "Historical Narratives", query: "topic=history" },
            { title: "The Great Outdoors", query: "topic=nature" },
            { title: "Dystopian Origins", query: "topic=dystopia" },
            { title: "Short Story Masterpieces", query: "topic=short-stories" }
        ];
        // Use the day of the month to pick a category (stays same for 24h)
        const day = new Date().getDate();
        const selected = categories[day % categories.length];

        const response = await fetch(`https://gutendex.com/books/?${selected.query}`);

        const data = await response.json();

        res.status(200).json({
            sectionTitle: selected.title,
            books: data.results.slice(0, 10)
        });
    } catch (err) {
        res.status(500).json({ message: "Discovery failed" });
    }
};

module.exports = getDiscoveryFeed;