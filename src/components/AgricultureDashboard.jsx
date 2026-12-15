import { useState, useEffect } from 'react';
import { RefreshCw, Image as ImageIcon, Leaf, MapPin, Calendar, User, Filter } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import "../styles/Sat2FarmAdminPortal.css";

const palette = {
  canvas: '#F5F7F1',
  surface: '#FFFFFF',
  border: '#E2E7DD',
  ink: '#16241C',
  inkSoft: '#5B6B5E',
  pine: '#2F5233',
  growth: '#3D8361',
  amber: '#C98A2C',
};

export default function AgricultureDashboard({ user, onPageChange }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cropData, setCropData] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [showFilter, setShowFilter] = useState(false);
  const [filterStage, setFilterStage] = useState('all');
  const [selectedSurvey, setSelectedSurvey] = useState(null);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'images'

  const displayName = user?.name || user?.fullName || user?.first_name || "Agriculture User";

  const fetchCropData = async (stage = 1) => {
    try {
      setLoading(true);
      const baseUrl = import.meta.env.VITE_AGRICULTURE_DASHBOARD_API_URL;
      const apiUrl = `${baseUrl}?stage=${stage}&limit=100&offset=0`;
      
      const response = await axios.get(apiUrl);
      console.log('Agriculture Dashboard API Response:', response.data);

      if (response.data?.success && response.data?.data) {
        setCropData(response.data.data);
        setLastUpdated(new Date());
      } else {
        setCropData([]);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching crop data:', error);
      setCropData([]);
      setLoading(false);
      toast.error('Failed to load crop data');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    const stageToFetch = filterStage === 'all' ? 1 : parseInt(filterStage);
    await fetchCropData(stageToFetch);
    setRefreshing(false);
    toast.success('Dashboard refreshed');
  };

  const handleSurveyClick = (survey) => {
    setSelectedSurvey(survey);
    setViewMode('images');
  };

  const handleBackToList = () => {
    setSelectedSurvey(null);
    setViewMode('list');
  };

  useEffect(() => {
    const stageToFetch = filterStage === 'all' ? 1 : parseInt(filterStage);
    fetchCropData(stageToFetch);
  }, [filterStage]);

  // Get 4 images for selected survey
  const getSurveyImages = (survey) => {
    const images = [];
    if (!survey) return images;
    
    if (survey.imageUrl_1) images.push({ ...survey, imageUrl: survey.imageUrl_1, imageNum: 1 });
    if (survey.imageUrl_2) images.push({ ...survey, imageUrl: survey.imageUrl_2, imageNum: 2 });
    if (survey.imageUrl_3) images.push({ ...survey, imageUrl: survey.imageUrl_3, imageNum: 3 });
    if (survey.imageUrl_4) images.push({ ...survey, imageUrl: survey.imageUrl_4, imageNum: 4 });
    
    return images;
  };

  const surveyImages = getSurveyImages(selectedSurvey);

  // Hardcoded stages 1-7 for filter
  const stageOptions = ['all', '1', '2', '3', '4', '5', '6', '7'];

  const formatTimeAgo = (date) => {
    if (!date) return 'Not synced yet';
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 10) return 'Synced just now';
    if (seconds < 60) return `Synced ${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `Synced ${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `Synced ${hours}h ago`;
  };

  return (
    <div className="main-full" style={{ background: palette.canvas }}>
      <style>{`
        .fr-eyebrow { font-family: var(--font-mono), monospace; letter-spacing: 0.14em; text-transform: uppercase; }
        .fr-display { font-family: var(--font-display), Georgia, serif; }
        .fr-body { font-family: var(--font-display), Georgia, serif; }

        @keyframes frFadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes frPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
        @keyframes frSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .fr-spin { animation: frSpin 1s linear infinite; }
        .fr-card {
          animation: frFadeUp 0.5s ease both;
        }
        .fr-live-dot {
          animation: frPulse 2s ease-in-out infinite;
        }
      `}</style>

      {/* Header */}
      <div className="topbar" style={{ borderBottom: `1px solid ${palette.border}` }}>
        <div className="tb-left">
          <div className="tb-page fr-body" style={{ fontWeight: 600, color: palette.ink }}>Agriculture Dashboard</div>
        </div>
        <div className="tb-right" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              color: palette.inkSoft,
              padding: '6px 10px',
              borderRadius: '999px',
              border: `1px solid ${palette.border}`,
              background: palette.surface
            }}
          >
            <span
              className="fr-live-dot"
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '999px',
                background: palette.growth,
                display: 'inline-block'
              }}
            />
            {formatTimeAgo(lastUpdated)}
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="fr-body"
            style={{
              padding: '8px 16px',
              backgroundColor: palette.pine,
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              cursor: refreshing ? 'not-allowed' : 'pointer',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              opacity: refreshing ? 0.7 : 1
            }}
          >
            <RefreshCw size={14} className={refreshing ? 'fr-spin' : ''} />
            {refreshing ? 'Refreshing' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="content-area">
        <div className="sa-container">
          {/* Welcome Header */}
          <div
            style={{
              position: 'relative',
              overflow: 'hidden',
              borderRadius: '12px',
              background: 'linear-gradient(225deg, #ffffff 0%, #ffffff 100%)',
              padding: '24px',
              marginBottom: '24px'
            }}
          >
            <h1
              className="fr-display"
              style={{ color: '#1a1c17', fontSize: '30px', fontWeight: 500, margin: 0, lineHeight: 1.2 }}
            >
              Welcome ..! {displayName}
            </h1>
            <p
              className="fr-body"
              style={{ color: '#2b2a29', fontSize: '14px', marginTop: '8px', maxWidth: '480px' }}
            >
              Monitor crop field surveys and images from the agriculture dashboard.
            </p>
          </div>

          {/* Loading State */}
          {loading ? (
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              padding: '64px',
              color: palette.inkSoft
            }}>
              <div style={{ textAlign: 'center' }}>
                <RefreshCw size={28} className="fr-spin" style={{ margin: '0 auto 12px', display: 'block' }} />
                <p className="fr-body" style={{ fontSize: '14px' }}>Loading crop data...</p>
              </div>
            </div>
          ) : (
            <>
              {/* Survey List or Image View */}
              {viewMode === 'list' ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <h2
                      className="fr-display"
                      style={{
                        fontSize: '20px',
                        fontWeight: 500,
                        color: palette.ink,
                        margin: '0'
                      }}
                    >
                      Survey List ({cropData.length})
                    </h2>
                    
                    {/* Filter Button */}
                    <div style={{ position: 'relative' }}>
                      <button
                        onClick={() => setShowFilter(!showFilter)}
                        style={{
                          background: 'transparent',
                          border: `1px solid ${palette.border}`,
                          cursor: 'pointer',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '13px',
                          color: palette.inkSoft,
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = `${palette.pine}15`}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <Filter size={16} />
                        {filterStage !== 'all' ? `Stage ${filterStage}` : 'Filter'}
                      </button>

                      {showFilter && (
                        <div style={{
                          position: 'absolute',
                          top: '100%',
                          right: '0',
                          marginTop: '4px',
                          backgroundColor: palette.surface,
                          border: `1px solid ${palette.border}`,
                          borderRadius: '8px',
                          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                          zIndex: 100,
                          minWidth: '200px',
                          padding: '12px'
                        }}>
                          <div style={{ fontSize: '13px', fontWeight: 500, color: palette.ink, marginBottom: '8px' }}>
                            Filter by Stage
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <button
                              onClick={() => { setFilterStage('all'); setShowFilter(false); }}
                              style={{
                                padding: '8px 12px',
                                border: `1px solid ${filterStage === 'all' ? palette.pine : palette.border}`,
                                backgroundColor: filterStage === 'all' ? `${palette.pine}15` : palette.surface,
                                color: filterStage === 'all' ? palette.pine : palette.ink,
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '13px',
                                textAlign: 'left',
                                transition: 'all 0.2s'
                              }}
                            >
                              All Stages
                            </button>
                            {stageOptions.filter(stage => stage !== 'all').map(stage => (
                              <button
                                key={stage}
                                onClick={() => { setFilterStage(stage); setShowFilter(false); }}
                                style={{
                                  padding: '8px 12px',
                                  border: `1px solid ${filterStage === stage ? palette.pine : palette.border}`,
                                  backgroundColor: filterStage === stage ? `${palette.pine}15` : palette.surface,
                                  color: filterStage === stage ? palette.pine : palette.ink,
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  fontSize: '13px',
                                  textAlign: 'left',
                                  transition: 'all 0.2s'
                                }}
                              >
                                Stage {stage}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {cropData.length === 0 ? (
                    <div style={{
                      textAlign: 'center',
                      padding: '48px',
                      color: palette.inkSoft,
                      background: palette.surface,
                      borderRadius: '12px',
                      border: `1px solid ${palette.border}`
                    }}>
                      <ImageIcon size={48} style={{ margin: '0 auto 16px', display: 'block', opacity: 0.5 }} />
                      <p className="fr-body" style={{ fontSize: '14px' }}>{filterStage !== 'all' ? `No surveys for stage: ${filterStage}` : 'No surveys available'}</p>
                    </div>
                  ) : (
                    <div style={{
                      background: palette.surface,
                      borderRadius: '12px',
                      border: `1px solid ${palette.border}`,
                      overflow: 'hidden'
                    }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ backgroundColor: `${palette.pine}10`, borderBottom: `1px solid ${palette.border}` }}>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: palette.pine }}>Survey ID</th>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: palette.pine }}>Stage</th>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: palette.pine }}>User</th>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: palette.pine }}>Mobile</th>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: palette.pine }}>Crop</th>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: palette.pine }}>Condition</th>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: palette.pine }}>Insurance</th>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: palette.pine }}>Scheme</th>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: palette.pine }}>Date</th>
                            <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '13px', fontWeight: 600, color: palette.pine }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cropData.map((survey, index) => (
                            <tr
                              key={survey.cropSurveyID}
                              onClick={() => handleSurveyClick(survey)}
                              style={{
                                borderBottom: `1px solid ${palette.border}`,
                                cursor: 'pointer',
                                transition: 'background-color 0.2s'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = `${palette.growth}08`}
                              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                            >
                              <td style={{ padding: '12px 16px', fontSize: '13px', color: palette.ink }}>{survey.cropSurveyID}</td>
                              <td style={{ padding: '12px 16px', fontSize: '13px', color: palette.ink }}>{survey.cropStageName}</td>
                              <td style={{ padding: '12px 16px', fontSize: '13px', color: palette.ink }}>{survey.userName}</td>
                              <td style={{ padding: '12px 16px', fontSize: '13px', color: palette.ink }}>{survey.mobile}</td>
                              <td style={{ padding: '12px 16px', fontSize: '13px', color: palette.ink }}>{survey.cropName}</td>
                              <td style={{ padding: '12px 16px', fontSize: '13px', color: palette.ink }}>{survey.cropCondition}</td>
                              <td style={{ padding: '12px 16px', fontSize: '13px', color: palette.ink }}>{survey.insuranceCompanyName}</td>
                              <td style={{ padding: '12px 16px', fontSize: '13px', color: palette.ink }}>{survey.schemeName}</td>
                              <td style={{ padding: '12px 16px', fontSize: '13px', color: palette.ink }}>{survey.lastSurveyDate}</td>
                              <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                <button
                                  style={{
                                    padding: '6px 12px',
                                    backgroundColor: palette.pine,
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '12px',
                                    fontWeight: 500
                                  }}
                                >
                                  View Images
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Image View for Selected Survey */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <button
                        onClick={handleBackToList}
                        style={{
                          padding: '8px 16px',
                          backgroundColor: palette.surface,
                          color: palette.ink,
                          border: `1px solid ${palette.border}`,
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '13px',
                          fontWeight: 500,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        ← Back
                      </button>
                      <h2
                        className="fr-display"
                        style={{
                          fontSize: '20px',
                          fontWeight: 500,
                          color: palette.ink,
                          margin: '0'
                        }}
                      >
                        Survey Images - {selectedSurvey?.cropName}
                      </h2>
                    </div>
                  </div>

                  {/* Survey Details */}
                  <div style={{
                    background: palette.surface,
                    borderRadius: '12px',
                    padding: '20px',
                    marginBottom: '20px',
                    border: `1px solid ${palette.border}`
                  }}>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '16px'
                    }}>
                      <div>
                        <div style={{ fontSize: '12px', color: palette.inkSoft, marginBottom: '4px' }}>Survey ID</div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: palette.ink }}>{selectedSurvey?.cropSurveyID}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: palette.inkSoft, marginBottom: '4px' }}>Stage</div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: palette.ink }}>{selectedSurvey?.cropStageName}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: palette.inkSoft, marginBottom: '4px' }}>User</div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: palette.ink }}>{selectedSurvey?.userName}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: palette.inkSoft, marginBottom: '4px' }}>Mobile</div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: palette.ink }}>{selectedSurvey?.mobile}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: palette.inkSoft, marginBottom: '4px' }}>Crop</div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: palette.ink }}>{selectedSurvey?.cropName}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: palette.inkSoft, marginBottom: '4px' }}>Condition</div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: palette.ink }}>{selectedSurvey?.cropCondition}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: palette.inkSoft, marginBottom: '4px' }}>Insurance</div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: palette.ink }}>{selectedSurvey?.insuranceCompanyName}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: palette.inkSoft, marginBottom: '4px' }}>Scheme</div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: palette.ink }}>{selectedSurvey?.schemeName}</div>
                      </div>
                    </div>
                  </div>

                  {surveyImages.length === 0 ? (
                    <div style={{
                      textAlign: 'center',
                      padding: '48px',
                      color: palette.inkSoft,
                      background: palette.surface,
                      borderRadius: '12px',
                      border: `1px solid ${palette.border}`
                    }}>
                      <ImageIcon size={48} style={{ margin: '0 auto 16px', display: 'block', opacity: 0.5 }} />
                      <p className="fr-body" style={{ fontSize: '14px' }}>No images available for this survey</p>
                    </div>
                  ) : (
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                      gap: '20px',
                      marginBottom: '24px'
                    }}>
                      {surveyImages.map((item, index) => (
                        <div
                          key={`${item.cropSurveyID}-${item.imageNum}`}
                          className="fr-card"
                          style={{
                            animationDelay: `${index * 0.1}s`,
                            background: palette.surface,
                            borderRadius: '12px',
                            overflow: 'hidden',
                            border: `1px solid ${palette.border}`,
                            transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-4px)';
                            e.currentTarget.style.boxShadow = '0 12px 24px rgba(0, 0, 0, 0.1)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.boxShadow = 'none';
                          }}
                        >
                      {/* Image */}
                      <div
                        style={{
                          width: '100%',
                          height: '200px',
                          background: '#f5f5f5',
                          position: 'relative',
                          overflow: 'hidden'
                        }}
                      >
                        <img
                          src={item.imageUrl}
                          alt={`Crop image ${item.imageNum}`}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.parentElement.innerHTML = `
                              <div style="display:flex;align-items:center;justify-content:center;height:100%;color:${palette.inkSoft};">
                                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                                  <circle cx="8.5" cy="8.5" r="1.5"/>
                                  <polyline points="21 15 16 10 5 21"/>
                                </svg>
                              </div>
                            `;
                          }}
                        />
                      </div>

                      {/* Card Content */}
                      <div style={{ padding: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                          <Leaf size={16} color={palette.growth} />
                          <span style={{
                            fontSize: '14px',
                            fontWeight: 600,
                            color: palette.ink
                          }}>
                            {item.cropName || 'Unknown Crop'}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', fontSize: '12px', color: palette.inkSoft }}>
                          <MapPin size={14} />
                          <span>{item.districtName || 'Unknown District'}, {item.stateName || 'Unknown State'}</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', fontSize: '12px', color: palette.inkSoft }}>
                          <User size={14} />
                          <span>{item.userName || 'Unknown User'}</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: palette.inkSoft }}>
                          <Calendar size={14} />
                          <span>{item.lastSurveyDate || 'Unknown Date'}</span>
                        </div>

                        <div style={{
                          marginTop: '12px',
                          padding: '8px',
                          background: `${palette.growth}10`,
                          borderRadius: '6px',
                          fontSize: '12px',
                          color: palette.pine,
                          fontWeight: 500
                        }}>
                          Stage: {item.cropStageName || 'Unknown'} | Condition: {item.cropCondition || 'Unknown'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
