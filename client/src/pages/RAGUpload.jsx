import React, { useState } from 'react';
import axios from 'axios';

const RAGUpload = () => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(selectedFiles);
    setMessage('');
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      setMessage('يرجى اختيار ملفات أولاً');
      return;
    }

    setUploading(true);
    setProgress(0);
    setMessage('');

    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });

    try {
      const response = await axios.post('/api/rag/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setProgress(percent);
          }
        },
      });

      setMessage(`✅ ${response.data.message}`);
      setFiles([]);
      
    } catch (error) {
      console.error('Upload error:', error);
      setMessage(`❌ ${error.response?.data?.error || 'حدث خطأ أثناء الرفع'}`);
      
      if (error.response?.data?.details) {
        setMessage(prev => prev + `: ${error.response.data.details}`);
      }
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div className="upload-container">
      <h2>رفع وفهرسة ملفات RAG</h2>
      <p>قم برفع ملفات PDF، TXT، DOC، أو DOCX للبحث فيها</p>
      
      {message && (
        <div style={{
          padding: '10px',
          margin: '10px 0',
          borderRadius: '5px',
          backgroundColor: message.includes('✅') ? '#d4edda' : '#f8d7da',
          color: message.includes('✅') ? '#155724' : '#721c24',
          textAlign: 'center'
        }}>
          {message}
        </div>
      )}
      
      <div className="upload-area">
        <input
          type="file"
          multiple
          onChange={handleFileChange}
          accept=".pdf,.txt,.doc,.docx,.md"
          disabled={uploading}
        />
        
        {files.length > 0 && (
          <div className="files-list">
            <h4>الملفات المحددة:</h4>
            {files.map((file, index) => (
              <div key={index} className="file-item">
                <strong>{file.name}</strong> 
                <br />
                الحجم: {(file.size / 1024 / 1024).toFixed(2)} MB
                <br />
                النوع: {file.type || 'غير معروف'}
              </div>
            ))}
          </div>
        )}

        {uploading && (
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${progress}%` }}
            >
              {progress}%
            </div>
          </div>
        )}

        <button 
          onClick={handleUpload}
          disabled={files.length === 0 || uploading}
          style={{ marginTop: '1rem' }}
        >
          {uploading ? 'جاري الرفع...' : `رفع ${files.length} ملف`}
        </button>
      </div>

      <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '5px' }}>
        <h4>💡 ملاحظات:</h4>
        <ul style={{ textAlign: 'right', direction: 'rtl' }}>
          <li>الحد الأقصى لحجم الملف: 10MB</li>
          <li>الملفات المدعومة: PDF, TXT, DOC, DOCX, MD</li>
          <li>سيتم فهرسة الملفات تلقائياً للبحث فيها</li>
        </ul>
      </div>
    </div>
  );
};

export default RAGUpload;