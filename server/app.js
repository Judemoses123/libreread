
const express = require("express")
const authRoutes = require("./routes/authRoutes")
const bookRoutes = require("./routes/bookRoutes")
const postRoutes = require("./routes/postRoutes")
const discoveryRoutes = require("./routes/discoveryRoutes")
const connectDB = require("./utils/db")

const app = express()
app.use(express.json());

app.use(express.urlencoded({ extended: true }));

connectDB();

app.use("/auth", authRoutes);
app.use("/books", bookRoutes);
app.use("/posts", postRoutes);
app.use("/discovery", discoveryRoutes);

app.use("/", (req, res) => {
    return res.status(200).json({
        status: 'success',
        message: "APP IS RUNNING"
    })
})

app.listen(8080);