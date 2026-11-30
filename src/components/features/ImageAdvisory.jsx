
import { useState, useEffect } from 'react';
import { X, ArrowLeft, Info } from 'lucide-react';
import axios from 'axios';
import { useLanguage } from '../../context/LanguageContext';

export default function ImageAdvisory({ onClose, onBack, farmId, clientId }) {
  const { t } = useLanguage();

  const [advisoryData, setAdvisoryData] = useState(null);
  const [imageData, setImageData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  useEffect(() => {
    if (farmId && clientId) {
      fetchAdvisoryData();
    }
  }, [farmId, clientId]);

  const fetchAdvisoryData = async () => {
    setLoading(true);
    setError(null);

    try {
      const keyResponse = await axios.get(
        import.meta.env.VITE_FETCH_FARMER_KEY_API_URL,
        { params: { client_id: clientId } }
      );

      const apiKey = keyResponse.data.api_key;

      const advisoryResponse = await axios.get(
        import.meta.env.VITE_IMAGE_ADVISORY_API_URL,
        { params: { key: apiKey, farm_id: farmId } }
      );

      const advisory = advisoryResponse.data;

      if (Array.isArray(advisory) && advisory.length > 0) {
        setAdvisoryData(advisory[0]);
      } else {
        setAdvisoryData(null);
      }

      const imageResponse = await axios.get(
        import.meta.env.VITE_RETRIEVE_IMAGE_API_URL,
        { params: { farm_id: farmId, key: apiKey } }
      );

      const image = imageResponse.data;

      if (Array.isArray(image) && image.length > 0) {
        setImageData(image[0]);
      } else {
        setImageData(null);
      }

    } catch (err) {
      setError(t('imageAdvisoryError'));
      console.error('Error fetching advisory data:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ width: '900px', maxWidth: '95vw', maxHeight: '90vh' }}>
        <div className="modal-head">
          <button className="btn btn-ghost btn-sm" onClick={onBack || onClose}>
            <ArrowLeft className="ic-xs" />
          </button>

          <h3>{t('imageAdvisory')}</h3>

          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setShowDisclaimer(true)}
            style={{ marginRight: '8px' }}
            title={t('disclaimer')}
          >
            <Info className="ic-xs" />
          </button>

          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X className="ic-xs" />
          </button>
        </div>

        <div className="modal-body" style={{ overflowY: 'auto' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-2)' }}>
              {t('loadingImageAdvisory')}
            </div>
          ) : error ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#2563eb' }}>
              {error}
            </div>
          ) : (
            <>
              {/* Advisory Image Section */}
              <div style={{
                backgroundColor: '#fff',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                padding: '20px',
                marginBottom: '24px'
              }}>
                <h5 style={{
                  fontSize: '16px',
                  fontWeight: '600',
                  color: 'var(--text-1)',
                  marginBottom: '12px'
                }}>
                  {t('advisoryImage')}
                </h5>

                {imageData && imageData.Image_URL ? (
                  <img
                    src={imageData.Image_URL}
                    alt={t('advisoryImage')}
                    style={{
                      width: '100%',
                      height: 'auto',
                      maxHeight: '400px',
                      objectFit: 'contain',
                      borderRadius: '8px',
                      backgroundColor: '#f1f5f9'
                    }}
                  />
                ) : (
                  <div style={{
                    width: '100%',
                    height: '300px',
                    backgroundColor: '#f1f5f9',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px dashed #cbd5e1'
                  }}>
                    <div style={{ textAlign: 'center', color: '#64748b' }}>
                      <div style={{ fontSize: '14px' }}>
                        {t('noImageAvailable')}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Advisory Details Section */}
              <div style={{
                backgroundColor: '#fff',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                padding: '20px'
              }}>
                <h5 style={{
                  fontSize: '16px',
                  fontWeight: '600',
                  color: 'var(--text-1)',
                  marginBottom: '16px'
                }}>
                  {t('advisoryDetails')}
                </h5>

                {advisoryData ? (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '16px'
                  }}>
                    {advisoryData.crop_name && (
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--text-2)', marginBottom: '4px' }}>
                          {t('cropName')}
                        </div>
                        <div style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-1)' }}>
                          {advisoryData.crop_name}
                        </div>
                      </div>
                    )}

                    {advisoryData.disease_name && (
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--text-2)', marginBottom: '4px' }}>
                          {t('diseaseName')}
                        </div>
                        <div style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-1)' }}>
                          {advisoryData.disease_name}
                        </div>
                      </div>
                    )}

                    {advisoryData.pest_name && (
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--text-2)', marginBottom: '4px' }}>
                          {t('pestName')}
                        </div>
                        <div style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-1)' }}>
                          {advisoryData.pest_name}
                        </div>
                      </div>
                    )}

                    {advisoryData.nutrient_deficiency && (
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--text-2)', marginBottom: '4px' }}>
                          {t('nutrientDeficiency')}
                        </div>
                        <div style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-1)' }}>
                          {advisoryData.nutrient_deficiency}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>
                    {t('noDataAvailable')}
                  </div>
                )}

                {/* Solution Section */}
                {advisoryData && (
                  advisoryData.disease_solution ||
                  advisoryData.pest_solution ||
                  advisoryData.nutrient_management
                ) && (
                  <div style={{
                    marginTop: '20px',
                    paddingTop: '20px',
                    borderTop: '1px solid var(--border)'
                  }}>
                    <h5 style={{
                      fontSize: '16px',
                      fontWeight: '600',
                      color: 'var(--text-1)',
                      marginBottom: '12px'
                    }}>
                      {t('solutionManagement')}
                    </h5>

                    <div style={{
                      fontSize: '14px',
                      color: 'var(--text-1)',
                      lineHeight: '1.6'
                    }}>
                      {advisoryData.disease_solution && (
                        <div style={{ marginBottom: '12px' }}>
                          <strong>{t('diseaseSolution')}:</strong> {advisoryData.disease_solution}
                        </div>
                      )}

                      {advisoryData.pest_solution && (
                        <div style={{ marginBottom: '12px' }}>
                          <strong>{t('pestSolution')}:</strong> {advisoryData.pest_solution}
                        </div>
                      )}

                      {advisoryData.nutrient_management && (
                        <div style={{ marginBottom: '12px' }}>
                          <strong>{t('nutrientManagement')}:</strong> {advisoryData.nutrient_management}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </div>

      {/* Disclaimer Modal */}
      {showDisclaimer && (
        <div className="modal-overlay" style={{ zIndex: 2000 }}>
          <div className="modal" style={{ width: '500px', maxWidth: '90vw' }}>
            <div className="modal-head">
              <h3>{t('disclaimer')}</h3>

              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setShowDisclaimer(false)}
              >
                <X className="ic-xs" />
              </button>
            </div>

            <div className="modal-body">
              <div style={{
                padding: '20px',
                fontSize: '14px',
                lineHeight: '1.6',
                color: 'var(--text-1)'
              }}>
                <p style={{ marginBottom: '12px' }}>
                  {t('imageAdvisoryDisclaimer1')}
                </p>

                <p style={{ marginBottom: '12px' }}>
                  {t('imageAdvisoryDisclaimer2')}
                </p>

                <p>
                  {t('imageAdvisoryDisclaimer3')}
                </p>
              </div>
            </div>

            <div className="modal-actions">
              <button
                className="btn btn-primary"
                onClick={() => setShowDisclaimer(false)}
              >
                {t('iUnderstand')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
