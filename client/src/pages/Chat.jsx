import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import AdBanner from '../components/AdBanner';
import SystemPrompt from '../components/SystemPrompt';

const Chat = () => {
  const [input, setInput] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('You are a helpful AI assistant that responds in Arabic when possible.');
  const { messages, sendMessage, loading, usedMessages, clearMessages } = useChat();
  const { user } = useAuth();
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    if (!user && usedMessages >= 20) {
      alert('لقد تجاوزت الحد المسموح للرسائل اليومية. يرجى التسجيل للمزيد.');
      return;
    }

    await sendMessage(input, systemPrompt);
    setInput('');
  };

  const handleClearChat = () => {
    clearMessages();
  };

  return (
    <div className="chat-layout">
      {/* الإعلان الجانبي الأيسر */}
      <div className="sidebar-left">
        <AdBanner position="left" />
      </div>

      {/* المحتوى الرئيسي */}
      <div className="chat-main">
        <div className="chat-container">
          <AdBanner position="top" />
          

          <SystemPrompt 
            value={systemPrompt}
            onChange={setSystemPrompt}
          />

          <div className="messages-container">
            {messages.length === 0 && (
              <div className="welcome-message">
                <p>مرحباً! أنا مساعدك الذكي. كيف يمكنني مساعدتك اليوم؟</p>
                <p>💡 اكتب رسالتك واضغط إرسال للبدء</p>
              </div>
            )}
            
            {messages.map((message, index) => (
              <div key={message.id || index} className={`message ${message.role} ${message.isError ? 'error' : ''}`}>
                <div className="message-content">
                  {message.content}
                  {message.source && !message.isError && (
                    <div className="rag-source">
                      <strong>المصدر:</strong> {message.source}
                    </div>
                  )}
                  {message.timestamp && (
                    <div className="message-time">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="message assistant">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <AdBanner position="bottom" />

          <form onSubmit={handleSubmit} className="input-form">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب رسالتك هنا..."
              disabled={loading}
              autoFocus
            />
            <button type="submit" disabled={loading || !input.trim()}>
              {loading ? 'جاري الإرسال...' : 'إرسال'}
            </button>
          </form>
        </div>
      </div>

      {/* الإعلان الجانبي الأيمن */}
      <div className="sidebar-right">
        <AdBanner position="right" />
      </div>
    </div>
  );
};

export default Chat;