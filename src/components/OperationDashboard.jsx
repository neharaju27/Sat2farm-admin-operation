import { useState, useEffect } from "react";
import React from "react";
import {
  DollarSign, CheckCircle, FileText, Leaf, Sprout, IndianRupee,
  ArrowUpRight, ArrowDownRight, RefreshCw, Filter, Target
} from "lucide-react";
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

export default function OperationDashboard({ user, onPageChange, filterParams: initialFilterParams }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [showFilter, setShowFilter] = useState(false);
  const [filterType, setFilterType] = useState('month'); // 'month', 'financial_year', 'custom'
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [filterFinancialYear, setFilterFinancialYear] = useState('');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [availableYears, setAvailableYears] = useState([]);
  const [isFilterApplied, setIsFilterApplied] = useState(false);
  const [selectedFunnelStage, setSelectedFunnelStage] = useState(null);
  const [selectedFunnelStageParam, setSelectedFunnelStageParam] = useState(null);
  const [funnelStageData, setFunnelStageData] = useState([]);
  const [loadingFunnelStage, setLoadingFunnelStage] = useState(false);
  const [sortOrder, setSortOrder] = useState('asc');
  const [sortField, setSortField] = useState('count');
  const [currentFilterParams, setCurrentFilterParams] = useState(initialFilterParams || null);
  const [metrics, setMetrics] = useState({
    leads: 0,
    initialConnect: 0,
    scheduledDemo: 0,
    initialProposal: 0,
    negotiation: 0,
    closedWonDeals: 0,
    assignedToGreenTeam: 0,
    leadsGrowth: 0,
    dealsGrowth: 0,
    revenueGrowth: 0,
    totalDealValue: 0,
    closedWonAmount: 0,
    invoicedAmount: 0,
    paidAmount: 0,
    invoicedPaidAmount: 0
  });
  const [summaryData, setSummaryData] = useState({
    total_accounts: 0,
    overall_conversion: 0,
    total_not_converted: 0,
    largest_drop_off: 0,
    largest_drop_off_stage: ''
  });

  const displayName = user?.name || user?.fullName || user?.first_name || "Operation User";

  const formatNumber = (num) => {
    if (num === undefined || num === null || isNaN(num)) {
      return '0';
    }
    return num.toLocaleString();
  };

  const formatCurrency = (num) => {
    if (num === undefined || num === null || isNaN(num)) {
      return '₹0';
    }
    if (num >= 100000) {
      const lakhs = (num / 100000).toFixed(1);
      return `₹${lakhs} L`;
    }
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

  const fetchDashboardData = async (filterParams = null) => {
  try {
    setLoading(true);
    const currentUserName = user?.name || user?.phone_number || 'Operation';
    const encodedUser = encodeURIComponent(currentUserName);
    const baseUrl = import.meta.env.VITE_OPERATION_DASHBOARD_API_URL;

    // Build URL with filter parameters if provided
    let url;
    if (filterParams) {
      url = `${baseUrl}?filter`;
      if (filterParams.month) {
        url += `&month=${filterParams.month}`;
      }
      if (filterParams.year) {
        url += `&year=${filterParams.year}`;
      }
      if (filterParams.financialYear) {
        url += `&financial_year=${filterParams.financialYear}`;
      }
      if (filterParams.startDate && filterParams.endDate) {
        // Convert date format from YYYY-MM-DD to MM/DD/YYYY
        const formatDate = (dateStr) => {
          const [year, month, day] = dateStr.split('-');
          return `${month}/${day}/${year}`;
        };
        url += `&custom&from_date=${formatDate(filterParams.startDate)}&to_date=${formatDate(filterParams.endDate)}`;
      }
    } else {
      url = `${baseUrl}?user=${encodedUser}`;
    }

    console.log('Operation Dashboard API URL:', url);

    // Fetch all data from operation_dashboard API
    const response = await axios.get(url);
    console.log('Operation Dashboard API Response:', response.data);

    const leadsCount = response.data?.total_leads || 0;
    const initialConnect = response.data?.initial_connect || 0;
    const scheduledDemo = response.data?.scheduled_demo || 0;
    const initialProposal = response.data?.initial_proposal || 0;
    const negotiation = response.data?.negotiation || 0;
    const closedWonDeals = response.data?.closed_won_deals || 0;
    const assignedToGreenTeam = response.data?.green_team_assigned || 0;

    const totalDealValue = parseFloat(response.data?.total_deal_amount || 0);
    console.log('Total Deal Value:', totalDealValue);

    // Extract amounts from data array based on deal_stage
    const dealData = response.data?.data || [];
    console.log('Deal Data Array:', dealData);

    const closedWonAmount = parseFloat(dealData.find(item => item.deal_stage === 'Closed Won')?.deal_amount || 0);
    console.log('Closed Won Amount:', closedWonAmount);

    const invoicedAmount = parseFloat(dealData.find(item => item.deal_stage === 'Invoiced')?.deal_amount || 0);
    console.log('Invoiced Amount:', invoicedAmount);

    const paidAmount = parseFloat(dealData.find(item => item.deal_stage === 'Paid')?.deal_amount || 0);
    console.log('Paid Amount:', paidAmount);

    console.log('Assigned to Green Team:', assignedToGreenTeam);

    // Extract summary data from API response
    const summary = response.data?.summary || {};
    setSummaryData({
      total_accounts: summary.total_accounts || 0,
      overall_conversion: summary.overall_conversion || 0,
      total_not_converted: summary.total_not_converted || 0,
      largest_drop_off: summary.largest_drop_off || 0,
      largest_drop_off_stage: summary.largest_drop_off_stage || ''
    });

    setMetrics({
      leads: leadsCount,
      initialConnect: initialConnect,
      scheduledDemo: scheduledDemo,
      initialProposal: initialProposal,
      negotiation: negotiation,
      closedWonDeals: closedWonDeals,
      assignedToGreenTeam: assignedToGreenTeam,
      leadsGrowth: 0,
      dealsGrowth: 0,
      revenueGrowth: 0,
      totalDealValue,
      closedWonAmount,
      invoicedAmount,
      paidAmount,
      invoicedPaidAmount: invoicedAmount + paidAmount
    });

    setLastUpdated(new Date());
    setLoading(false);

    // Store the filter params for use in funnel stage data fetch
    if (filterParams) {
      setCurrentFilterParams(filterParams);
    } else {
      setCurrentFilterParams(null);
    }
  } catch (error) {
    console.error('Error fetching operation dashboard data:', error);
    setMetrics({
      leads: 0,
      initialConnect: 0,
      scheduledDemo: 0,
      initialProposal: 0,
      negotiation: 0,
      closedWonDeals: 0,
      assignedToGreenTeam: 0,
      leadsGrowth: 0,
      dealsGrowth: 0,
      revenueGrowth: 0,
      totalDealValue: 0,
      closedWonAmount: 0,
      invoicedAmount: 0,
      paidAmount: 0
    });
    setSummaryData({
      total_accounts: 0,
      overall_conversion: 0,
      total_not_converted: 0,
      largest_drop_off: 0,
      largest_drop_off_stage: ''
    });
    setLoading(false);
    toast.error('Failed to load dashboard data');
  }
};

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
    toast.success('Dashboard refreshed');
  };

  const fetchAvailableYears = async () => {
    try {
      const baseUrl = import.meta.env.VITE_OPERATION_DASHBOARD_API_URL;
      const response = await axios.get(`${baseUrl}?filter`);
      console.log('Available Years API Response:', response.data);
      const years = response.data?.available_years || [];
      setAvailableYears(years);
    } catch (error) {
      console.error('Error fetching available years:', error);
      setAvailableYears([]);
    }
  };

  const fetchFunnelStageData = async (stageParam, stageName) => {
    try {
      setLoadingFunnelStage(true);
      setSelectedFunnelStage(stageName);
      setSelectedFunnelStageParam(stageParam);
      setSortOrder('desc');
      setSortField('count');
      const baseUrl = import.meta.env.VITE_OPERATION_DASHBOARD_API_URL;

      // Build URL with filter parameters if a filter is applied
      let url = `${baseUrl}?user=operation&${stageParam}=1`;
      if (currentFilterParams) {
        url += '&filter';
        if (currentFilterParams.month) {
          url += `&month=${currentFilterParams.month}`;
        }
        if (currentFilterParams.year) {
          url += `&year=${currentFilterParams.year}`;
        }
        if (currentFilterParams.financialYear) {
          url += `&financial_year=${currentFilterParams.financialYear}`;
        }
        if (currentFilterParams.startDate && currentFilterParams.endDate) {
          // Convert date format from YYYY-MM-DD to MM/DD/YYYY
          const formatDate = (dateStr) => {
            const [year, month, day] = dateStr.split('-');
            return `${month}/${day}/${year}`;
          };
          url += `&custom&from_date=${formatDate(currentFilterParams.startDate)}&to_date=${formatDate(currentFilterParams.endDate)}`;
        }
      }

      console.log('Funnel Stage Data API URL:', url);
      const response = await axios.get(url);
      console.log('Funnel Stage Data API Response:', response.data);

      const stageData = response.data?.data || [];
      // Sort by count in descending order
      const sortedData = [...stageData].sort((a, b) => {
        const aValue = a[stageParam] || 0;
        const bValue = b[stageParam] || 0;
        return bValue - aValue;
      });
      setFunnelStageData(sortedData);
      setLoadingFunnelStage(false);
    } catch (error) {
      console.error('Error fetching funnel stage data:', error);
      setLoadingFunnelStage(false);
      toast.error('Failed to load stage data');
    }
  };

  const handleClearFilter = async () => {
    setIsFilterApplied(false);
    setCurrentFilterParams(null);
    setSelectedFunnelStage(null);
    setSelectedFunnelStageParam(null);
    setFunnelStageData([]);
    await fetchDashboardData();
    toast.success('Filter cleared');
  };

  useEffect(() => {
    fetchDashboardData(currentFilterParams);
    fetchAvailableYears();
    if (currentFilterParams) {
      setIsFilterApplied(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update when filter params change from parent (e.g., navigation back from AllSalesData)
  useEffect(() => {
    if (initialFilterParams !== undefined) {
      setCurrentFilterParams(initialFilterParams);
      if (initialFilterParams) {
        setIsFilterApplied(true);
        fetchDashboardData(initialFilterParams);
      } else {
        setIsFilterApplied(false);
        fetchDashboardData();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFilterParams]);

  // ---- Field Report metric definitions -----------------------------------
  // Each metric is framed as a stage in a growing season, since Sat2Farm's
  // whole product is about tracking crops from sowing to harvest.
  const dashboardCards = [
    {
      key: 'leads',
      code: '01',
      stage: 'Sown',
      title: 'Leads',
      value: metrics.leads,
      icon: Sprout,
      accent: palette.growth,
      growth: metrics.leadsGrowth,
      onClick: null
    },
    {
      key: 'initialConnect',
      code: '02',
      stage: 'Sprouted',
      title: 'Initial Connect',
      value: metrics.initialConnect,
      icon: Target,
      accent: palette.amber,
      growth: 0,
      onClick: null
    },
    {
      key: 'scheduledDemo',
      code: '03',
      stage: 'Rooted',
      title: 'Scheduled Demo',
      value: metrics.scheduledDemo,
      icon: IndianRupee,
      accent: palette.slate,
      growth: metrics.dealsGrowth,
      onClick: null
    },
    {
      key: 'initialProposal',
      code: '04',
      stage: 'Harvested',
      title: 'Initial Proposal',
      value: metrics.initialProposal,
      icon: CheckCircle,
      accent: palette.growth,
      growth: 0,
      onClick: null
    },
    {
      key: 'negotiation',
      code: '05',
      stage: 'Invoiced',
      title: 'Negotiation',
      value: metrics.negotiation,
      icon: FileText,
      accent: palette.amberDeep,
      growth: 0,
      onClick: null
    },
    {
      key: 'closedWonDeals',
      code: '06',
      stage: 'Paid',
      title: 'Closed Won Deals',
      value: metrics.closedWonDeals,
      icon: IndianRupee,
      accent: palette.teal,
      growth: 0,
      onClick: null
    },
    {
      key: 'assignedToGreenTeam',
      code: '07',
      stage: 'Routed',
      title: 'Assigned to Green Team',
      value: metrics.assignedToGreenTeam,
      icon: Leaf,
      accent: palette.growth,
      growth: 0,
      onClick: null
    }
  ];

  const funnelSteps = [
    { label: 'Sown', sub: 'Leads', value: metrics.leads, accent: palette.pine },
    { label: 'Sprouted', sub: 'Initial Connect', value: metrics.initialConnect, accent: palette.amber },
    { label: 'Rooted', sub: 'Scheduled Demo', value: metrics.scheduledDemo, accent: palette.slate },
    { label: 'Harvested', sub: 'Initial Proposal', value: metrics.initialProposal, accent: palette.growth },
    { label: 'Invoiced', sub: 'Negotiation', value: metrics.negotiation, accent: palette.amberDeep },
    { label: 'Paid', sub: 'Closed Won Deals', value: metrics.closedWonDeals, accent: palette.teal },
  ];
  const funnelBase = Math.max(metrics.leads, 1);

  return (
    <div className="main-full" style={{ background: palette.canvas }}>
      <style>{`
        .fr-eyebrow { font-family: var(--font-mono), monospace; letter-spacing: 0.14em; text-transform: uppercase; }
        .fr-display { font-family: var(--font-display), Georgia, serif; }
        .fr-body { font-family: var(--font-display), Georgia, serif; }
        .fr-mono { font-family: var(--font-mono), monospace; }

        /* Base Animations */
        @keyframes frFadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes frFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes frSlideInRight {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes frSlideInDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes frScaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes frPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
        @keyframes frSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes frShimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        @keyframes frGlow {
          0%, 100% { box-shadow: 0 0 5px rgba(61, 131, 97, 0.3); }
          50% { box-shadow: 0 0 20px rgba(61, 131, 97, 0.6); }
        }
        @keyframes frFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        @keyframes frRipple {
          0% { transform: scale(0); opacity: 1; }
          100% { transform: scale(4); opacity: 0; }
        }

        .fr-spin { animation: frSpin 1s linear infinite; }
        .fr-card {
          animation: frFadeUp 0.5s ease both;
        }
        .fr-live-dot {
          animation: frPulse 2s ease-in-out infinite;
        }
        .fr-card:hover .fr-card-arrow {
          transform: translate(2px, -2px);
          opacity: 1;
        }

        /* Glassmorphism Card Style */
        .glass-card {
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.3);
          box-shadow: 0 4px 24px rgba(22, 36, 28, 0.06);
        }

        /* Gradient Backgrounds */
        .gradient-bg {
          background: linear-gradient(135deg, rgba(61, 131, 97, 0.1) 0%, rgba(201, 138, 44, 0.05) 100%);
        }

        /* Button Animations */
        .btn-animated {
          position: relative;
          overflow: hidden;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .btn-animated::before {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          width: 0;
          height: 0;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 50%;
          transform: translate(-50%, -50%);
          transition: width 0.6s, height 0.6s;
        }
        .btn-animated:hover::before {
          width: 300px;
          height: 300px;
        }
        .btn-animated:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
        }

        /* Filter Panel Animation */
        .filter-panel {
          animation: frSlideInRight 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        /* Funnel Stage Animation */
        .funnel-stage {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .funnel-stage:hover {
          transform: scale(1.03);
          filter: brightness(1.1);
        }

        /* Metric Counter Animation */
        .counter-animate {
          animation: countUp 0.5s ease-out forwards;
        }

        /* Table Row Animation */
        .table-row-animate {
          animation: frFadeIn 0.3s ease forwards;
        }

        /* Shimmer Effect for Loading */
        .shimmer {
          background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
          background-size: 200% 100%;
          animation: frShimmer 1.5s infinite;
        }

        /* Glow Effect for Active Elements */
        .glow-effect {
          animation: frGlow 2s ease-in-out infinite;
        }

        /* Floating Animation */
        .float-animation {
          animation: frFloat 3s ease-in-out infinite;
        }

        /* Staggered Animation Delays */
        .stagger-1 { animation-delay: 0.05s; }
        .stagger-2 { animation-delay: 0.1s; }
        .stagger-3 { animation-delay: 0.15s; }
        .stagger-4 { animation-delay: 0.2s; }
        .stagger-5 { animation-delay: 0.25s; }
        .stagger-6 { animation-delay: 0.3s; }
        .stagger-7 { animation-delay: 0.35s; }

        /* Smooth Scroll */
        .smooth-scroll {
          scroll-behavior: smooth;
        }

        /* Custom Scrollbar */
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #c1c1c1;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #a1a1a1;
        }

        /* Hover Lift Effect */
        .hover-lift {
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .hover-lift:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 28px rgba(22, 36, 28, 0.12);
        }

        /* Icon Bounce */
        .icon-bounce:hover {
          animation: frFloat 0.5s ease-in-out;
        }

        /* Show arrow on hover */
        .btn-animated:hover .arrow-icon {
          opacity: 1;
          transform: translateX(0);
        }

        /* Number count animation */
        @keyframes countUp {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .count-up {
          animation: countUp 0.4s ease-out forwards;
        }

        /* Selected funnel stage pulse animation */
        @keyframes selectedPulse {
          0%, 100% { box-shadow: 0 20px 48px rgba(61, 131, 97, 0.6), 0 0 0 4px rgba(61, 131, 97, 0.5), 0 0 60px rgba(61, 131, 97, 0.3); }
          50% { box-shadow: 0 20px 48px rgba(61, 131, 97, 0.6), 0 0 0 6px rgba(61, 131, 97, 0.7), 0 0 80px rgba(61, 131, 97, 0.4); }
        }
        .funnel-stage-selected {
          animation: selectedPulse 2.5s ease-in-out infinite;
        }

        /* Deal amount grid layout */
        .op-deal-amount-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 16px;
        }

        /* Funnel overview container */
        .op-funnel-overview-container {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-bottom: 28px;
        }

        @media (max-width: 1024px) {
          .op-funnel-overview-container {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* Header */}
      <div className="topbar" style={{
        borderBottom: `1px solid ${palette.border}`,
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(10px)'
      }}>
        <div className="tb-left">
          <div className="tb-page fr-body" style={{
            fontWeight: 600,
            color: palette.ink,
            fontSize: '18px',
            letterSpacing: '-0.3px'
          }}>Dashboard</div>
        </div>
        <div className="tb-right" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            className="fr-mono hover-lift"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '12px',
              color: palette.inkSoft,
              padding: '8px 14px',
              borderRadius: '999px',
              border: `1px solid ${palette.border}`,
              background: palette.surface,
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              cursor: 'default'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = palette.growth;
              e.currentTarget.style.background = 'rgba(240, 253, 244, 0.5)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = palette.border;
              e.currentTarget.style.background = palette.surface;
            }}
          >
            <span
              className="fr-live-dot"
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '999px',
                background: palette.growth,
                display: 'inline-block',
                boxShadow: '0 0 8px rgba(61, 131, 97, 0.5)'
              }}
            />
            {formatTimeAgo(lastUpdated)}
          </div>
          <button
            onClick={() => setShowFilter(!showFilter)}
            className="btn-animated fr-body"
            style={{
              padding: '10px 18px',
              backgroundColor: isFilterApplied ? palette.pine : 'transparent',
              color: isFilterApplied ? '#ffffff' : palette.inkSoft,
              border: `1px solid ${isFilterApplied ? palette.pine : palette.border}`,
              borderRadius: '10px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: isFilterApplied ? '0 4px 12px rgba(47, 82, 51, 0.25)' : 'none'
            }}
          >
            <Filter size={15} className="icon-bounce" />
            Filter
          </button>
          {isFilterApplied && (
            <button
              onClick={handleClearFilter}
              className="btn-animated fr-body"
              style={{
                padding: '10px 18px',
                backgroundColor: 'transparent',
                color: palette.rust,
                border: `1px solid ${palette.rust}`,
                borderRadius: '10px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
            >
              Clear Filter
            </button>
          )}
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-animated fr-body"
            style={{
              padding: '10px 18px',
              backgroundColor: palette.ink,
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              cursor: refreshing ? 'not-allowed' : 'pointer',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              opacity: refreshing ? 0.7 : 1,
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: '0 4px 12px rgba(22, 36, 28, 0.2)'
            }}
          >
            <RefreshCw size={15} className={refreshing ? 'fr-spin' : 'icon-bounce'} />
            {refreshing ? 'Refreshing' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="content-area smooth-scroll">
        <div className="sa-container" style={{ animation: 'frFadeIn 0.4s ease' }}>

          {/* Field Report header band */}
          <div
            className="glass-card hover-lift"
            style={{
              position: 'relative',
              overflow: 'hidden',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(240, 253, 244, 0.85) 100%)',
              padding: '20px 24px',
              marginBottom: '16px',
              border: '1px solid rgba(61, 131, 97, 0.15)'
            }}
          >
            {/* Decorative gradient blobs */}
            <div
              style={{
                position: 'absolute',
                top: '-50%',
                right: '-20%',
                width: '300px',
                height: '300px',
                background: 'radial-gradient(circle, rgba(61, 131, 97, 0.15) 0%, transparent 70%)',
                borderRadius: '50%',
                filter: 'blur(40px)',
                pointerEvents: 'none'
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: '-60%',
                left: '-10%',
                width: '250px',
                height: '250px',
                background: 'radial-gradient(circle, rgba(201, 138, 44, 0.1) 0%, transparent 70%)',
                borderRadius: '50%',
                filter: 'blur(35px)',
                pointerEvents: 'none'
              }}
            />

            {/* Contour-line motif */}
            <svg
              width="480" height="240" viewBox="0 0 480 240"
              style={{ position: 'absolute', top: '-40px', right: '-40px', opacity: 0.12, pointerEvents: 'none' }}
            >
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <path
                  key={i}
                  d={`M ${-20 + i * 8} 240 C ${100 - i * 6} ${140 - i * 14}, ${260 + i * 10} ${180 - i * 10}, ${500 - i * 4} ${20 + i * 18}`}
                  fill="none"
                  stroke={palette.amber}
                  strokeWidth="1.4"
                />
              ))}
            </svg>

            <div style={{ position: 'relative', zIndex: 1 }}>
              <div
                className="fr-display"
                style={{
                  color: palette.ink,
                  fontSize: '32px',
                  fontWeight: 600,
                  margin: 0,
                  lineHeight: 1.2,
                  letterSpacing: '-0.5px'
                }}
              >
                Welcome, {displayName}
              </div>
              <p
                className="fr-body"
                style={{
                  color: palette.inkSoft,
                  fontSize: '15px',
                  marginTop: '10px',
                  maxWidth: '500px',
                  lineHeight: 1.5
                }}
              >
                Your pipeline, tracked the way a season grows — from the first lead
                sown to the invoice that closes the cycle.
              </p>
            </div>
          </div>

          {/* Metric tiles */}
{loading ? (
  <div style={{
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '80px',
    color: palette.inkSoft
  }}>
    <div style={{ textAlign: 'center' }}>
      <div style={{
        position: 'relative',
        width: '60px',
        height: '60px',
        margin: '0 auto 20px'
      }}>
        <div style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          border: '3px solid',
          borderColor: `${palette.growth}30`,
          borderTopColor: palette.growth,
          animation: 'frSpin 1s linear infinite'
        }} />
        <div style={{
          position: 'absolute',
          inset: '8px',
          borderRadius: '50%',
          border: '2px solid',
          borderColor: `${palette.amber}30`,
          borderBottomColor: palette.amber,
          animation: 'frSpin 1.5s linear infinite reverse'
        }} />
      </div>
      <p className="fr-body" style={{ fontSize: '15px', color: palette.inkSoft, fontWeight: 500 }}>
        Reading the field…
      </p>
      <p className="fr-mono" style={{ fontSize: '12px', color: palette.inkFaint, marginTop: '4px' }}>
        Gathering your pipeline data
      </p>
    </div>
  </div>
) : (
  <>
    {showFilter && (
      <React.Fragment>
        <div
          onClick={() => setShowFilter(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(22, 36, 28, 0.15)',
            backdropFilter: 'blur(2px)',
            zIndex: 99,
            animation: 'frFadeIn 0.2s ease'
          }}
        />
        <div
          className="glass-card filter-panel"
          style={{
            position: 'fixed',
            top: '70px',
            right: '30px',
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(16px)',
            border: `1px solid ${palette.border}`,
            borderRadius: '16px',
            padding: '24px',
            width: '340px',
            boxShadow: '0 8px 32px rgba(22, 36, 28, 0.12)',
            zIndex: 100
          }}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{
                fontSize: '13px',
                fontWeight: 500,
                color: palette.inkSoft,
                marginBottom: '8px',
                display: 'block'
              }}>
                Filter Type
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setFilterType('month')}
                  className="btn-animated"
                  style={{
                    padding: '10px 14px',
                    border: `1px solid ${filterType === 'month' ? palette.pine : palette.border}`,
                    backgroundColor: filterType === 'month' ? `${palette.pine}18` : palette.surface,
                    color: filterType === 'month' ? palette.pine : palette.ink,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 600,
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    flex: 1,
                    boxShadow: filterType === 'month' ? `0 0 0 3px ${palette.pine}20` : 'none'
                  }}
                >
                  Month
                </button>
                <button
                  onClick={() => setFilterType('financial_year')}
                  className="btn-animated"
                  style={{
                    padding: '10px 14px',
                    border: `1px solid ${filterType === 'financial_year' ? palette.pine : palette.border}`,
                    backgroundColor: filterType === 'financial_year' ? `${palette.pine}18` : palette.surface,
                    color: filterType === 'financial_year' ? palette.pine : palette.ink,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 600,
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    flex: 1,
                    boxShadow: filterType === 'financial_year' ? `0 0 0 3px ${palette.pine}20` : 'none'
                  }}
                >
                  Financial Year
                </button>
                <button
                  onClick={() => setFilterType('custom')}
                  className="btn-animated"
                  style={{
                    padding: '10px 14px',
                    border: `1px solid ${filterType === 'custom' ? palette.pine : palette.border}`,
                    backgroundColor: filterType === 'custom' ? `${palette.pine}18` : palette.surface,
                    color: filterType === 'custom' ? palette.pine : palette.ink,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 600,
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    flex: 1,
                    boxShadow: filterType === 'custom' ? `0 0 0 3px ${palette.pine}20` : 'none'
                  }}
                >
                  Custom
                </button>
              </div>
            </div>

            {filterType === 'month' && (
              <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{
                    fontSize: '13px',
                    fontWeight: 500,
                    color: palette.inkSoft,
                    marginBottom: '8px',
                    display: 'block'
                  }}>
                    Month
                  </label>
                  <select
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(parseInt(e.target.value))}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      border: `1px solid ${palette.border}`,
                      borderRadius: '6px',
                      fontSize: '13px',
                      backgroundColor: palette.surface,
                      color: palette.ink,
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value={1}>January</option>
                    <option value={2}>February</option>
                    <option value={3}>March</option>
                    <option value={4}>April</option>
                    <option value={5}>May</option>
                    <option value={6}>June</option>
                    <option value={7}>July</option>
                    <option value={8}>August</option>
                    <option value={9}>September</option>
                    <option value={10}>October</option>
                    <option value={11}>November</option>
                    <option value={12}>December</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{
                    fontSize: '13px',
                    fontWeight: 500,
                    color: palette.inkSoft,
                    marginBottom: '8px',
                    display: 'block'
                  }}>
                    Year
                  </label>
                  <select
                    value={filterYear}
                    onChange={(e) => setFilterYear(parseInt(e.target.value))}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      border: `1px solid ${palette.border}`,
                      borderRadius: '6px',
                      fontSize: '13px',
                      backgroundColor: palette.surface,
                      color: palette.ink,
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    {availableYears.length > 0 ? (
                      availableYears.map((year) => (
                        <option key={year} value={year}>{year}</option>
                      ))
                    ) : (
                      <option value={filterYear}>{filterYear}</option>
                    )}
                  </select>
                </div>
              </div>
            )}

            {filterType === 'financial_year' && (
              <div>
                <label style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: palette.inkSoft,
                  marginBottom: '8px',
                  display: 'block'
                }}>
                  Financial Year
                </label>
                <select
                  value={filterFinancialYear}
                  onChange={(e) => setFilterFinancialYear(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: `1px solid ${palette.border}`,
                    borderRadius: '6px',
                    fontSize: '13px',
                    backgroundColor: palette.surface,
                    color: palette.ink,
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Select Financial Year</option>
                  {availableYears.length > 0 ? (
                    availableYears.map((year) => (
                      <option key={year} value={`${year}-${year + 1}`}>{year}-{year + 1}</option>
                    ))
                  ) : (
                    <option value={`${new Date().getFullYear()}-${new Date().getFullYear() + 1}`}>
                      {new Date().getFullYear()}-{new Date().getFullYear() + 1}
                    </option>
                  )}
                </select>
              </div>
            )}

            {filterType === 'custom' && (
              <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{
                    fontSize: '13px',
                    fontWeight: 500,
                    color: palette.inkSoft,
                    marginBottom: '8px',
                    display: 'block'
                  }}>
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      border: `1px solid ${palette.border}`,
                      borderRadius: '6px',
                      fontSize: '13px',
                      backgroundColor: palette.surface,
                      color: palette.ink,
                      outline: 'none'
                    }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{
                    fontSize: '13px',
                    fontWeight: 500,
                    color: palette.inkSoft,
                    marginBottom: '8px',
                    display: 'block'
                  }}>
                    End Date
                  </label>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      border: `1px solid ${palette.border}`,
                      borderRadius: '6px',
                      fontSize: '13px',
                      backgroundColor: palette.surface,
                      color: palette.ink,
                      outline: 'none'
                    }}
                  />
                </div>
              </div>
            )}

            <div style={{ marginTop: '20px', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowFilter(false)}
                className="btn-animated"
                style={{
                  padding: '10px 18px',
                  border: `1px solid ${palette.border}`,
                  backgroundColor: palette.surface,
                  color: palette.ink,
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: 600,
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                }}
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  let filterParams = null;
                  const monthNames = ['', 'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

                  if (filterType === 'month') {
                    filterParams = {
                      month: monthNames[filterMonth],
                      year: filterYear
                    };
                  } else if (filterType === 'financial_year') {
                    // Convert financial year to date range (April 1 to March 31)
                    const [startYear, endYear] = filterFinancialYear.split('-').map(Number);
                    const startDate = `${startYear}-04-01`;
                    const endDate = `${endYear}-03-31`;
                    filterParams = {
                      startDate,
                      endDate
                    };
                  } else if (filterType === 'custom') {
                    filterParams = {
                      startDate: customStartDate,
                      endDate: customEndDate
                    };
                  }

                  console.log('Apply filter:', { filterType, filterParams });
                  await fetchDashboardData(filterParams);
                  setIsFilterApplied(true);
                  setShowFilter(false);
                  toast.success('Filter applied');
                }}
                className="btn-animated"
                style={{
                  padding: '10px 18px',
                  border: `1px solid ${palette.pine}`,
                  backgroundColor: palette.pine,
                  color: '#ffffff',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: 600,
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: '0 4px 12px rgba(47, 82, 51, 0.25)'
                }}
              >
                Apply
              </button>
            </div>
          </div>
      </React.Fragment>
      )}

    {/* Funnel Overview Section */}
    <div>
    <h2
      className="fr-display"
      style={{
        fontSize: '24px',
        fontWeight: 600,
        color: palette.ink,
        marginBottom: '24px',
        marginTop: '0',
        letterSpacing: '-0.5px',
        animation: 'frFadeUp 0.5s ease'
      }}
    >
      Funnel Overview
    </h2>
    <div className="op-funnel-overview-container">
      {/* Left: Funnel Visualization */}
      <div
        className="glass-card hover-lift"
        style={{
          background: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(12px)',
          borderRadius: '16px',
          padding: '24px',
          border: `1px solid ${palette.border}`,
          boxShadow: '0 4px 20px rgba(22, 36, 28, 0.06)'
        }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3
            className="fr-display"
            style={{
              fontSize: '16px',
              fontWeight: 500,
              color: palette.ink,
              margin: 0
            }}
          >
            Funnel Overview
          </h3>
          <button
            onClick={() => onPageChange('all-sales-data', null, currentFilterParams)}
            className="btn-animated fr-body"
            style={{
              padding: '8px 16px',
              backgroundColor: palette.growth,
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: '0 4px 12px rgba(61, 131, 97, 0.25)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 16px rgba(61, 131, 97, 0.35)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(61, 131, 97, 0.25)';
            }}
          >
            Detailed Data
            <ArrowUpRight size={14} />
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0', padding: '10px 0' }}>
          {(() => {
            // Get all stage values with their API parameters
            const allStages = [
              { label: 'Lead Generation', value: metrics.leads, accent: palette.pine, param: 'total_leads' },
              { label: 'Initial Connect', value: metrics.initialConnect, accent: palette.amber, param: 'initial_connect' },
              { label: 'Scheduled Demo', value: metrics.scheduledDemo, accent: palette.slate, param: 'scheduled_demo' },
              { label: 'Initial Proposal', value: metrics.initialProposal, accent: palette.growth, param: 'initial_proposal' },
              { label: 'Negotiation', value: metrics.negotiation, accent: palette.amberDeep, param: 'negotiation' },
              { label: 'Closed Won Deals', value: metrics.closedWonDeals, accent: palette.teal, param: 'closed_won_deals' },
              { label: 'Assign to Green Team', value: metrics.assignedToGreenTeam, accent: palette.growth, param: 'green_team_assigned' }
            ];

            // Sort values in descending order to determine rank
            const sortedValues = [...allStages].sort((a, b) => b.value - a.value);

            // Create a map of value to its rank-based percentage
            // Stages with the same value get the same width
            const valueToWidth = {};

            // Group unique values and assign ranks
            const uniqueValues = [...new Set(sortedValues.map(s => s.value))].sort((a, b) => b - a);
            uniqueValues.forEach((value, rank) => {
              valueToWidth[value] = 100 - (rank * 10); // 100%, 90%, 80%, etc.
            });

            return allStages.map((stage, index) => {
              const prevValue = index === 0 ? stage.value : allStages[index - 1].value;
              // Calculate percentage: current stage / previous stage * 100
              const conversionRate = prevValue > 0 ? ((stage.value / prevValue) * 100).toFixed(1) : 0;
              // For first stage, don't show percentage as it's the baseline
              const showPercentage = index > 0;
              // Get width based on value rank (largest = 100%, second = 90%, etc.)
              const scaledWidth = valueToWidth[stage.value] || 40;
              const isSelected = selectedFunnelStage === stage.label;
              const hasSelection = selectedFunnelStage !== null;

              return (
                <div key={stage.label} style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '4px' }}>
                  <div
                    onClick={() => fetchFunnelStageData(stage.param, stage.label)}
                    className={`funnel-stage ${isSelected ? 'funnel-stage-selected' : ''}`}
                    style={{
                      width: `${scaledWidth}%`,
                      background: isSelected ? `linear-gradient(135deg, ${stage.accent} 0%, ${stage.accent}DD 100%)` : stage.accent,
                      padding: '12px 18px',
                      textAlign: 'center',
                      position: 'relative',
                      transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                      clipPath: 'polygon(0 0, 100% 0, 95% 100%, 5% 100%)',
                      minHeight: '50px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      alignItems: 'center',
                      cursor: 'pointer',
                      boxShadow: isSelected ? `0 20px 48px ${stage.accent}60, 0 0 0 4px ${stage.accent}50, 0 0 60px ${stage.accent}30` : '0 2px 8px rgba(0,0,0,0.1)',
                      transform: isSelected ? 'scale(1.12)' : (hasSelection && !isSelected ? 'scale(0.95)' : 'scale(1)'),
                      border: isSelected ? `3px solid ${stage.accent}` : 'none',
                      opacity: hasSelection && !isSelected ? 0.4 : 1,
                      filter: hasSelection && !isSelected ? 'grayscale(40%)' : 'none',
                      zIndex: isSelected ? 10 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected && !hasSelection) {
                        e.currentTarget.style.background = `${stage.accent}E8`;
                        e.currentTarget.style.transform = 'scale(1.03)';
                        e.currentTarget.style.boxShadow = `0 6px 20px ${stage.accent}35`;
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected && !hasSelection) {
                        e.currentTarget.style.background = stage.accent;
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                      }
                    }}
                  >
                    <div className="fr-mono" style={{ fontSize: '16px', fontWeight: 600, color: '#fff', marginBottom: '2px' }}>
                      {formatNumber(stage.value)}
                    </div>
                    <div className="fr-body" style={{ fontSize: '10px', color: 'rgba(255,255,255,0.9)', fontWeight: 500 }}>
                      {stage.label}
                    </div>
                    {showPercentage && (
                      <div className="fr-mono" style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.85)', marginTop: '2px', whiteSpace: 'nowrap' }}>
                        {conversionRate}% of previous
                      </div>
                    )}
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </div>

      {/* Right: Summary and Stage Values */}
      {!selectedFunnelStage && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Summary Card */}
          <div
            className="glass-card hover-lift"
            style={{
              background: 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(12px)',
              borderRadius: '16px',
              padding: '20px',
              border: `1px solid ${palette.border}`,
              boxShadow: '0 4px 20px rgba(22, 36, 28, 0.06)'
            }}>
            <h3
              className="fr-display"
              style={{
                fontSize: '16px',
                fontWeight: 500,
                color: palette.ink,
                marginBottom: '16px'
              }}
            >
              Summary
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="fr-body" style={{ fontSize: '13px', color: palette.inkSoft }}>Total Accounts</span>
                <span className="fr-mono" style={{ fontSize: '15px', fontWeight: 600, color: palette.ink }}>
                  {formatNumber(summaryData.total_accounts)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="fr-body" style={{ fontSize: '13px', color: palette.inkSoft }}>Overall conversion</span>
                <span className="fr-mono" style={{ fontSize: '15px', fontWeight: 600, color: palette.growth }}>
                  {summaryData.overall_conversion > 0 ? `${summaryData.overall_conversion.toFixed(1)}%` : `${(metrics.leads > 0 ? ((metrics.assignedToGreenTeam / metrics.leads) * 100).toFixed(1) : 0)}%`}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="fr-body" style={{ fontSize: '13px', color: palette.inkSoft }}>Total not converted</span>
                <span className="fr-mono" style={{ fontSize: '15px', fontWeight: 600, color: palette.rust }}>
                  {formatNumber(summaryData.total_not_converted > 0 ? summaryData.total_not_converted : Math.max(0, metrics.leads - metrics.assignedToGreenTeam))}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="fr-body" style={{ fontSize: '13px', color: palette.inkSoft }}>Largest drop-off</span>
                <span className="fr-mono" style={{ fontSize: '15px', fontWeight: 600, color: palette.amber }}>
                  {summaryData.largest_drop_off > 0 ? `${summaryData.largest_drop_off.toFixed(0)}%` : (() => {
                    const stages = [
                      { name: 'Lead Generation → Initial Connect', prev: metrics.leads, curr: metrics.initialConnect },
                      { name: 'Initial Connect → Scheduled Demo', prev: metrics.initialConnect, curr: metrics.scheduledDemo },
                      { name: 'Scheduled Demo → Initial Proposal', prev: metrics.scheduledDemo, curr: metrics.initialProposal },
                      { name: 'Initial Proposal → Negotiation', prev: metrics.initialProposal, curr: metrics.negotiation },
                      { name: 'Negotiation → Closed Won', prev: metrics.negotiation, curr: metrics.closedWonDeals },
                      { name: 'Closed Won → Green Team', prev: metrics.closedWonDeals, curr: metrics.assignedToGreenTeam }
                    ];
                    let maxDrop = { rate: 0, name: 'N/A' };
                    stages.forEach(stage => {
                      if (stage.prev > 0) {
                        const dropRate = 100 - ((stage.curr / stage.prev) * 100);
                        if (dropRate > maxDrop.rate) {
                          maxDrop = { rate: dropRate, name: stage.name };
                        }
                      }
                    });
                    return `${maxDrop.rate.toFixed(0)}%`;
                  })()}
                </span>
              </div>
              {summaryData.largest_drop_off_stage && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="fr-body" style={{ fontSize: '13px', color: palette.inkSoft }}>Drop-off stage</span>
                  <span className="fr-body" style={{ fontSize: '14px', fontWeight: 600, color: palette.ink, textAlign: 'right', maxWidth: '60%' }}>
                    {summaryData.largest_drop_off_stage}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Stage Values Card */}
          <div
            className="glass-card hover-lift"
            style={{
              background: 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(12px)',
              borderRadius: '16px',
              padding: '20px',
              border: `1px solid ${palette.border}`,
              flex: 1,
              boxShadow: '0 4px 20px rgba(22, 36, 28, 0.06)'
            }}>
            <h3
              className="fr-display"
              style={{
                fontSize: '16px',
                fontWeight: 500,
                color: palette.ink,
                marginBottom: '16px'
              }}
            >
              Stage values
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {[
                { label: 'Lead Generation', value: metrics.leads },
                { label: 'Initial Connect', value: metrics.initialConnect },
                { label: 'Scheduled Demo', value: metrics.scheduledDemo },
                { label: 'Initial Proposal', value: metrics.initialProposal },
                { label: 'Negotiation', value: metrics.negotiation },
                { label: 'Closed Won', value: metrics.closedWonDeals },
                { label: 'Green Team', value: metrics.assignedToGreenTeam }
              ].map((stage, idx) => (
                <div
                  key={stage.label}
                  className="hover-lift stagger-1"
                  style={{
                    padding: '12px 14px',
                    background: 'linear-gradient(135deg, rgba(245, 247, 241, 0.8) 0%, rgba(255, 255, 255, 0.9) 100%)',
                    borderRadius: '10px',
                    border: `1px solid ${palette.border}`,
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    animationDelay: `${idx * 0.05}s`
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = palette.pine;
                    e.currentTarget.style.background = 'rgba(240, 253, 244, 0.8)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = palette.border;
                    e.currentTarget.style.background = 'linear-gradient(135deg, rgba(245, 247, 241, 0.8) 0%, rgba(255, 255, 255, 0.9) 100%)';
                  }}
                >
                  <div className="fr-body" style={{ fontSize: '12px', color: palette.inkSoft, marginBottom: '4px', fontWeight: 500 }}>
                    {stage.label}
                  </div>
                  <div className="fr-mono counter-animate" style={{ fontSize: '16px', fontWeight: 700, color: palette.ink }}>
                    {formatNumber(stage.value)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Third Column: Funnel Stage Data (shown when a stage is selected) */}
      {selectedFunnelStage && (
        <div
          className="glass-card"
          style={{
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(12px)',
            borderRadius: '16px',
            padding: '24px',
            border: `1px solid ${palette.border}`,
            maxHeight: '520px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 4px 20px rgba(22, 36, 28, 0.08)',
            animation: 'frScaleIn 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
          }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h3
                className="fr-display"
                style={{
                  fontSize: '18px',
                  fontWeight: 600,
                  color: palette.ink,
                  margin: 0,
                  letterSpacing: '-0.3px'
                }}
              >
                {selectedFunnelStage}
              </h3>
              <p className="fr-body" style={{ fontSize: '12px', color: palette.inkSoft, marginTop: '4px' }}>
                Sales performance breakdown
              </p>
            </div>
            <button
              onClick={() => {
                setSelectedFunnelStage(null);
                setSelectedFunnelStageParam(null);
                setFunnelStageData([]);
              }}
              className="btn-animated"
              style={{
                padding: '8px 14px',
                background: 'transparent',
                border: `1px solid ${palette.rust}`,
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 600,
                color: palette.rust,
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = palette.rust;
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = palette.rust;
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              Clear
            </button>
          </div>
          {loadingFunnelStage ? (
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              padding: '60px',
              color: palette.inkSoft
            }}>
              <div style={{ textAlign: 'center' }}>
                <RefreshCw size={24} className="fr-spin" style={{ marginBottom: '12px' }} />
                <p className="fr-body" style={{ fontSize: '13px' }}>Loading stage data…</p>
              </div>
            </div>
          ) : (
            <div style={{
              overflowY: 'auto',
              flex: 1,
              borderRadius: '12px',
              border: `1px solid ${palette.border}`,
              background: palette.surface
            }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '13px'
              }}>
                <thead>
                  <tr style={{
                    background: 'linear-gradient(135deg, rgba(61, 131, 97, 0.05) 0%, rgba(201, 138, 44, 0.03) 100%)',
                    borderBottom: `1px solid ${palette.border}`,
                    position: 'sticky',
                    top: 0,
                    zIndex: 1
                  }}>
                    <th
                      onClick={() => {
                        const newOrder = sortField === 'sales_name' && sortOrder === 'asc' ? 'desc' : 'asc';
                        setSortOrder(newOrder);
                        setSortField('sales_name');
                        const sortedData = [...funnelStageData].sort((a, b) => {
                          const aValue = a.sales_name || '';
                          const bValue = b.sales_name || '';
                          return newOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
                        });
                        setFunnelStageData(sortedData);
                      }}
                      style={{
                        padding: '14px 16px',
                        textAlign: 'left',
                        fontWeight: 600,
                        color: palette.ink,
                        fontSize: '11px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.07em',
                        cursor: 'pointer',
                        userSelect: 'none'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = palette.growth;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = palette.ink;
                      }}
                    >
                      Sales Name {sortField === 'sales_name' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                    </th>
                    <th
                      onClick={() => {
                        const newOrder = sortField === 'count' && sortOrder === 'asc' ? 'desc' : 'asc';
                        setSortOrder(newOrder);
                        setSortField('count');
                        const sortedData = [...funnelStageData].sort((a, b) => {
                          const aValue = a[selectedFunnelStageParam] || 0;
                          const bValue = b[selectedFunnelStageParam] || 0;
                          return newOrder === 'asc' ? aValue - bValue : bValue - aValue;
                        });
                        setFunnelStageData(sortedData);
                      }}
                      style={{
                        padding: '14px 16px',
                        textAlign: 'right',
                        fontWeight: 600,
                        color: palette.ink,
                        fontSize: '11px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.07em',
                        cursor: 'pointer',
                        userSelect: 'none'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = palette.growth;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = palette.ink;
                      }}
                    >
                      Count {sortField === 'count' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {funnelStageData.map((item, index) => (
                    <tr
                      key={item.sales_name}
                      className="table-row-animate"
                      style={{
                        borderBottom: index < funnelStageData.length - 1 ? `1px solid ${palette.border}` : 'none',
                        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                        animationDelay: `${index * 0.05}s`
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'rgba(240, 253, 244, 0.6)';
                        e.currentTarget.style.transform = 'translateX(4px)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = palette.surface;
                        e.currentTarget.style.transform = 'translateX(0)';
                      }}
                    >
                      <td style={{
                        padding: '14px 16px',
                        color: palette.ink,
                        fontWeight: 500,
                        fontSize: '13px'
                      }}>
                        {item.sales_name}
                      </td>
                      <td style={{
                        padding: '14px 16px',
                        textAlign: 'right',
                        color: palette.pine,
                        fontWeight: 700,
                        fontSize: '15px'
                      }}>
                        {formatNumber(item[selectedFunnelStageParam] || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {funnelStageData.length === 0 && (
                <div style={{
                  textAlign: 'center',
                  padding: '50px',
                  color: palette.inkFaint,
                  fontSize: '14px'
                }}>
                  <div style={{ marginBottom: '8px' }}>📊</div>
                  No data available
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>

    </div>
    <div>
    {/* Deal Amount Data Summary */}
    <h2
      className="fr-display"
      style={{
        fontSize: '24px',
        fontWeight: 600,
        color: palette.ink,
        marginBottom: '24px',
        marginTop: '0',
        letterSpacing: '-0.5px',
        animation: 'frFadeUp 0.5s ease'
      }}
    >
      Deal Amount Data Summary
    </h2>
    <div className="op-deal-amount-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
      {[
        {
          key: 'totalDealValue',
          title: 'Total Deal Value',
          value: metrics.totalDealValue,
          icon: IndianRupee,
          accent: palette.slate
        },
        {
          key: 'closedWonAmount',
          title: 'Closed Won Amount',
          value: metrics.closedWonAmount,
          icon: CheckCircle,
          accent: palette.growth
        },
        {
          key: 'invoicedAmount',
          title: 'Invoiced',
          value: metrics.invoicedAmount,
          icon: FileText,
          accent: palette.amberDeep
        },
        {
          key: 'paidAmount',
          title: 'Paid Amount',
          value: metrics.paidAmount,
          icon: IndianRupee,
          accent: palette.teal
        }
      ].map((card, index) => {
        const Icon = card.icon;
        return (
          <div
            key={card.key}
            className={`fr-card glass-card hover-lift stagger-${index + 1}`}
            style={{
              animationDelay: `${index * 0.08}s`,
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.85) 100%)',
              backdropFilter: 'blur(12px)',
              borderRadius: '16px',
              padding: '20px 24px',
              border: `1px solid ${palette.border}`,
              transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.3s ease',
              position: 'relative',
              overflow: 'hidden'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = card.accent;
              e.currentTarget.style.boxShadow = `0 12px 32px ${card.accent}25`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = palette.border;
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(22, 36, 28, 0.06)';
            }}
          >
            {/* Decorative gradient background */}
            <div
              style={{
                position: 'absolute',
                top: '-50%',
                right: '-30%',
                width: '120px',
                height: '120px',
                background: `radial-gradient(circle, ${card.accent}15 0%, transparent 70%)`,
                borderRadius: '50%',
                filter: 'blur(20px)',
                pointerEvents: 'none'
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: `linear-gradient(135deg, ${card.accent}20 0%, ${card.accent}10 100%)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: `0 4px 12px ${card.accent}20`
                }}
              >
                <Icon size={18} color={card.accent} />
              </div>
            </div>

            <div
              className="fr-mono counter-animate"
              style={{ fontSize: '32px', fontWeight: 700, color: palette.ink, marginTop: '16px', lineHeight: 1, letterSpacing: '-0.5px' }}
            >
              {formatCurrency(card.value)}
            </div>

            <div className="fr-body" style={{ fontSize: '14px', color: palette.inkSoft, marginTop: '8px', fontWeight: 500 }}>
              {card.title}
            </div>
          </div>
        );
      })}
    </div>

    </div>
  </>
)}
        </div>
      </div>
    </div>
  );
}
