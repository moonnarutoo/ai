import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError(''); // مسح الخطأ عند الكتابة
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let result;
      
      if (isLogin) {
        result = await login(formData.email, formData.password);
      } else {
        if (!formData.name.trim()) {
          setError('الاسم مطلوب');
          setLoading(false);
          return;
        }
        result = await register(formData.name, formData.email, formData.password);
      }

      if (result.success) {
        navigate('/');
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError('حدث خطأ غير متوقع');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <h2>{isLogin ? 'تسجيل الدخول' : 'إنشاء حساب'}</h2>
      
      {error && (
        <div className="error-message" style={{ 
          color: 'red', 
          backgroundColor: '#ffe6e6',
          padding: '10px',
          borderRadius: '5px',
          marginBottom: '1rem',
          textAlign: 'center'
        }}>
          {error}
        </div>
      )}

      <div style={{ 
        backgroundColor: '#e6f7ff', 
        padding: '10px', 
        borderRadius: '5px', 
        marginBottom: '1rem',
        fontSize: '0.9rem'
      }}>
        <strong>حساب تجريبي:</strong><br />
        البريد: admin@example.com<br />
        كلمة المرور: admin123
      </div>
      
      <form onSubmit={handleSubmit} className="login-form">
        {!isLogin && (
          <input
            type="text"
            name="name"
            placeholder="الاسم الكامل"
            value={formData.name}
            onChange={handleChange}
            required
            disabled={loading}
          />
        )}
        
        <input
          type="email"
          name="email"
          placeholder="البريد الإلكتروني"
          value={formData.email}
          onChange={handleChange}
          required
          disabled={loading}
        />
        
        <input
          type="password"
          name="password"
          placeholder="كلمة المرور"
          value={formData.password}
          onChange={handleChange}
          required
          disabled={loading}
          minLength="6"
        />
        
        <button type="submit" disabled={loading}>
          {loading ? 'جاري المعالجة...' : (isLogin ? 'تسجيل الدخول' : 'إنشاء حساب')}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: '1rem' }}>
        {isLogin ? 'ليس لديك حساب؟' : 'لديك حساب بالفعل؟'}{' '}
        <button 
          onClick={() => {
            setIsLogin(!isLogin);
            setError('');
          }}
          style={{ 
            background: 'none', 
            border: 'none', 
            color: '#007bff', 
            cursor: 'pointer',
            textDecoration: 'underline'
          }}
          disabled={loading}
        >
          {isLogin ? 'إنشاء حساب' : 'تسجيل الدخول'}
        </button>
      </p>
    </div>
  );
};

export default Login;