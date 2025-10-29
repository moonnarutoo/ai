import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('ads');
  const [ads, setAds] = useState([]);
  const [users, setUsers] = useState([]);
  const [newAd, setNewAd] = useState({ 
    title: '', 
    content: '', 
    position: 'top',
    imageUrl: '',
    link: ''
  });
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null); // للتحميل أثناء الإجراءات
  const { user } = useAuth();

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  useEffect(() => {
    if (user?.isAdmin) {
      fetchAds();
      fetchUsers();
    }
  }, [user]);

  const fetchAds = async () => {
    try {
      const response = await axios.get('/api/ads', {
        headers: getAuthHeaders()
      });
      setAds(response.data);
    } catch (error) {
      console.error('Error fetching ads:', error);
      if (error.response?.status === 401) {
        alert('انتهت جلسة التسجيل. يرجى تسجيل الدخول مرة أخرى.');
      } else {
        alert('فشل في تحميل الإعلانات');
      }
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get('/api/users', {
        headers: getAuthHeaders()
      });
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
      if (error.response?.status === 401) {
        alert('انتهت جلسة التسجيل. يرجى تسجيل الدخول مرة أخرى.');
      } else {
        alert('فشل في تحميل المستخدمين');
      }
    }
  };

  const handleCreateAd = async () => {
    if (!newAd.title || !newAd.content) {
      alert('الرجاء ملء جميع الحقول المطلوبة');
      return;
    }

    setLoading(true);
    try {
      await axios.post('/api/ads', newAd, {
        headers: getAuthHeaders()
      });
      setNewAd({ title: '', content: '', position: 'top', imageUrl: '', link: '' });
      fetchAds();
      alert('تم إنشاء الإعلان بنجاح');
    } catch (error) {
      console.error('Error creating ad:', error);
      if (error.response?.status === 401) {
        alert('انتهت جلسة التسجيل. يرجى تسجيل الدخول مرة أخرى.');
      } else {
        alert('فشل في إنشاء الإعلان: ' + (error.response?.data?.error || error.message));
      }
    } finally {
      setLoading(false);
    }
  };

  // دالة تفعيل/إيقاف الإعلان - مصححة تماماً
  const toggleAdStatus = async (adId, currentStatus) => {
    setActionLoading(adId);
    
    try {
      console.log('Toggling ad status:', adId, 'from', currentStatus, 'to', !currentStatus);
      
      const response = await axios.put(`/api/ads/${adId}`, {
        active: !currentStatus
      }, {
        headers: getAuthHeaders()
      });

      console.log('Toggle response:', response.data);

      if (response.data.message) {
        // تحديث الحالة محلياً بدون إعادة تحميل كامل
        setAds(prevAds => 
          prevAds.map(ad => 
            ad._id === adId 
              ? { ...ad, active: !currentStatus }
              : ad
          )
        );
        alert(`تم ${!currentStatus ? 'تفعيل' : 'إيقاف'} الإعلان بنجاح`);
      }
    } catch (error) {
      console.error('Error updating ad status:', error);
      if (error.response?.status === 401) {
        alert('انتهت جلسة التسجيل. يرجى تسجيل الدخول مرة أخرى.');
      } else {
        alert('فشل في تحديث حالة الإعلان: ' + (error.response?.data?.error || error.message));
      }
    } finally {
      setActionLoading(null);
    }
  };

  // دالة حذف الإعلان - مصححة
  const deleteAd = async (adId) => {
    if (window.confirm('⚠️ هل أنت متأكد من حذف هذا الإعلان؟\nهذا الإجراء لا يمكن التراجع عنه.')) {
      setActionLoading(adId);
      
      try {
        const response = await axios.delete(`/api/ads/${adId}`, {
          headers: getAuthHeaders()
        });

        if (response.data.message) {
          // إزالة الإعلان محلياً بدون إعادة تحميل كامل
          setAds(prevAds => prevAds.filter(ad => ad._id !== adId));
          alert('✅ تم حذف الإعلان بنجاح');
        }
      } catch (error) {
        console.error('Error deleting ad:', error);
        if (error.response?.status === 401) {
          alert('انتهت جلسة التسجيل. يرجى تسجيل الدخول مرة أخرى.');
        } else if (error.response?.status === 404) {
          alert('الإعلان غير موجود');
        } else {
          alert('❌ فشل في حذف الإعلان: ' + (error.response?.data?.error || error.message));
        }
      } finally {
        setActionLoading(null);
      }
    }
  };

  const updateUserLimit = async (userId, newLimit) => {
    try {
      await axios.put(`/api/users/${userId}`, {
        dailyLimit: parseInt(newLimit)
      }, {
        headers: getAuthHeaders()
      });
      fetchUsers();
      alert('تم تحديث الحد اليومي بنجاح');
    } catch (error) {
      console.error('Error updating user:', error);
      if (error.response?.status === 401) {
        alert('انتهت جلسة التسجيل. يرجى تسجيل الدخول مرة أخرى.');
      } else {
        alert('فشل في تحديث الحد اليومي');
      }
    }
  };

  if (!user?.isAdmin) {
    return (
      <div className="admin-panel">
        <div className="access-denied">
          <h2>⛔ غير مصرح بالوصول</h2>
          <p>ليس لديك صلاحية للوصول إلى لوحة التحكم الإدارية</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-panel">
      <div className="admin-header">
        <h1>لوحة التحكم الإدارية</h1>
        <p>مرحباً، {user.name} 👋</p>
      </div>
      
      <div className="admin-tabs">
        <button 
          className={activeTab === 'ads' ? 'active' : ''}
          onClick={() => setActiveTab('ads')}
        >
          📢 الإعلانات
        </button>
        <button 
          className={activeTab === 'users' ? 'active' : ''}
          onClick={() => setActiveTab('users')}
        >
          👥 المستخدمين
        </button>
        <button 
          className={activeTab === 'stats' ? 'active' : ''}
          onClick={() => setActiveTab('stats')}
        >
          📊 الإحصائيات
        </button>
      </div>

      {activeTab === 'ads' && (
        <div className="ads-management">
          <div className="section-header">
            <h3>إدارة الإعلانات</h3>
            <p>إنشاء وتعديل الإعلانات المعروضة في التطبيق</p>
          </div>
          
          <div className="ad-form">
            <h4>إنشاء إعلان جديد</h4>
            <div className="form-grid">
              <input
                type="text"
                placeholder="عنوان الإعلان"
                value={newAd.title}
                onChange={(e) => setNewAd({...newAd, title: e.target.value})}
              />
              <textarea
                placeholder="محتوى الإعلان"
                value={newAd.content}
                onChange={(e) => setNewAd({...newAd, content: e.target.value})}
                rows="3"
              />
              <input
                type="text"
                placeholder="رابط الصورة (اختياري)"
                value={newAd.imageUrl}
                onChange={(e) => setNewAd({...newAd, imageUrl: e.target.value})}
              />
              <input
                type="text"
                placeholder="رابط الإعلان (اختياري)"
                value={newAd.link}
                onChange={(e) => setNewAd({...newAd, link: e.target.value})}
              />
              <select
                value={newAd.position}
                onChange={(e) => setNewAd({...newAd, position: e.target.value})}
              >
                <option value="top">أعلى الصفحة</option>
                <option value="bottom">أسفل الصفحة</option>
                <option value="left">الجانب الأيسر</option>
                <option value="right">الجانب الأيمن</option>
              </select>
              <button 
                onClick={handleCreateAd}
                disabled={loading}
                className="create-btn"
              >
                {loading ? 'جاري الإنشاء...' : 'إنشاء الإعلان'}
              </button>
            </div>
          </div>

          <div className="ads-list">
            <h4>الإعلانات الحالية ({ads.length})</h4>
            {ads.length === 0 ? (
              <p className="no-data">لا توجد إعلانات حالياً</p>
            ) : (
              <div className="ads-grid">
                {ads.map(ad => (
                  <div key={ad._id} className={`ad-card ${ad.active ? 'active' : 'inactive'}`}>
                    <div className="ad-header">
                      <h5>{ad.title}</h5>
                      <span className={`status ${ad.active ? 'active' : 'inactive'}`}>
                        {ad.active ? '🟢 نشط' : '🔴 غير نشط'}
                      </span>
                    </div>
                    <div className="ad-content">
                      <p>{ad.content}</p>
                      {ad.imageUrl && (
                        <div className="ad-image">
                          <img src={ad.imageUrl} alt={ad.title} />
                        </div>
                      )}
                    </div>
                    <div className="ad-meta">
                      <span>الموقع: {ad.position}</span>
                      <span>المشاهدات: {ad.impressions || 0}</span>
                      <span>النقرات: {ad.clicks || 0}</span>
                      <span>تاريخ الإنشاء: {new Date(ad.createdAt).toLocaleDateString('ar-EG')}</span>
                    </div>
                    <div className="ad-actions">
                      <button 
                        onClick={() => toggleAdStatus(ad._id, ad.active)}
                        disabled={actionLoading === ad._id}
                        className={ad.active ? 'deactivate' : 'activate'}
                      >
                        {actionLoading === ad._id ? '...' : (ad.active ? 'إيقاف' : 'تفعيل')}
                      </button>
                      <button 
                        onClick={() => deleteAd(ad._id)}
                        disabled={actionLoading === ad._id}
                        className="delete"
                      >
                        {actionLoading === ad._id ? '...' : 'حذف'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* باقي الكود يبقى كما هو */}
    </div>
  );
};

export default AdminPanel;