const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pdf = require('pdf-parse');
const RAGDocument = require('../models/RAGDocument');
const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/rag-documents';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.txt', '.doc', '.docx', '.md'];
    const ext = path.extname(file.originalname).toLowerCase();
    
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('نوع الملف غير مدعوم. يرجى رفع ملف PDF، TXT، DOC، أو DOCX.'));
    }
  }
});

// Upload files
router.post('/upload', upload.array('files', 10), async (req, res) => {
  try {
    console.log('Upload request received:', req.files);

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'لم يتم اختيار أي ملفات' });
    }

    const processedFiles = [];

    for (const file of req.files) {
      console.log('Processing file:', file.originalname);
      
      let content = '';
      let metadata = {
        title: file.originalname,
        wordCount: 0,
        pages: 1
      };
      
      // Process different file types
      try {
        if (path.extname(file.originalname).toLowerCase() === '.pdf') {
          const dataBuffer = fs.readFileSync(file.path);
          const pdfData = await pdf(dataBuffer);
          content = pdfData.text;
          metadata.pages = pdfData.numpages || 1;
          console.log(`PDF processed: ${file.originalname}, pages: ${metadata.pages}`);
        } else if (path.extname(file.originalname).toLowerCase() === '.txt') {
          content = fs.readFileSync(file.path, 'utf8');
          console.log(`TXT processed: ${file.originalname}`);
        } else {
          // For other file types, use simple text extraction
          content = `File: ${file.originalname} - تم رفع الملف بنجاح. المحتوى يحتاج معالجة إضافية.`;
          console.log(`Other file type: ${file.originalname}`);
        }

        metadata.wordCount = content.split(/\s+/).length;

        // Create RAG document
        const ragDoc = new RAGDocument({
          filename: file.filename,
          originalName: file.originalname,
          fileType: path.extname(file.originalname).substring(1).toLowerCase(),
          fileSize: file.size,
          content: content,
          metadata: metadata,
          isProcessed: true
        });

        await ragDoc.save();
        
        processedFiles.push({
          id: ragDoc._id,
          name: file.originalname,
          size: file.size,
          type: ragDoc.fileType,
          wordCount: metadata.wordCount,
          pages: metadata.pages
        });

        // Clean up uploaded file after processing
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }

      } catch (fileError) {
        console.error(`Error processing file ${file.originalname}:`, fileError);
        
        // Create document with error message
        const ragDoc = new RAGDocument({
          filename: file.filename,
          originalName: file.originalname,
          fileType: path.extname(file.originalname).substring(1).toLowerCase(),
          fileSize: file.size,
          content: `خطأ في معالجة الملف: ${fileError.message}`,
          metadata: metadata,
          isProcessed: false
        });

        await ragDoc.save();
        processedFiles.push({
          id: ragDoc._id,
          name: file.originalname,
          size: file.size,
          type: ragDoc.fileType,
          error: 'فشل في معالجة الملف'
        });

        // Clean up file
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      }
    }

    res.json({
      message: `تم رفع ${processedFiles.length} ملف بنجاح`,
      files: processedFiles
    });

  } catch (error) {
    console.error('Upload error:', error);
    
    // Clean up any uploaded files on error
    if (req.files) {
      req.files.forEach(file => {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
    }
    
    res.status(500).json({ 
      error: 'فشل في رفع الملفات',
      details: error.message 
    });
  }
});

// Get all RAG documents
router.get('/documents', async (req, res) => {
  try {
    const documents = await RAGDocument.find()
      .select('originalName fileType fileSize uploadDate metadata isProcessed')
      .sort({ uploadDate: -1 });
    
    res.json(documents);
  } catch (error) {
    console.error('Get documents error:', error);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// Search in RAG documents
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Query parameter is required' });
    }

    const results = await RAGDocument.find(
      { $text: { $search: q } },
      { score: { $meta: "textScore" } }
    )
    .sort({ score: { $meta: "textScore" } })
    .limit(10)
    .select('originalName content metadata');

    res.json({
      query: q,
      results: results.map(doc => ({
        id: doc._id,
        name: doc.originalName,
        content: doc.content.substring(0, 200) + '...',
        score: doc._doc.score,
        wordCount: doc.metadata.wordCount
      }))
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Delete RAG document
router.delete('/documents/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const document = await RAGDocument.findByIdAndDelete(id);
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

module.exports = router;