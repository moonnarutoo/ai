import React, { createContext, useState, useContext } from 'react';
import axios from 'axios';

const ChatContext = createContext();

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

export const ChatProvider = ({ children }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [usedMessages, setUsedMessages] = useState(0);

  const sendMessage = async (content, systemPrompt) => {
    setLoading(true);
    
    // إضافة رسالة المستخدم فوراً
    const userMessage = { 
      role: 'user', 
      content, 
      timestamp: new Date(),
      id: Date.now() 
    };
    setMessages(prev => [...prev, userMessage]);

    try {
      console.log('Sending message to server:', content);
      
      const response = await axios.post('/api/chat', {
        message: content,
        systemPrompt,
        sessionId: 'user-session-' + Date.now()
      });

      console.log('Server response:', response.data);

      if (response.data.error) {
        throw new Error(response.data.error);
      }

      const assistantMessage = {
        role: 'assistant',
        content: response.data.response,
        source: response.data.source,
        timestamp: new Date(),
        id: Date.now() + 1
      };

      setMessages(prev => [...prev, assistantMessage]);
      setUsedMessages(prev => prev + 1);

    } catch (error) {
      console.error('Chat error:', error);
      
      const errorMessage = {
        role: 'assistant',
        content: error.response?.data?.error || error.message || 'عذراً، حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى.',
        timestamp: new Date(),
        id: Date.now() + 1,
        isError: true
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const clearMessages = () => {
    setMessages([]);
  };

  const value = {
    messages,
    sendMessage,
    loading,
    usedMessages,
    clearMessages
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};