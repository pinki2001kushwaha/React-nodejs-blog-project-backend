const express = require("express");
const multer = require("multer");
const Post = require("../models/blogs");
const auth = require("../middleware/auth");
const formatResponse = require("../utils/formatResponse");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");

const router = express.Router();

//
// ✅ Multer config (uploads/ में file save होगी)
//
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, name);
  },
});
const upload = multer({ storage });

//
// ✅ Create post
//
router.post("/", auth, upload.single("image"), async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title) {
      return res
        .status(400)
        .json(formatResponse(400, "ERROR", "Title is required"));
    }

    const imagePath = req.file ? req.file.path.replace(/\\/g, "/") : null;

    const post = new Post({
      title,
      description,
      image: imagePath,
      user: req.user.id,
    });

    await post.save();

    return res
      .status(201)
      .json(formatResponse(201, "SUCCESS", "Post created successfully", post));
  } catch (err) {
    console.error("Create error:", err.message);
    return res.status(500).json(formatResponse(500, "ERROR", "Server error"));
  }
});

//
// ✅ Get all posts
//
router.get("/", async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    return res.json(
      formatResponse(200, "SUCCESS", "Posts fetched successfully", posts)
    );
  } catch (err) {
    console.error("Fetch error:", err.message);
    return res.status(500).json(formatResponse(500, "ERROR", "Server error"));
  }
});

//
// ✅ Get single post
//
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json(formatResponse(400, "ERROR", "Invalid post ID"));
    }

    const post = await Post.findById(id).populate("user", "name email");
    if (!post) {
      return res
        .status(404)
        .json(formatResponse(404, "ERROR", "Post not found"));
    }

    return res.json(
      formatResponse(200, "SUCCESS", "Post fetched successfully", post)
    );
  } catch (err) {
    console.error("Fetch single error:", err.message);
    return res.status(500).json(formatResponse(500, "ERROR", "Server error"));
  }
});

//
// ✅ Update post
//
router.put("/:id", auth, upload.single("image"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json(formatResponse(400, "ERROR", "Invalid post ID"));
    }

    const post = await Post.findById(id);
    if (!post) {
      return res
        .status(404)
        .json(formatResponse(404, "ERROR", "Post not found"));
    }

    if (String(post.user) !== String(req.user.id)) {
      return res
        .status(403)
        .json(formatResponse(403, "ERROR", "Not authorized"));
    }

    const { title, description } = req.body;
    if (title) post.title = title;
    if (description) post.description = description;

    if (req.file) {
      // delete old image if exists
      const oldImagePath = path.join(__dirname, "..", post.image || "");
      if (post.image && fs.existsSync(oldImagePath)) {
        try {
          fs.unlinkSync(oldImagePath);
        } catch (e) {
          console.warn("Failed to delete old image:", e.message);
        }
      }
      post.image = req.file.path.replace(/\\/g, "/");
    }

    await post.save();
    return res.json(
      formatResponse(200, "SUCCESS", "Post updated successfully", post)
    );
  } catch (err) {
    console.error("Update error:", err.message);
    return res.status(500).json(formatResponse(500, "ERROR", "Server error"));
  }
});

router.delete("/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json(formatResponse(400, "ERROR", "Invalid post ID"));
    }

    const post = await Post.findById(id);
    if (!post) {
      return res
        .status(404)
        .json(formatResponse(404, "ERROR", "Post not found"));
    }

    if (String(post.user) !== String(req.user.id)) {
      return res
        .status(403)
        .json(formatResponse(403, "ERROR", "Not authorized"));
    }

    // delete image file if exists
    const oldImagePath = path.join(__dirname, "..", post.image || "");
    if (post.image && fs.existsSync(oldImagePath)) {
      try {
        fs.unlinkSync(oldImagePath);
      } catch (e) {
        console.warn("Failed to delete image:", e.message);
      }
    }

    // ✅ FIX: use deleteOne instead of remove
    await post.deleteOne();

    return res.json(
      formatResponse(200, "SUCCESS", "Post deleted successfully")
    );
  } catch (err) {
    console.error("Delete error:", err.message);
    return res.status(500).json(formatResponse(500, "ERROR", "Server error"));
  }
});


module.exports = router;
