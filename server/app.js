require("dotenv").config();

const express = require("express")
const authRoutes = require("./routes/authRoutes")
const bookRoutes = require("./routes/bookRoutes")
const postRoutes = require("./routes/postRoutes")
const discoveryRoutes = require("./routes/discoveryRoutes")
const supportRoutes = require("./routes/supportRoutes")
const connectDB = require("./utils/db")
const { warmDiscovery } = require("./controllers/discoveryController")

const PORT = process.env.PORT || 8080;

const app = express()
app.set("trust proxy", 1);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

connectDB();

app.use("/auth", authRoutes);
app.use("/books", bookRoutes);
app.use("/posts", postRoutes);
app.use("/discovery", discoveryRoutes);
app.use("/support", supportRoutes);

app.get("/", (req, res) => {
    return res.status(200).json({
        status: "success",
        message: "APP IS RUNNING"
    })
})

app.use((req, res) => {
    res.status(404).json({ message: "Not found" });
});

app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({ message: "Something went wrong" });
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

warmDiscovery();
setInterval(warmDiscovery, 30 * 60 * 1000);
