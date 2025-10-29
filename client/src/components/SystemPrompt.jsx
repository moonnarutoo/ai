import React, { useState } from 'react';

const SystemPrompt = ({ value, onChange }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="system-prompt">
      <button 
        className="prompt-toggle"
        onClick={() => setIsExpanded(!isExpanded)}
        type="button"
      >
        System Prompt {isExpanded ? '▲' : '▼'}
      </button>
      
      {isExpanded && (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="أدخل System Prompt هنا لتوجيه سلوك المساعد..."
          rows={4}
        />
      )}
    </div>
  );
};

export default SystemPrompt;
