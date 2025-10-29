import React, { useState, useEffect } from 'react';
import axios from 'axios';

const AdBanner = ({ position = 'top' }) => {
  const [ad, setAd] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAd();
  }, [position]);

  const fetchAd = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`/api/ads?position=${position}`);
      
      if (response.data && response.data.length > 0) {
        // ?????? ????? ??????
        const randomAd = response.data[Math.floor(Math.random() * response.data.length)];
        setAd(randomAd);
        
        // ????? ????????
        try {
          await axios.post(`/api/ads/${randomAd._id}/impression`);
        } catch (impressionError) {
          console.log('Could not record impression:', impressionError.message);
        }
      } else {
        setAd(null);
      }
    } catch (error) {
      console.log('No ads available or error fetching ads:', error.message);
      setAd(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAdClick = async () => {
    if (ad && ad.link) {
      window.open(ad.link, '_blank');
      try {
        await axios.post(`/api/ads/${ad._id}/click`);
      } catch (error) {
        console.log('Could not record click:', error.message);
      }
    }
  };

  // ?? ???? ??? ??? ?? ??? ???? ???????
  if (loading || !ad) {
    return null;
  }

  return (
    <div 
      className={`ad-banner ${position} ${ad.link ? 'clickable' : ''}`}
      onClick={handleAdClick}
    >
      <div className="ad-content">
        {ad.imageUrl && (
          <div className="ad-image">
            <img 
              src={ad.imageUrl} 
              alt={ad.title} 
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
        )}
        <div className="ad-text">
          <h4>{ad.title}</h4>
          <p>{ad.content}</p>
        </div>
      </div>
      <div className="ad-badge">?????</div>
    </div>
  );
};

export default AdBanner;