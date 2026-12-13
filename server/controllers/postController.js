const Post = require("../models/Post");
const Comment = require("../models/Comment");
const mongoose = require("mongoose");

const formatPost = (post, userId) => {
    if (!post) return null;
    const postObj = post.toObject ? post.toObject() : post;
    return {
        ...postObj,
        user: postObj.author,
        author: undefined,
        likesCount: postObj.likes ? postObj.likes.length : 0,
        isLiked: postObj.likes ? postObj.likes.some(id => id.toString() === userId?.toString()) : false
    };
};

const getPosts = async (req, res) => {
    try {
        const userId = req.user?._id;
        const gravity = 1.8;

        const posts = await Post.aggregate([
            { $match: { isDeleted: false } },

            {
                $addFields: {
                    likesCount: { $size: { $ifNull: ["$likes", []] } },
                    engagementScore: {
                        $add: [
                            { $size: { $ifNull: ["$likes", []] } },
                            { $multiply: ["$commentsCount", 2] },
                            1
                        ]
                    },
                    ageInHours: {
                        $divide: [
                            { $subtract: [new Date(), "$createdAt"] },
                            3600000
                        ]
                    }
                }
            },

            {
                $addFields: {
                    rankScore: {
                        $divide: [
                            "$engagementScore",
                            { $pow: [{ $add: ["$ageInHours", 2] }, gravity] }
                        ]
                    }
                }
            },

            { $sort: { rankScore: -1 } },
            { $limit: 50 },

            {
                $lookup: {
                    from: "users",
                    localField: "author",
                    foreignField: "_id",
                    as: "user"
                }
            },
            { $unwind: "$user" },

            {
                $project: {
                    content: 1,
                    highlight: 1,
                    book: 1,
                    createdAt: 1,
                    commentsCount: 1,
                    likesCount: 1,
                    "user.name": 1,
                    "user.avatar": 1,
                    "user._id": 1,
                    isLiked: {
                        $cond: {
                            if: { $in: [new mongoose.Types.ObjectId(userId), { $ifNull: ["$likes", []] }] },
                            then: true,
                            else: false
                        }
                    }
                }
            }
        ]);

        res.status(200).json({ posts });
    } catch (error) {
        console.error("Feed error:", error);
        res.status(500).json({ message: "Algorithm failed to fetch posts" });
    }
};

const getPostDetail = async (req, res) => {
    try {
        const { postId } = req.params;
        const post = await Post.findOne({ _id: postId, isDeleted: false })
            .populate("author", "name avatar");

        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        res.status(200).json({ post: formatPost(post, req.user?._id) });
    } catch (error) {
        res.status(500).json({ message: "Error fetching post details" });
    }
};

const getComments = async (req, res) => {
    try {
        const { postId } = req.params;
        const comments = await Comment.find({ post: postId })
            .populate("author", "name avatar")
            .sort({ createdAt: -1 });

        res.status(200).json({ comments });
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch comments" });
    }
};

const addComment = async (req, res) => {
    try {
        const { postId } = req.params;
        const { content } = req.body;
        if (!content?.trim()) return res.status(400).json({ message: "Comment can't be empty" });

        const comment = await Comment.create({
            post: postId,
            author: req.user._id,
            content: content.trim()
        });

        await Post.findByIdAndUpdate(postId, { $inc: { commentsCount: 1 } });

        const populatedComment = await comment.populate("author", "name avatar");
        res.status(201).json({ comment: populatedComment });
    } catch (error) {
        res.status(500).json({ message: "Failed to post comment" });
    }
};

const toggleLike = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user._id;

        const post = await Post.findById(postId);
        if (!post) return res.status(404).json({ message: "Post not found" });

        const isLiked = post.likes.includes(userId);

        if (isLiked) {
            post.likes.pull(userId);
        } else {
            post.likes.push(userId);
        }

        await post.save();

        res.status(200).json({
            likesCount: post.likes.length,
            isLiked: !isLiked
        });
    } catch (error) {
        res.status(500).json({ message: "Like action failed" });
    }
};

const createPost = async (req, res) => {
    try {
        const { content, highlight, book } = req.body;
        if (!content?.trim()) return res.status(400).json({ message: "Content is required" });

        const post = await Post.create({
            author: req.user._id,
            content: content.trim(),
            highlight: highlight?.trim(),
            book: book?.gutenId ? book : undefined,
        });

        const populatedPost = await Post.findById(post._id).populate("author", "name avatar");
        res.status(201).json({ post: formatPost(populatedPost, req.user._id) });
    } catch (error) {
        res.status(500).json({ message: "Failed to create post" });
    }
};

const deletePost = async (req, res) => {
    try {
        const post = await Post.findOneAndUpdate(
            { _id: req.params.postId, author: req.user._id },
            { $set: { isDeleted: true } },
            { new: true }
        );
        if (!post) return res.status(404).json({ message: "Post not found or unauthorized" });
        res.status(200).json({ message: "Post deleted" });
    } catch (error) {
        res.status(500).json({ message: "Failed to delete post" });
    }
};

module.exports = {
    getPosts,
    getPostDetail,
    getComments,
    addComment,
    toggleLike,
    createPost,
    deletePost
};
