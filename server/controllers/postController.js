const Post = require("../models/Post");

/* ---------------- GET FEED ---------------- */
const getPosts = async (req, res) => {
    try {
        const posts = await Post.find({ isDeleted: false })
            // Virtual populate or manual map to match 'user' key in UI
            .populate("author", "name avatar")
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();

        // Map the MongoDB 'author' to 'user' to satisfy the Frontend Type
        const formattedPosts = posts.map(post => ({
            ...post,
            user: post.author,
            author: undefined // remove original key
        }));

        res.status(200).json({ posts: formattedPosts });
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch posts" });
    }
};

/* ---------------- CREATE POST ---------------- */
const createPost = async (req, res) => {
    try {
        const authorId = req.user._id;
        // Destructure 'content' as sent by the UI
        const { content, highlight, book } = req.body;

        if (!content || !content.trim()) {
            return res.status(400).json({ message: "Content is required" });
        }

        const post = await Post.create({
            author: authorId,
            content: content.trim(),
            highlight: highlight ? highlight.trim() : undefined,
            book: book?.gutenId ? book : undefined,
        });

        const populatedPost = await Post.findById(post._id)
            .populate("author", "name avatar")
            .lean();

        // Format for frontend
        res.status(201).json({
            post: { ...populatedPost, user: populatedPost.author }
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to create post" });
    }
};

/* ---------------- UPDATE POST ---------------- */
// PATCH /posts/:postId
const updatePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const authorId = req.user._id;
        const { text, highlight } = req.body;

        const update = {};

        if (typeof text === "string") {
            update.text = text.trim();
        }

        if (highlight?.text) {
            update.highlight = { text: highlight.text.trim() };
        }

        const post = await Post.findOneAndUpdate(
            {
                _id: postId,
                author: authorId,
                isDeleted: false,
            },
            { $set: update },
            { new: true }
        ).populate("author", "name avatar");

        if (!post) {
            return res.status(404).json({
                message: "Post not found or not authorized",
            });
        }

        res.status(200).json({ post });
    } catch (error) {
        console.error("PATCH /posts error:", error);
        res.status(500).json({ message: "Failed to update post" });
    }
};

/* ---------------- DELETE POST (SOFT) ---------------- */
// DELETE /posts/:postId
const deletePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const authorId = req.user._id;

        const post = await Post.findOneAndUpdate(
            {
                _id: postId,
                author: authorId,
                isDeleted: false,
            },
            { $set: { isDeleted: true } },
            { new: true }
        );

        if (!post) {
            return res.status(404).json({
                message: "Post not found or not authorized",
            });
        }

        res.status(200).json({ message: "Post deleted" });
    } catch (error) {
        console.error("DELETE /posts error:", error);
        res.status(500).json({ message: "Failed to delete post" });
    }
};

module.exports = {
    getPosts,
    createPost,
    updatePost,
    deletePost,
};
