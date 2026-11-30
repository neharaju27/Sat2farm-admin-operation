
import { useState, useEffect } from 'react';
import { X, Languages, RefreshCw, ArrowLeft, Info } from 'lucide-react';
import axios from 'axios';
import { useLanguage } from '../../context/LanguageContext';

export default function SoilReport({ onClose, onBack, farmId, clientId, farmPlan, farmUnlockDate }) {
  const { t } = useLanguage();

  const [pdfUrl, setPdfUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [showLanguageDropdown, setShowLanguageDropdown] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [translating, setTranslating] = useState(false);
  const [regenerationInfo, setRegenerationInfo] = useState({ count: 0, lastRegenDate: null });
  const [showTooltip, setShowTooltip] = useState(false);

  console.log('SoilReport farmPlan:', farmPlan);
  console.log('SoilReport farmUnlockDate:', farmUnlockDate);

  const getRegenerationLimits = () => {
    const planLower = (farmPlan || '').toLowerCase();

    if (planLower.includes('1 month')) {
      return { maxRegenerations: 0, cooldownDays: 0 };
    } else if (planLower.includes('6 month')) {
      return { maxRegenerations: 1, cooldownDays: 90 };
    } else if (planLower.includes('12 month')) {
      return { maxRegenerations: 2, cooldownDays: 180 };
    }

    return { maxRegenerations: 1, cooldownDays: 90 };
  };

  useEffect(() => {
    if (farmId) {
      const history = JSON.parse(localStorage.getItem('soilReportRegeneration') || '{}');
      setRegenerationInfo(history[farmId] || { count: 0, lastRegenDate: null });
    }
  }, [farmId]);

  const isRegenerationAvailable = () => {
    const limits = getRegenerationLimits();

    if (limits.maxRegenerations === 0) return false;
    if (regenerationInfo.count >= limits.maxRegenerations) return false;

    const checkDate = regenerationInfo.lastRegenDate || farmUnlockDate;

    if (checkDate) {
      const dateToCheck = new Date(checkDate);
      const now = new Date();
      const daysSince = (now - dateToCheck) / (1000 * 60 * 60 * 24);

      return daysSince >= limits.cooldownDays;
    }

    return true;
  };

  const getTooltipMessage = () => {
    const limits = getRegenerationLimits();

    if (limits.maxRegenerations === 0) {
      return t('soilRegenerationNotAvailable');
    }

    if (regenerationInfo.count >= limits.maxRegenerations) {
      return t('soilRegenerationLimitReached')
        .replace('{count}', regenerationInfo.count)
        .replace('{max}', limits.maxRegenerations);
    }

    const checkDate = regenerationInfo.lastRegenDate || farmUnlockDate;

    if (checkDate) {
      const dateToCheck = new Date(checkDate);
      const now = new Date();
      const daysSince = (now - dateToCheck) / (1000 * 60 * 60 * 24);
      const daysRemaining = limits.cooldownDays - daysSince;

      if (daysSince < limits.cooldownDays) {
        return t('soilRegenerationAvailableAfter')
          .replace('{days}', Math.ceil(daysRemaining));
      }
    }

    return t('regenerateAvailable');
  };

  const languages = [
    { name: 'English', code: 'en' },
    { name: 'Hindi', code: 'hi' },
    { name: 'Marathi', code: 'mr' },
    { name: 'Telugu', code: 'te' },
    { name: 'Tamil', code: 'ta' },
    { name: 'Kannada', code: 'kn' },
    { name: 'Gujarati', code: 'gu' },
    { name: 'Bengali', code: 'bn' },
    { name: 'Punjabi', code: 'pa' },
    { name: 'Assamese', code: 'as' },
    { name: 'Odia', code: 'or' },
    { name: 'Spanish', code: 'es' },
    { name: 'French', code: 'fr' },
    { name: 'Thai', code: 'th' }
  ];

  useEffect(() => {
    if (farmId && clientId) {
      fetchSoilReport();
    } else if (farmId && !clientId) {
      setError(t('soilReportDataSoon'));
    }
  }, [farmId, clientId]);

  const fetchSoilReport = async () => {
    setLoading(true);
    setError('');

    try {
      const keyResponse = await axios.get(
        `${import.meta.env.VITE_FETCH_FARMER_KEY_API_URL}?client_id=${clientId}`
      );

      const apiKey = keyResponse.data.api_key;

      const reportResponse = await axios.get(
        `${import.meta.env.VITE_SOIL_REPORT_API_URL}?farm_id=${farmId}&key=${apiKey}`
      );

      if (reportResponse.data.pdf) {
        setPdfUrl(reportResponse.data.pdf);
      } else {
        setError(t('soilReportDataSoon'));
      }
    } catch (err) {
      console.error('Error fetching soil report:', err);
      setError(t('soilReportDataSoon'));
    } finally {
      setLoading(false);
    }
  };

  const translateReport = async (langCode) => {
    setTranslating(true);
    setError('');
    setShowLanguageDropdown(false);

    try {
      const keyResponse = await axios.get(
        `${import.meta.env.VITE_FETCH_FARMER_KEY_API_URL}?client_id=${clientId}`
      );

      const apiKey = keyResponse.data.api_key;

      const translateResponse = await axios.get(
        `${import.meta.env.VITE_SOIL_REPORT_TRANSLATE_API_URL}?api_key=${apiKey}&farm_id=${farmId}&lang=${langCode}`
      );

      console.log('Translation API response:', translateResponse.data);

      if (translateResponse.data.pdf) {
        setPdfUrl(translateResponse.data.pdf);
        setSelectedLanguage(langCode);
      } else if (translateResponse.data.status === 'success' && translateResponse.data.message) {
        setError(translateResponse.data.message);
      } else {
        console.error('No PDF in response:', translateResponse.data);
        setError(t('soilTranslationFailed'));
      }
    } catch (err) {
      console.error('Error translating report:', err);
      setError(t('soilTranslationError'));
    } finally {
      setTranslating(false);
    }
  };

  const regenerateSoilReport = async () => {
    setLoading(true);
    setError('');

    try {
      const keyResponse = await axios.get(
        `${import.meta.env.VITE_FETCH_FARMER_KEY_API_URL}?client_id=${clientId}`
      );

      const apiKey = keyResponse.data.api_key;

      const regenerateResponse = await axios.get(
        `${import.meta.env.VITE_SOIL_REPORT_REGENERATE_API_URL}?key=${apiKey}&farm_id=${farmId}&language=${selectedLanguage}`
      );

      console.log('Regenerate API response:', regenerateResponse.data);

      if (regenerateResponse.data.pdf) {
        setPdfUrl(regenerateResponse.data.pdf);

        const history = JSON.parse(localStorage.getItem('soilReportRegeneration') || '{}');

        history[farmId] = {
          count: (regenerationInfo.count || 0) + 1,
          lastRegenDate: new Date().toISOString()
        };

        localStorage.setItem('soilReportRegeneration', JSON.stringify(history));
        setRegenerationInfo(history[farmId]);
      } else if (regenerateResponse.data.status === 'success' && regenerateResponse.data.message) {
        setError(regenerateResponse.data.message);
      } else {
        console.error('No PDF in response:', regenerateResponse.data);
        setError(t('soilRegenerationFailed'));
      }
    } catch (err) {
      console.error('Error regenerating soil report:', err);
      setError(t('soilRegenerationError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ width: '1000px', maxWidth: '95vw', maxHeight: '90vh' }}>
        <div className="modal-head">
          <button className="btn btn-ghost btn-sm" onClick={onBack || onClose}>
            <ArrowLeft className="ic-xs" />
          </button>

          <h3>{t('soilReport')}</h3>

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
          <div style={{ marginBottom: '24px' }}>
            <p style={{ fontSize: '14px', color: 'var(--text-2)', marginBottom: '16px' }}>
              {t('soilReportDescription')}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
            <div style={{ position: 'relative' }}>
              <button
                className="btn btn-primary btn-sm"
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                onClick={() => setShowLanguageDropdown(!showLanguageDropdown)}
                disabled={translating}
              >
                <Languages size={16} />
                {t('translate')}
              </button>

              {showLanguageDropdown && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  backgroundColor: '#fff',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                  zIndex: 100,
                  minWidth: '200px',
                  maxHeight: '300px',
                  overflowY: 'auto'
                }}>
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => translateReport(lang.code)}
                      style={{
                        width: '100%',
                        padding: '10px 16px',
                        textAlign: 'left',
                        border: 'none',
                        backgroundColor: selectedLanguage === lang.code ? '#f0f9ff' : 'transparent',
                        cursor: 'pointer',
                        fontSize: '14px',
                        color: 'var(--text-1)',
                        borderBottom: '1px solid var(--border)'
                      }}
                    >
                      {lang.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {(isRegenerationAvailable() || (farmPlan && !farmPlan?.toLowerCase().includes('1 month'))) && (
              <div
                style={{ position: 'relative' }}
                onMouseEnter={() => setShowTooltip(true)}
                onMouseLeave={() => setShowTooltip(false)}
              >
                <button
                  className={isRegenerationAvailable() ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    opacity: isRegenerationAvailable() ? 1 : 0.6,
                    cursor: isRegenerationAvailable() ? 'pointer' : 'not-allowed'
                  }}
                  onClick={isRegenerationAvailable() ? regenerateSoilReport : undefined}
                  disabled={!isRegenerationAvailable() || loading || translating}
                  title={getTooltipMessage()}
                >
                  <RefreshCw size={16} />
                  {t('regenerate')}
                </button>

                {showTooltip && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    marginTop: '8px',
                    backgroundColor: '#1e293b',
                    color: '#fff',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    whiteSpace: 'nowrap',
                    zIndex: 1000,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    pointerEvents: 'none'
                  }}>
                    {getTooltipMessage()}
                  </div>
                )}
              </div>
            )}
          </div>

          {loading && (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-2)' }}>
              {t('loadingSoilReport')}
            </div>
          )}

          {translating && (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-2)' }}>
              {t('translatingSoilReport')}
            </div>
          )}

          {error && (
            <div style={{
              backgroundColor: '#dbeafe',
              border: '1px solid #93c5fd',
              borderRadius: '8px',
              padding: '16px',
              marginBottom: '16px',
              color: '#2563eb'
            }}>
              {error}
            </div>
          )}

          {!loading && !error && pdfUrl && (
            <div style={{
              backgroundColor: '#fff',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              padding: '20px',
              height: '70vh'
            }}>
              <iframe
                src={pdfUrl}
                style={{ width: '100%', height: '100%', border: 'none' }}
                title={t('soilReportPdf')}
              />
            </div>
          )}

          {!loading && !error && !pdfUrl && (
            <div style={{
              backgroundColor: '#fff',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              padding: '24px'
            }}>
              <div style={{ textAlign: 'center', color: 'var(--text-2)', padding: '40px' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>📄</div>
                <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>
                  {t('soilReportPdf')}
                </div>
                <div style={{ fontSize: '14px' }}>
                  {t('noSoilReportAvailable')}
                </div>
              </div>
            </div>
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
              <div style={{ padding: '20px' }}>
                <h5 style={{ fontSize: '18px', fontWeight: '600', color: 'var(--text-1)', marginBottom: '12px' }}>
                  {t('soilHealth')}
                </h5>

                <p style={{ fontSize: '14px', color: 'var(--text-1)', lineHeight: '1.6', marginBottom: '20px' }}>
                  {t('soilHealthDisclaimer')}
                </p>

                <h5 style={{ fontSize: '18px', fontWeight: '600', color: 'var(--text-1)', marginBottom: '12px' }}>
                  {t('fertiliserRecommendation')}
                </h5>

                <p style={{ fontSize: '14px', color: 'var(--text-1)', lineHeight: '1.6' }}>
                  {t('fertiliserRecommendationDisclaimer')}
                </p>
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn btn-primary" onClick={() => setShowDisclaimer(false)}>
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
