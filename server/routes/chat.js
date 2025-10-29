const express = require('express');
const axios = require('axios');
const ChatMessage = require('../models/ChatMessage');
const User = require('../models/User');
const RAGDocument = require('../models/RAGDocument');
const router = express.Router();

// عنوان المودل AI
const AI_MODEL_URL = 'http://localhost:30000/v1/chat/completions';

// Chat endpoint مع streaming مبسط
router.post('/', async (req, res) => {
  const { message, systemPrompt, sessionId } = req.body;

  try {
    // حفظ رسالة المستخدم
    const userMessage = new ChatMessage({
      sessionId: sessionId || 'anonymous',
      role: 'user',
      content: message,
      systemPrompt: systemPrompt || ''
    });
    await userMessage.save();

    // التحقق من حد الرسائل للمستخدمين المجهولين
    if (!sessionId || sessionId === 'anonymous') {
      const messageCount = await ChatMessage.countDocuments({
        sessionId: sessionId || 'anonymous',
        role: 'user',
        timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
      });

      if (messageCount > 20) {
        return res.status(429).json({ 
          error: 'لقد تجاوزت الحد المسموح للرسائل اليومية. يرجى التسجيل للمزيد.' 
        });
      }
    }

    // البحث في RAG أولاً
    const ragResult = await searchRAG(message);
    
    let responseText = '';
    let source = 'AI Model';

    if (ragResult.found) {
      responseText = ragResult.answer;
      source = ragResult.source;
    } else {
      // الإرسال إلى نموذج AI
      responseText = await forwardToAIModelSimple(message, systemPrompt);
    }

    // حفظ رسالة المساعد
    const assistantMessage = new ChatMessage({
      sessionId: sessionId || 'anonymous',
      role: 'assistant',
      content: responseText,
      systemPrompt: systemPrompt || '',
      source: source
    });
    await assistantMessage.save();

    // إرجاع الرد كاملاً
    res.json({ 
      response: responseText,
      source: source
    });

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ 
      error: 'عذراً، حدث خطأ في المعالجة. يرجى المحاولة مرة أخرى.' 
    });
  }
});

// إرسال إلى نموذج AI
async function forwardToAIModelSimple(message, systemPrompt) {
  try {
    const requestBody = {
      model: "qwen-model",
      messages: [
        ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
        { role: "user", content: message }
      ],
      max_tokens: 1000,
      temperature: 0.7,
      stream: false
    };

    console.log('Sending request to AI model');

    const response = await axios.post(AI_MODEL_URL, requestBody, {
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    console.log('AI Model response received');

    if (response.data.choices && response.data.choices.length > 0) {
      return response.data.choices[0].message.content;
    } else {
      throw new Error('No response from AI model');
    }

  } catch (error) {
    console.error('Error forwarding to AI model:', error.response?.data || error.message);
    return `عذراً، واجهت صعوبة في الاتصال بنموذج الذكاء الاصطناعي. سؤالك كان: "${message}"`;
  }
}

// RAG search function
async function searchRAG(query) {
  try {
    const results = await RAGDocument.find({
      $text: { $search: query }
    }).limit(3);

    if (results.length > 0) {
      const bestMatch = results[0];
      const answer = `بناءً على الوثيقة "${bestMatch.originalName}":\n\n${extractRelevantPart(bestMatch.content, query)}`;
      
      return {
        found: true,
        answer: answer,
        source: bestMatch.originalName,
        document: bestMatch.content.substring(0, 500) + '...'
      };
    }

    return { found: false };
  } catch (error) {
    console.error('RAG search error:', error);
    return { found: false };
  }
}

// Extract relevant part from document
function extractRelevantPart(content, query) {
  const sentences = content.split(/[.!?]+/);
  const queryWords = query.toLowerCase().split(' ');
  
  for (const sentence of sentences) {
    const sentenceLower = sentence.toLowerCase();
    let score = 0;
    
    for (const word of queryWords) {
      if (sentenceLower.includes(word)) {
        score++;
      }
    }
    
    if (score >= queryWords.length / 2) {
      return sentence.trim() + '.';
    }
  }
  
  return content.substring(0, 200) + '...';
}

// Get chat history
router.get('/history/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const messages = await ChatMessage.find({ sessionId })
      .sort({ timestamp: 1 })
      .limit(50);
    
    res.json(messages);
  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

module.exports = router;