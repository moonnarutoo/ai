const mongoose = require('mongoose');

const ragDocumentSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  fileType: {
    type: String,
    required: true,
    enum: ['pdf', 'txt', 'doc', 'docx', 'md']
  },
  fileSize: {
    type: Number,
    required: true
  },
  content: {
    type: String,
    required: true
  },
  chunks: [{
    text: String,
    embeddings: [Number],
    page: Number,
    startIndex: Number,
    endIndex: Number
  }],
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isProcessed: {
    type: Boolean,
    default: false
  },
  uploadDate: {
    type: Date,
    default: Date.now
  },
  metadata: {
    title: String,
    author: String,
    pages: Number,
    wordCount: Number
  }
});

// Text index for search
ragDocumentSchema.index({ 
  content: 'text', 
  'chunks.text': 'text',
  originalName: 'text'
});

module.exports = mongoose.model('RAGDocument', ragDocumentSchema);
