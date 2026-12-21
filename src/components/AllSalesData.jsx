import { useState, useEffect } from "react";
import { RefreshCw, ArrowLeft } from "lucide-react";
import axios from "axios";
import toast from 'react-hot-toast';
import "../styles/Sat2FarmAdminPortal.css";

// ---- Design tokens -------------------------------------------------------
const palette = {
  canvas: '#F5F7F1',
  surface: '#FFFFFF',
  border: '#E2E7DD',
  ink: '#16241C',
  inkSoft: '#5B6B5E',
  inkFaint: '#8B9A8E',
  pine: '#2F5233',
  pineDeep: '#16241C',
  amber: '#C98A2C',
  amberDeep: '#A56A1D',
  growth: '#3D8361',
  slate: '#3E6D9C',
  rust: '#B5432B',
  teal: '#14B8A6',
};

export default function AllSalesData({ user, onPageChange, filterParams: initialFilterParams }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [allSalesData, setAllSalesData] = useState([]);
  const [filterParams, setFilterParams] = useState(initialFilterParams || null);

  const displayName = user?.name || user?.fullName || user?.first_name || "Operation User";

  const formatNumber = (num) => {
    return num.toLocaleString();
  };

  const formatCurrency = (num) => {
    return '₹' + num.toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
  };

  const calculateConversionRate = (value, total) => {
    if (total === 0) return 0;
    return ((value / total) * 100).toFixed(1);
  };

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

  const fetchAllSalesData = async (params = null) => {
    try {
      setLoading(true);
      const baseUrl = import.meta.env.VITE_OPERATION_DASHBOARD_API_URL;

      // Build URL with filter parameters if provided
      let url = `${baseUrl}?user=operation&allsalesdata=1`;
      if (params) {
        url += '&filter';
        if (params.month) {
          url += `&month=${params.month}`;
        }
        if (params.year) {
          url += `&year=${params.year}`;
        }
        if (params.financialYear) {
          url += `&financial_year=${params.financialYear}`;
        }
        if (params.startDate && params.endDate) {
          // Convert date format from YYYY-MM-DD to MM/DD/YYYY
          const formatDate = (dateStr) => {
            const [year, month, day] = dateStr.split('-');
            return `${month}/${day}/${year}`;
          };
          url += `&custom&from_date=${formatDate(params.startDate)}&to_date=${formatDate(params.endDate)}`;
        }
      }

      console.log('All Sales Data API URL:', url);
      const response = await axios.get(url);
      console.log('All Sales Data API Response:', response.data);

      const salesData = response.data?.data || [];

      // Map the data to match the component's structure
      const mappedData = salesData.map(item => ({
        salesName: item.sales_name,
        totalLeads: item.total_leads || 0,
        initialConnect: item.initial_connect || 0,
        scheduledDemo: item.scheduled_demo || 0,
        initialProposal: item.initial_proposal || 0,
        negotiation: item.negotiation || 0,
        closedWonDeals: item.closed_won_deals || 0,
        assignedToGreenTeam: item.green_team_assigned || 0
      }));

      setAllSalesData(mappedData);
      setLastUpdated(new Date());
      setLoading(false);
    } catch (error) {
      console.error('Error fetching all sales data:', error);
      setLoading(false);
      toast.error('Failed to load all sales data');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAllSalesData(filterParams);
    setRefreshing(false);
    toast.success('Data refreshed');
  };

  useEffect(() => {
    fetchAllSalesData(filterParams);
  }, []);

  // Update filter params when they change from parent
  useEffect(() => {
    if (initialFilterParams !== undefined) {
      setFilterParams(initialFilterParams);
      fetchAllSalesData(initialFilterParams);
    }
  }, [initialFilterParams]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="main-full" style={{ background: palette.canvas }}>
      <style>{`
        .fr-display { font-family: var(--font-display), Georgia, serif; }
        .fr-body { font-family: var(--font-display), Georgia, serif; }
        .fr-mono { font-family: var(--font-mono), monospace; }

        @keyframes frPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
        @keyframes frSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .fr-spin { animation: frSpin 1s linear infinite; }
        .fr-live-dot {
          animation: frPulse 2s ease-in-out infinite;
        }
      `}</style>

      {/* Header */}
      <div className="topbar" style={{ borderBottom: `1px solid ${palette.border}` }}>
        <div className="tb-left" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={() => onPageChange('operation-dashboard')}
            className="fr-body"
            style={{
              padding: '8px 12px',
              backgroundColor: 'transparent',
              color: palette.inkSoft,
              border: `1px solid ${palette.border}`,
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <ArrowLeft size={14} />
            Back
          </button>
          <div className="tb-page fr-body" style={{ fontWeight: 600, color: palette.ink }}>All Sales Data</div>
        </div>
        <div className="tb-right" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            className="fr-mono"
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
              backgroundColor: palette.ink,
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
                <p className="fr-body" style={{ fontSize: '14px' }}>Loading sales data…</p>
              </div>
            </div>
          ) : (
            <>
              <h2
                className="fr-display"
                style={{
                  fontSize: '20px',
                  fontWeight: 500,
                  color: palette.ink,
                  marginBottom: '20px',
                  marginTop: '0'
                }}
              >
                All Sales Data
              </h2>
              


              <div style={{
                background: palette.surface,
                borderRadius: '12px',
                border: `1px solid ${palette.border}`,
                overflow: 'hidden'
              }}>
                <div style={{
                  overflowX: 'auto'
                }}>
                  <table style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '13px'
                  }}>
                    <thead>
                      <tr style={{
                        background: palette.canvas,
                        borderBottom: `1px solid ${palette.border}`
                      }}>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'left',
                          fontWeight: 600,
                          color: palette.ink,
                          fontSize: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>
                          Sales Name
                        </th>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'right',
                          fontWeight: 600,
                          color: palette.ink,
                          fontSize: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>
                          Total Leads
                        </th>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'right',
                          fontWeight: 600,
                          color: palette.ink,
                          fontSize: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>
                          Initial Connect
                        </th>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'right',
                          fontWeight: 600,
                          color: palette.ink,
                          fontSize: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>
                          Scheduled Demo
                        </th>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'right',
                          fontWeight: 600,
                          color: palette.ink,
                          fontSize: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>
                          Initial Proposal
                        </th>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'right',
                          fontWeight: 600,
                          color: palette.ink,
                          fontSize: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>
                          Negotiation
                        </th>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'right',
                          fontWeight: 600,
                          color: palette.ink,
                          fontSize: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>
                          Closed Won Deals
                        </th>
                        <th style={{
                          padding: '12px 16px',
                          textAlign: 'right',
                          fontWeight: 600,
                          color: palette.ink,
                          fontSize: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>
                          Green Team Assigned
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {allSalesData.map((row, index) => (
                        <tr
                          key={row.salesName}
                          style={{
                            borderBottom: index < allSalesData.length - 1 ? `1px solid ${palette.border}` : 'none',
                            transition: 'background-color 0.18s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#f0fdf4';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = palette.surface;
                          }}
                        >
                          <td style={{
                            padding: '12px 16px',
                            color: palette.ink,
                            fontWeight: 500
                          }}>
                            {row.salesName}
                          </td>
                          <td style={{
                            padding: '12px 16px',
                            textAlign: 'right',
                            color: palette.pine,
                            fontWeight: 600
                          }}>
                            {formatNumber(row.totalLeads)}
                          </td>
                          <td style={{
                            padding: '12px 16px',
                            textAlign: 'right',
                            color: palette.amber,
                            fontWeight: 600
                          }}>
                            {formatNumber(row.initialConnect)} <span style={{ color: palette.inkFaint, fontWeight: 400, marginLeft: '4px' }}>({calculateConversionRate(row.initialConnect, row.totalLeads)}%)</span>
                          </td>
                          <td style={{
                            padding: '12px 16px',
                            textAlign: 'right',
                            color: palette.slate,
                            fontWeight: 600
                          }}>
                            {formatNumber(row.scheduledDemo)} <span style={{ color: palette.inkFaint, fontWeight: 400, marginLeft: '4px' }}>({calculateConversionRate(row.scheduledDemo, row.initialConnect)}%)</span>
                          </td>
                          <td style={{
                            padding: '12px 16px',
                            textAlign: 'right',
                            color: palette.growth,
                            fontWeight: 600
                          }}>
                            {formatNumber(row.initialProposal)} <span style={{ color: palette.inkFaint, fontWeight: 400, marginLeft: '4px' }}>({calculateConversionRate(row.initialProposal, row.scheduledDemo)}%)</span>
                          </td>
                          <td style={{
                            padding: '12px 16px',
                            textAlign: 'right',
                            color: palette.amberDeep,
                            fontWeight: 600
                          }}>
                            {formatNumber(row.negotiation)} <span style={{ color: palette.inkFaint, fontWeight: 400, marginLeft: '4px' }}>({calculateConversionRate(row.negotiation, row.initialProposal)}%)</span>
                          </td>
                          <td style={{
                            padding: '12px 16px',
                            textAlign: 'right',
                            color: palette.teal,
                            fontWeight: 600
                          }}>
                            {formatNumber(row.closedWonDeals)} <span style={{ color: palette.inkFaint, fontWeight: 400, marginLeft: '4px' }}>({calculateConversionRate(row.closedWonDeals, row.negotiation)}%)</span>
                          </td>
                          <td style={{
                            padding: '12px 16px',
                            textAlign: 'right',
                            color: palette.inkSoft,
                            fontWeight: 600
                          }}>
                            {formatNumber(row.assignedToGreenTeam)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
