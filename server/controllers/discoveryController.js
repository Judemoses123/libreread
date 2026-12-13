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

// gutendex can take a minute on a cold topic, so fetch each day's shelf once and keep it
let cache = { day: null, data: null };

const todaysCategory = () => {
    const day = new Date().getDate();
    return categories[day % categories.length];
};

const loadToday = async () => {
    const day = new Date().toDateString();
    if (cache.day === day && cache.data) return cache.data;

    const selected = todaysCategory();
    const response = await fetch(`https://gutendex.com/books/?${selected.query}`, {
        signal: AbortSignal.timeout(120000),
    });
    const data = await response.json();

    cache = {
        day,
        data: { sectionTitle: selected.title, books: data.results.slice(0, 10) },
    };
    return cache.data;
};

const warmDiscovery = () => loadToday().catch(() => {});

const getDiscoveryFeed = async (req, res) => {
    try {
        res.status(200).json(await loadToday());
    } catch (err) {
        res.status(500).json({ message: "Discovery failed" });
    }
};

module.exports = getDiscoveryFeed;
module.exports.warmDiscovery = warmDiscovery;
