import mongoose from 'mongoose';
import db from '../../config/db.js';

// Channel formats: "general" | "project:<id>" | "team:<id>" | "dm:<idA>_<idB>" (ids sorted)
const ChatSchema = new mongoose.Schema(
  {
    Channel: { type: String, required: true, index: true },
    Sender: { id: String, Name: String, Role: String },
    Body: { type: String, default: '' },
    Attachments: [String],
    ReadBy: [{ type: String }],
    Edited: { type: Boolean, default: false },
    ReplyTo: { id: String, Name: String, Body: String }, // quoted message
    Reactions: [{ _id: false, Emoji: String, By: [String] }],
  },
  { timestamps: true }
);
ChatSchema.index({ Channel: 1, createdAt: -1 });

const ChatMessage = db.model('chat_messages', ChatSchema);
export default ChatMessage;
