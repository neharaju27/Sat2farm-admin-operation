
import { useState, useEffect } from 'react';
import { X, ArrowLeft, Info } from 'lucide-react';
import axios from 'axios';
import { useLanguage } from '../../context/LanguageContext';

export default function Irrigation({ onClose, onBack, farmId, clientId }) {
  const { t } = useLanguage();

  const [irrigationData, setIrrigationData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [remarks, setRemarks] = useState('');
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  useEffect(() => {
    if (farmId && clientId) {
      fetchIrrigationData();
    } else if (farmId && !clientId) {
      setError(t('irrigationDataNotAvailable'));
    }
  }, [farmId, clientId]);

  const fetchIrrigationData = async () => {
    setLoading(true);
    setError('');

    try {
      const keyResponse = await axios.get(
        `${import.meta.env.VITE_FETCH_FARMER_KEY_API_URL}?client_id=${clientId}`
      );

      const apiKey = keyResponse.data.api_key;

      const irrigationResponse = await axios.get(
        `${import.meta.env.VITE_IRRIGATION_DATA_API_URL}?farm_id=${farmId}&key=${apiKey}`
      );

      console.log('Irrigation API response:', irrigationResponse.data);

      if (
        irrigationResponse.data.status === 'success' &&
        irrigationResponse.data.Irrigation_data
      ) {
        try {
          const s3Response = await axios.get(
            irrigationResponse.data.Irrigation_data
          );

          const data = s3Response.data;

          setRemarks(data.Remarks || '');

          const tableData = [];

          Object.keys(data).forEach(date => {
            if (date !== 'Remarks') {
              const dateData = data[date];

              Object.keys(dateData).forEach(type => {
                tableData.push({
                  date,
                  type,
                  grossIrrigation: dateData[type].Gross_Irrig,
                  irrigationFrequency: dateData[type].Irrig_freq
                });
              });
            }
          });

          setIrrigationData(tableData);
        } catch (s3Err) {
          console.error('Error fetching S3 data:', s3Err);
          setError(t('irrigationDataAvailableTomorrow'));
        }
      } else if (
        irrigationResponse.data.error &&
        irrigationResponse.data.error.toLowerCase().includes(
          'corresponding data is not available'
        )
      ) {
        setError(t('irrigationDataAvailableTomorrow'));
      } else if (irrigationResponse.data.error) {
        setError(irrigationResponse.data.error);
      } else {
        setError(t('irrigationDataNotAvailable'));
      }
    } catch (err) {
      console.error('Error fetching irrigation data:', err);

      if (
        err.response &&
        err.response.data &&
        err.response.data.error &&
        err.response.data.error.toLowerCase().includes(
          'corresponding data is not available'
        )
      ) {
        setError(t('irrigationDataAvailableTomorrow'));
      } else {
        setError(t('irrigationDataNotAvailable'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div
        className="modal"
        style={{
          width: '1000px',
          maxWidth: '95vw',
          maxHeight: '90vh'
        }}
      >
        <div className="modal-head">
          <button
            className="btn btn-ghost btn-sm"
            onClick={onBack || onClose}
          >
            <ArrowLeft className="ic-xs" />
          </button>

          <h3>{t('irrigation')}</h3>

          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setShowDisclaimer(true)}
            style={{ marginRight: '8px' }}
            title={t('disclaimer')}
          >
            <Info className="ic-xs" />
          </button>

          <button
            className="btn btn-ghost btn-sm"
            onClick={onClose}
          >
            <X className="ic-xs" />
          </button>
        </div>

        <div className="modal-body" style={{ overflowY: 'auto' }}>
          <div style={{ marginBottom: '24px' }}>
            <p
              style={{
                fontSize: '14px',
                color: 'var(--text-2)',
                marginBottom: '16px'
              }}
            >
              {t('smartIrrigationDescription')}
            </p>
          </div>

          {loading && (
            <div
              style={{
                textAlign: 'center',
                padding: '40px',
                color: 'var(--text-2)'
              }}
            >
              {t('loadingIrrigationData')}
            </div>
          )}

          {error && (
            <div
              style={{
                backgroundColor: '#dbeafe',
                border: '1px solid #93c5fd',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '16px',
                color: '#2563eb'
              }}
            >
              {error}
            </div>
          )}

          {!loading && !error && (
            <>
              {remarks && (
                <div
                  style={{
                    backgroundColor: '#fef3c7',
                    border: '1px solid #fcd34d',
                    borderRadius: '8px',
                    padding: '16px',
                    marginBottom: '16px',
                    color: '#92400e',
                    fontSize: '14px'
                  }}
                >
                  <strong>{t('remarks')}:</strong> {remarks}
                </div>
              )}

              <div
                style={{
                  backgroundColor: '#fff',
                  border: '1px solid var(--border)',
                  borderRadius: '12px',
                  padding: '20px'
                }}
              >
                {irrigationData.length > 0 ? (
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      marginBottom: '16px'
                    }}
                  >
                    <thead>
                      <tr style={{ borderBottom: '2px solid var(--border)' }}>
                        {[
                          'date',
                          'type',
                          'grossIrrigationMm',
                          'irrigationFrequencyDays'
                        ].map(key => (
                          <th
                            key={key}
                            style={{
                              padding: '12px',
                              textAlign: 'left',
                              fontSize: '14px',
                              fontWeight: '600',
                              color: 'var(--text-1)',
                              backgroundColor: '#f8fafc'
                            }}
                          >
                            {t(key)}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {irrigationData.map((row, index) => (
                        <tr
                          key={index}
                          style={{ borderBottom: '1px solid var(--border)' }}
                        >
                          <td style={{
                            padding: '12px',
                            fontSize: '14px',
                            color: 'var(--text-1)'
                          }}>
                            {row.date}
                          </td>

                          <td style={{
                            padding: '12px',
                            fontSize: '14px',
                            color: 'var(--text-1)',
                            fontWeight: '500'
                          }}>
                            {row.type}
                          </td>

                          <td style={{
                            padding: '12px',
                            fontSize: '14px',
                            color: 'var(--text-1)'
                          }}>
                            {row.grossIrrigation}
                          </td>

                          <td style={{
                            padding: '12px',
                            fontSize: '14px',
                            color: 'var(--text-1)'
                          }}>
                            {row.irrigationFrequency}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '40px',
                      color: 'var(--text-2)'
                    }}
                  >
                    {t('noIrrigationDataAvailable')}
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
          <div
            className="modal"
            style={{ width: '500px', maxWidth: '90vw' }}
          >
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
              <div style={{ padding: '20px' }}>
                <h5 style={{
                  fontSize: '18px',
                  fontWeight: '600',
                  color: 'var(--text-1)',
                  marginBottom: '12px'
                }}>
                  {t('irrigationAdvisory')}
                </h5>

                <p style={{
                  fontSize: '14px',
                  color: 'var(--text-1)',
                  lineHeight: '1.6',
                  marginBottom: '20px'
                }}>
                  {t('irrigationScheduleDisclaimer')}
                </p>

                <h5 style={{
                  fontSize: '18px',
                  fontWeight: '600',
                  color: 'var(--text-1)',
                  marginBottom: '12px'
                }}>
                  {t('interpretationMmFrequency')}
                </h5>

                <p style={{
                  fontSize: '14px',
                  color: 'var(--text-1)',
                  lineHeight: '1.6'
                }}>
                  {t('irrigationMmExplanation')}
                </p>
              </div>
            </div>

            <div className="modal-actions">
              <button
                className="btn btn-primary"
                onClick={() => setShowDisclaimer(false)}
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
