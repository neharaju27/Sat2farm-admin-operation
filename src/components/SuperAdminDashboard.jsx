import { useState, useEffect, useMemo } from "react";
import {
  Search,
  Filter,
  Building2,
  Eye,
  X,
  RotateCcw,
  ArrowRightLeft,
} from "lucide-react";
import toast from 'react-hot-toast';
import "../styles/Sat2FarmAdminPortal.css";
import { useLanguage } from '../context/LanguageContext';

const GET_ADMIN_KEY_API_URL =
  import.meta.env.VITE_GET_ADMIN_KEY_API_URL;

const GET_ADMIN_INFO_API_URL =
  import.meta.env.VITE_GET_ADMIN_INFO_API_URL;

const FETCH_SUPERADMIN_AREA_API_URL =
  import.meta.env.VITE_FETCH_SUPERADMIN_AREA_API_URL;

const UPDATE_ADMIN_AREA_API_URL =
  import.meta.env.VITE_UPDATE_ADMIN_AREA_API_URL;

const ROLLBACK_AREA_API_URL =
  import.meta.env.VITE_ROLLBACK_AREA_API_URL;

const TRANSFER_AREA_API_URL =
  import.meta.env.VITE_TRANSFER_AREA_API_URL;

const GET_USER_ID_API_URL =
  import.meta.env.VITE_GET_USER_ID_API_URL;

export default function SuperAdminDashboard({
  user,
  onPageChange,
}) {
  const { t } = useLanguage();
  const [adminInfo, setAdminInfo] = useState([]);
  const [areaData, setAreaData] = useState(null);
  const [superAdminKey, setSuperAdminKey] = useState(null);
  const [superAdminClientId, setSuperAdminClientId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedManager, setSelectedManager] = useState(null);
  const [assignFormData, setAssignFormData] = useState({
    area: "",
    plan: "1 month"
  });
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignError, setAssignError] = useState("");

  const [revokeModalOpen, setRevokeModalOpen] = useState(false);
  const [revokeManager, setRevokeManager] = useState(null);
  const [revokeFormData, setRevokeFormData] = useState({
    area: "",
    plan: "1 month"
  });
  const [revokeLoading, setRevokeLoading] = useState(false);
  const [revokeError, setRevokeError] = useState("");

  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferManager, setTransferManager] = useState(null);
  const [transferFormData, setTransferFormData] = useState({
    fromManager: "",
    toManager: "",
    area: "",
    sourcePlan: "1 month",
    destinationPlan: "1 month"
  });
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferError, setTransferError] = useState("");

  useEffect(() => {
    fetchManagers();
  }, [user]);

  // Fetch super admin client ID from mobile number
  const fetchSuperAdminClientId = async (phoneNumber) => {
    try {
      const apiUrl = `${GET_USER_ID_API_URL}?mobile_no=${encodeURIComponent(phoneNumber)}`;
      console.log('Fetching super admin client ID from URL:', apiUrl);

      const response = await fetch(apiUrl);
      if (!response.ok) {
        console.error('Failed to fetch super admin client ID:', response.status);
        return null;
      }

      const data = await response.json();
      console.log('Super admin client ID API response:', data);

      const clientId = data?.user_id || data?.client_id || data?.data?.client_id || data?.clientid || data?.Client_ID;
      if (clientId) {
        setSuperAdminClientId(clientId);
        console.log('Super admin client ID set:', clientId);
      }
      return clientId;
    } catch (err) {
      console.error('Error fetching super admin client ID:', err);
      return null;
    }
  };

  async function fetchManagers() {
    try {
      setLoading(true);
      setError(null);

      const phoneNumber =
        user?.phone_number ||
        user?.phoneNumber ||
        user?.phone ||
        user?.pNumber;

      if (!phoneNumber) {
        setError("Phone number not available");
        return;
      }

      // Fetch super admin client ID
      await fetchSuperAdminClientId(phoneNumber);

      // Get Admin Key
      const keyResponse = await fetch(
        `${GET_ADMIN_KEY_API_URL}?mobile_no=${phoneNumber}`
      );

      if (!keyResponse.ok) {
        throw new Error("Unable to fetch admin key");
      }

      const keyData = await keyResponse.json();
      console.log('Admin Key API Response:', keyData);
      
      // Extract api_key from response
      const adminKey = keyData?.api_key;
      
      console.log('Extracted Admin Key:', adminKey);
      
      if (!adminKey) {
        throw new Error('Admin key not found in response');
      }

      // Store super admin key for assign acreage
      setSuperAdminKey(adminKey);

      // Step 2: Fetch admin info using the fetched key
      console.log('Fetching admin info with key:', adminKey);
      const adminInfoResponse = await fetch(`${GET_ADMIN_INFO_API_URL}?key=${adminKey}`);
      
      console.log('Admin Info Response Status:', adminInfoResponse.status);
      console.log('Admin Info Response OK:', adminInfoResponse.ok);
      
      if (!adminInfoResponse.ok) {
        // Try to parse as JSON first
        let errorText = '';
        try {
          const errorJson = await adminInfoResponse.json();
          errorText = JSON.stringify(errorJson);
          console.log('Admin Info Error Response (JSON):', errorJson);
          // Check if the error is "no sub admin" - treat this as empty array instead of error
          if (errorJson?.error?.toLowerCase().includes('no sub admin') || 
              errorJson?.error?.toLowerCase().includes('no sub-admin')) {
            setAdminInfo([]);
            return;
          }
        } catch {
          // If not JSON, get as text
          errorText = await adminInfoResponse.text();
          console.log('Admin Info Error Response (Text):', errorText);
          // Check if the error is "no sub admin" - treat this as empty array instead of error
          if (errorText.toLowerCase().includes('no sub admin') || errorText.toLowerCase().includes('no sub-admin')) {
            setAdminInfo([]);
            return;
          }
        }
        throw new Error(`Failed to fetch admin info: ${adminInfoResponse.status} - ${errorText}`);
      }

      const adminData = await adminInfoResponse.json();
      console.log('Admin Info API Response:', adminData);
      
      // Handle array response
      const formattedAdminData = Array.isArray(adminData) ? adminData : [adminData];
      
      // First set admin info with plan data if available in the response
      const adminInfoWithPlanData = formattedAdminData.map(admin => ({
        ...admin,
        plan_acreages: {
          '1 month': { 
            total: admin?.['1_month']?.total_area || 0, 
            used: admin?.['1_month']?.used_area || 0, 
            available: admin?.['1_month']?.available_area || 0 
          },
          '6 months': { 
            total: admin?.['6_month']?.total_area || 0, 
            used: admin?.['6_month']?.used_area || 0, 
            available: admin?.['6_month']?.available_area || 0 
          },
          '12 months': { 
            total: admin?.['12_month']?.total_area || 0, 
            used: admin?.['12_month']?.used_area || 0, 
            available: admin?.['12_month']?.available_area || 0 
          }
        }
      }));
      
      setAdminInfo(adminInfoWithPlanData);

      // Step 3: Fetch superadmin area data
      console.log('Fetching superadmin area data with phone:', phoneNumber);
      const areaResponse = await fetch(`${FETCH_SUPERADMIN_AREA_API_URL}?mobile_no=${phoneNumber}`);
      
      console.log('Area Response Status:', areaResponse.status);
      console.log('Area Response OK:', areaResponse.ok);
      
      if (!areaResponse.ok) {
        const errorText = await areaResponse.text();
        console.log('Area Error Response:', errorText);
        // Check if error is specifically about area details not found
        if (errorText.toLowerCase().includes('not found') || 
            errorText.toLowerCase().includes('area details not found') ||
            errorText.toLowerCase().includes('no area')) {
          // Don't clear admin info, just keep it without area data
          console.log('Area data not found, keeping admin info without area details');
          return;
        }
        throw new Error(`Failed to fetch area data: ${areaResponse.status} - ${errorText}`);
      }

      const areaResult = await areaResponse.json();
      console.log('Area Result:', areaResult);

      if (
        areaResult.status === "success" &&
        areaResult.data
      ) {
        setAreaData(areaResult.data);
        
        // Merge area data with admin info
        const areaDataMap = {};
        if (Array.isArray(areaResult.data)) {
          areaResult.data.forEach(area => {
            areaDataMap[area.mobile_no || area.phoneNumber] = area;
          });
        } else if (areaResult.data && typeof areaResult.data === 'object') {
          areaDataMap[areaResult.data.mobile_no || areaResult.data.phoneNumber] = areaResult.data;
        }
        
        // Update adminInfo with area data, merging plan data from both sources
        const mergedAdminInfo = adminInfoWithPlanData.map(admin => {
          const areaInfo = areaDataMap[admin.mobile_no || admin.phoneNumber];
          return {
            ...admin,
            allocate_area: areaInfo?.allocate_area || areaInfo?.allocated_area || admin.allocate_area || admin.allocated_area || 'N/A',
            available_area: areaInfo?.available_area || admin.available_area || 'N/A',
            used_area: areaInfo?.used_area || admin.used_area || 'N/A',
            total_area: areaInfo?.total_area || admin.total_area || 'N/A',
            // Merge plan-based acreages from both admin info and area API, preferring area API data
            plan_acreages: {
              '1 month': { 
                total: areaInfo?.['1_month']?.total_area || admin?.['1_month']?.total_area || 0, 
                used: areaInfo?.['1_month']?.used_area || admin?.['1_month']?.used_area || 0, 
                available: areaInfo?.['1_month']?.available_area || admin?.['1_month']?.available_area || 0 
              },
              '6 months': { 
                total: areaInfo?.['6_month']?.total_area || admin?.['6_month']?.total_area || 0, 
                used: areaInfo?.['6_month']?.used_area || admin?.['6_month']?.used_area || 0, 
                available: areaInfo?.['6_month']?.available_area || admin?.['6_month']?.available_area || 0 
              },
              '12 months': { 
                total: areaInfo?.['12_month']?.total_area || admin?.['12_month']?.total_area || 0, 
                used: areaInfo?.['12_month']?.used_area || admin?.['12_month']?.used_area || 0, 
                available: areaInfo?.['12_month']?.available_area || admin?.['12_month']?.available_area || 0 
              }
            }
          };
        });
        
        setAdminInfo(mergedAdminInfo);
      } else {
        // If area data is not available, still use admin info with plan data
        setAdminInfo(adminInfoWithPlanData);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const displayName =
    user?.name ||
    user?.fullName ||
    areaData?.company_name ||
    areaData?.organization_name ||
    areaData?.name ||
    "AGRICORE LTD";

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const filteredManagers = useMemo(() => {
    let list = [...adminInfo];

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();

      list = list.filter((m) => {
        return (
          m.full_name?.toLowerCase().includes(q) ||
          m.mobile_no?.includes(q) ||
          m.sub_admin_id?.toString().includes(q)
        );
      });
    }

    list.sort((a, b) => {
      if (sortBy === "oldest") {
        return (
          new Date(a.reg_date) -
          new Date(b.reg_date)
        );
      }

      return (
        new Date(b.reg_date) -
        new Date(a.reg_date)
      );
    });

    return list;
  }, [adminInfo, searchTerm, sortBy]);

  const handleCardClick = (manager) => {
    localStorage.setItem(
      "selectedManagerPhone",
      manager.mobile_no
    );

    onPageChange("manager-monthly-report");
  };

  const handleOpenAssignModal = (manager) => {
    setSelectedManager(manager);
    setAssignFormData({
      area: "",
      plan: "1 month"
    });
    setAssignError("");
    setAssignModalOpen(true);
  };

  const handleCloseAssignModal = () => {
    setAssignModalOpen(false);
    setSelectedManager(null);
    setAssignFormData({
      area: "",
      plan: "1 month"
    });
    setAssignError("");
  };

  const handleAssignInputChange = (e) => {
    const { name, value } = e.target;
    setAssignFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    
    if (!assignFormData.area) {
      setAssignError("Please fill in all required fields");
      return;
    }

    setAssignLoading(true);
    setAssignError("");

    try {
      const adminId = selectedManager?.sub_admin_id || selectedManager?.client_id;
      
      console.log('Super Admin Key:', superAdminKey);
      console.log('Admin ID:', adminId);
      console.log('Area to increase:', assignFormData.area);
      console.log('Plan:', assignFormData.plan);
      
      if (!superAdminKey) {
        setAssignError('Super admin key not available. Please refresh the page.');
        setAssignLoading(false);
        return;
      }
      
      if (!adminId) {
        setAssignError('Admin ID not available for this manager.');
        setAssignLoading(false);
        return;
      }
      
      // Map plan values to API format
      let planValue = '';
      const trimmedPlan = assignFormData.plan.trim();
      
      if (trimmedPlan === '1 month') {
        planValue = '1';
      } else if (trimmedPlan === '6 months') {
        planValue = '6';
      } else if (trimmedPlan === '12 months') {
        planValue = '12';
      } else {
        planValue = '1';
      }

      const apiUrl = `${UPDATE_ADMIN_AREA_API_URL}?super_admin_key=${superAdminKey}&admin_id=${adminId}&area_to_increase=${assignFormData.area}&plan=${planValue}`;
      console.log('API URL:', apiUrl);
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Acreage assigned successfully!');
        handleCloseAssignModal();
        // Refresh the data
        fetchManagers();
      } else {
        const errorMessage = data.message || data.error || 'Failed to assign acreage';
        setAssignError(errorMessage);
      }
    } catch (err) {
      console.error('Assign Error:', err);
      setAssignError('Network error. Please try again.');
    } finally {
      setAssignLoading(false);
    }
  };

  const handleOpenRevokeModal = (manager) => {
    setRevokeManager(manager);
    setRevokeFormData({
      area: "",
      plan: "1 month"
    });
    setRevokeError("");
    setRevokeModalOpen(true);
  };

  const handleCloseRevokeModal = () => {
    setRevokeModalOpen(false);
    setRevokeManager(null);
    setRevokeFormData({
      area: "",
      plan: "1 month"
    });
    setRevokeError("");
  };

  const handleRevokeInputChange = (e) => {
    const { name, value } = e.target;
    setRevokeFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleRevokeSubmit = async (e) => {
    e.preventDefault();

    const areaNum = parseFloat(revokeFormData.area);
    if (!revokeFormData.area || isNaN(areaNum) || areaNum <= 0) {
      setRevokeError("Please enter a valid area in acres");
      return;
    }

    const clientId = revokeManager?.sub_admin_id || revokeManager?.client_id;
    if (!clientId) {
      setRevokeError("Client ID not available for this manager.");
      return;
    }

    let planValue = '1';
    const trimmedPlan = revokeFormData.plan.trim();
    if (trimmedPlan === '1 month') planValue = '1';
    else if (trimmedPlan === '6 months') planValue = '6';
    else if (trimmedPlan === '12 months') planValue = '12';
    else planValue = '1';

    const availableArea = revokeManager?.plan_acreages?.[trimmedPlan]?.available || 0;
    if (areaNum > availableArea) {
      setRevokeError(`Requested area (${areaNum} acres) exceeds available area (${availableArea.toFixed(2)} acres) for the ${trimmedPlan} plan.`);
      return;
    }

    if (!ROLLBACK_AREA_API_URL) {
      setRevokeError("Rollback API URL is not configured in environment variables.");
      return;
    }

    setRevokeLoading(true);
    setRevokeError("");

    try {
      const apiUrl = `${ROLLBACK_AREA_API_URL}?client_id=${clientId}&plan=${planValue}&area=${revokeFormData.area}`;
      console.log('Revoke API URL:', apiUrl);

      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      console.log('Revoke API Response:', data);

      if (response.ok) {
        toast.success(data.message || 'Acreage revoked successfully!');
        handleCloseRevokeModal();
        fetchManagers();
      } else {
        const errorMessage = data.message || data.error || 'Failed to revoke acreage';
        setRevokeError(errorMessage);
      }
    } catch (err) {
      console.error('Revoke Error:', err);
      setRevokeError('Network error. Please try again.');
    } finally {
      setRevokeLoading(false);
    }
  };

  const handleOpenTransferModal = (manager) => {
    setTransferManager(manager);
    setTransferFormData({
      fromManager: manager.sub_admin_id || manager.client_id || '',
      toManager: "",
      area: "",
      sourcePlan: "1 month",
      destinationPlan: "1 month"
    });
    setTransferError("");
    setTransferModalOpen(true);
  };

  const handleCloseTransferModal = () => {
    setTransferModalOpen(false);
    setTransferManager(null);
    setTransferFormData({
      fromManager: "",
      toManager: "",
      area: "",
      sourcePlan: "1 month",
      destinationPlan: "1 month"
    });
    setTransferError("");
  };

  const handleTransferInputChange = (e) => {
    const { name, value } = e.target;
    setTransferFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();

    const areaNum = parseFloat(transferFormData.area);
    if (!transferFormData.area || isNaN(areaNum) || areaNum < 1) {
      setTransferError("Minimum 1 acre is required for an acreage transfer.");
      return;
    }

    if (!transferFormData.toManager) {
      setTransferError("Please select a destination manager");
      return;
    }

    if (transferFormData.fromManager === transferFormData.toManager) {
      setTransferError("Source and destination managers cannot be the same");
      return;
    }

    // Convert plan names to API values
    const getPlanValue = (planName) => {
      const trimmedPlan = planName.trim();
      if (trimmedPlan === '1 month') return '1';
      else if (trimmedPlan === '6 months') return '6';
      else if (trimmedPlan === '12 months') return '12';
      else return '1';
    };

    const sourcePlanValue = getPlanValue(transferFormData.sourcePlan);
    const destinationPlanValue = getPlanValue(transferFormData.destinationPlan);

    const fromManager = adminInfo.find(m => 
      (m.sub_admin_id || m.client_id) === transferFormData.fromManager
    );
    const availableArea = fromManager?.plan_acreages?.[transferFormData.sourcePlan]?.available || 0;
    if (areaNum > availableArea) {
      setTransferError(`Requested area (${areaNum} acres) exceeds available area (${availableArea.toFixed(2)} acres) for the ${transferFormData.sourcePlan} plan.`);
      return;
    }

    if (!TRANSFER_AREA_API_URL) {
      setTransferError("Transfer API URL is not configured in environment variables.");
      return;
    }

    // Get super admin client ID from fetched area data
    const superAdminId = superAdminClientId;
    if (!superAdminId) {
      setTransferError("Super admin client ID not available. Please refresh the page.");
      return;
    }

    setTransferLoading(true);
    setTransferError("");

    try {
      const apiUrl = `${TRANSFER_AREA_API_URL}?super_admin_id=${superAdminId}&source_admin_id=${transferFormData.fromManager}&destination_admin_id=${transferFormData.toManager}&source_plan=${sourcePlanValue}&destination_plan=${destinationPlanValue}&area=${transferFormData.area}`;
      console.log('Transfer API URL:', apiUrl);

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      console.log('Transfer API Response:', data);

      if (response.ok) {
        toast.success(data.message || 'Acreage transferred successfully!');
        handleCloseTransferModal();
        fetchManagers();
      } else {
        const errorMessage = data.message || data.error || 'Failed to transfer acreage';
        setTransferError(errorMessage);
      }
    } catch (err) {
      console.error('Transfer Error:', err);
      setTransferError('Network error. Please try again.');
    } finally {
      setTransferLoading(false);
    }
  };

  return (
    <div className="main-full" style={{ background: "#f8fafc" }}>
      {/* Header */}
      <div className="topbar">
        <div className="tb-left">
          <div className="tb-page">{t('dashboard')}</div>
        </div>

        <div className="tb-right">
          <div className="badge badge-green">{t('overview')}</div>
        </div>
      </div>

      <div className="content-area">
        <div className="sa-container">
          {/* ================= Welcome & Controls ================= */}
          <div className="sa-welcome">
            <div>
              <h1 className="sa-welcome-title">
                {t('welcomeBack')},
                <span className="sa-company-name">
                  {" "}
                  {displayName}
                </span>
              </h1>
              <p className="sa-welcome-subtitle">
                {t('manageMonitor')}
              </p>
            </div>

            <div className="sa-controls-bar">
              {/* Search Box */}
              <div className="sa-search-wrap">
                <Search size={16} className="sa-search-icon" />
                <input
                  type="text"
                  placeholder={t('searchManagers')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="sa-search-input"
                  aria-label="Search managers"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="sa-search-clear"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Sort Dropdown */}
              <div className="sa-sort">
                <Filter size={16} style={{ color: "#64748B" }} />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort managers"
                >
                  <option value="newest">{t('newestFirst')}</option>
                  <option value="oldest">{t('oldestFirst')}</option>
                </select>
              </div>
            </div>
          </div>

          {/* ================= Loading ================= */}
          {loading && (
            <div className="sa-empty">
              {t('loading')}
            </div>
          )}

          {/* ================= Error ================= */}
          {!loading && error && (
            <div className="sa-error">
              {error}
            </div>
          )}

          {/* ================= Mobile/Tablet Scroll Hint ================= */}
          {!loading && !error && filteredManagers.length > 0 && (
            <div className="sa-scroll-hint-banner">
              <span>↔</span>
              <span>{t('scrollHorizontally')}</span>
            </div>
          )}

          {/* ================= Table Card ================= */}
          {!loading && !error && (
            <div className="sa-table-card">
              <div className="sa-table-wrapper">
                <table className="sa-table">
                  <thead>
                    <tr>
                      <th style={{ minWidth: "190px" }}>{t('manager')}</th>
                      <th style={{ minWidth: "110px" }}>{t('managerId')}</th>
                      <th style={{ minWidth: "130px" }}>{t('phoneNumber')}</th>
                      <th style={{ minWidth: "130px" }}>{t('registeredDate')}</th>
                      <th style={{ minWidth: "135px" }}>{t('oneMonthPlan')}</th>
                      <th style={{ minWidth: "135px" }}>{t('sixMonthPlan')}</th>
                      <th style={{ minWidth: "135px" }}>{t('twelveMonthPlan')}</th>
                      <th style={{ minWidth: "300px", textAlign: "center" }}>{t('actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredManagers.length === 0 ? (
                      <tr>
                        <td
                          colSpan="8"
                          style={{
                            textAlign: "center",
                            padding: "60px 20px",
                            color: "#64748b",
                          }}
                        >
                          {t('noManagersFound')}
                        </td>
                      </tr>
                    ) : (
                      filteredManagers.map((manager, index) => (
                        <tr
                          key={manager.mobile_no || index}
                          className="sa-table-row"
                        >
                          {/* Manager */}
                          <td>
                            <div className="sa-manager-cell">
                              <div className="sa-avatar">
                                {manager.full_name
                                  ?.charAt(0)
                                  ?.toUpperCase() || "M"}
                              </div>
                              <div>
                                <div className="sa-manager-name">
                                  {manager.full_name}
                                </div>
                                <div className="sa-manager-role">
                                  {t('manager')}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Manager ID */}
                          <td>
                            <span className="sa-table-id">
                              {manager.sub_admin_id}
                            </span>
                          </td>

                          {/* Phone */}
                          <td>{manager.mobile_no}</td>

                          {/* Registered */}
                          <td>{formatDate(manager.reg_date)}</td>

                          {/* 1 Month Plan */}
                          <td>
                            <div style={{display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '12px'}}>
                              <div><span style={{color: '#666'}}>{t('total')}:</span> <strong>{(manager.plan_acreages?.['1 month']?.total || 0).toFixed(2)}</strong></div>
                              <div><span style={{color: '#666'}}>{t('used')}:</span> <strong>{(manager.plan_acreages?.['1 month']?.used || 0).toFixed(2)}</strong></div>
                              <div><span style={{color: '#666'}}>{t('available')}:</span> <strong>{(manager.plan_acreages?.['1 month']?.available || 0).toFixed(2)}</strong></div>
                            </div>
                          </td>

                          {/* 6 Months Plan */}
                          <td>
                            <div style={{display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '12px'}}>
                              <div><span style={{color: '#666'}}>{t('total')}:</span> <strong>{(manager.plan_acreages?.['6 months']?.total || 0).toFixed(2)}</strong></div>
                              <div><span style={{color: '#666'}}>{t('used')}:</span> <strong>{(manager.plan_acreages?.['6 months']?.used || 0).toFixed(2)}</strong></div>
                              <div><span style={{color: '#666'}}>{t('available')}:</span> <strong>{(manager.plan_acreages?.['6 months']?.available || 0).toFixed(2)}</strong></div>
                            </div>
                          </td>

                          {/* 12 Months Plan */}
                          <td>
                            <div style={{display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '12px'}}>
                              <div><span style={{color: '#666'}}>{t('total')}:</span> <strong>{(manager.plan_acreages?.['12 months']?.total || 0).toFixed(2)}</strong></div>
                              <div><span style={{color: '#666'}}>{t('used')}:</span> <strong>{(manager.plan_acreages?.['12 months']?.used || 0).toFixed(2)}</strong></div>
                              <div><span style={{color: '#666'}}>{t('available')}:</span> <strong>{(manager.plan_acreages?.['12 months']?.available || 0).toFixed(2)}</strong></div>
                            </div>
                          </td>

                          {/* Actions */}
                          <td style={{ textAlign: "center" }}>
                            <div style={{ display: "flex", gap: "6px", justifyContent: "center", alignItems: "center", flexWrap: "nowrap" }}>
                              <button
                                className="sa-action-btn"
                                onClick={() => handleOpenAssignModal(manager)}
                                style={{ padding: "6px 10px", fontSize: "12px", whiteSpace: "nowrap" }}
                                title="Assign Acreages"
                              >
                                {t('assignAcreages')}
                              </button>
                              <button
                                className="sa-action-btn btn-revoke"
                                onClick={() => handleOpenRevokeModal(manager)}
                                style={{ padding: "6px 10px", fontSize: "12px", whiteSpace: "nowrap" }}
                                title="Revoke Acreage"
                              >
                                <RotateCcw size={13} />
                                {t('revoke')}
                              </button>
                              <button
                                className="sa-action-btn btn-transfer"
                                onClick={() => handleOpenTransferModal(manager)}
                                style={{ padding: "6px 10px", fontSize: "12px", whiteSpace: "nowrap" }}
                                title="Transfer Acres"
                              >
                                <ArrowRightLeft size={13} />
                                Transfer
                              </button>
                              <button
                                className="sa-action-btn btn-view"
                                onClick={() => handleCardClick(manager)}
                                style={{ padding: "6px 10px", fontSize: "12px", whiteSpace: "nowrap" }}
                                title="View Report"
                              >
                                <Eye size={13} />
                                {t('viewReport')}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Assign Acreage Modal */}
      {assignModalOpen && selectedManager && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100000,
          padding: '16px'
        }}>
          <div className="modal" style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            width: '100%',
            maxWidth: '480px',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2), 0 8px 10px -6px rgba(0, 0, 0, 0.1)'
          }}>
            <div className="modal-head" style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 20px',
              borderBottom: '1px solid #e5e7eb'
            }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>{t('assignAcreage')}</h3>
              <button 
                onClick={handleCloseAssignModal}
                style={{
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body" style={{ padding: '20px' }}>
              {assignError && (
                <div style={{
                  backgroundColor: '#fee2e2',
                  color: '#dc2626',
                  padding: '12px',
                  borderRadius: '6px',
                  marginBottom: '16px',
                  fontSize: '14px'
                }}>
                  {assignError}
                </div>
              )}

              {/* Manager Info */}
              <div style={{
                backgroundColor: '#f0fdf4',
                border: '1px solid #86efac',
                borderRadius: '6px',
                padding: '16px',
                marginBottom: '20px'
              }}>
                <div style={{ fontSize: '14px', fontWeight: '600', color: '#166534', marginBottom: '8px' }}>
                  {t('managerDetails')}
                </div>
                <table style={{ width: '100%', fontSize: '14px', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #bbf7d0' }}>
                      <td style={{ padding: '8px 0', color: '#374151', width: '40%', fontWeight: '500' }}>{t('managerName')}</td>
                      <td style={{ padding: '8px 0', fontWeight: '600', color: '#1f2937' }}>
                        {selectedManager.full_name}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '8px 0', color: '#374151', fontWeight: '500' }}>{t('clientId')}</td>
                      <td style={{ padding: '8px 0', fontWeight: '600', color: '#1f2937' }}>
                        {selectedManager.sub_admin_id || selectedManager.client_id || 'N/A'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <form onSubmit={handleAssignSubmit}>
                {/* Area Input */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', fontSize: '14px' }}>
                    {t('areaToAdd')} *
                  </label>
                  <input
                    type="number"
                    name="area"
                    value={assignFormData.area}
                    onChange={handleAssignInputChange}
                    placeholder={t('enterAreaAcres')}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '14px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Plan Selection */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', fontSize: '14px' }}>
                    {t('plan')} *
                  </label>
                  <select
                    name="plan"
                    value={assignFormData.plan}
                    onChange={handleAssignInputChange}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                      backgroundColor: 'white'
                    }}
                  >
                    <option value="1 month">{t('oneMonthPlan')}</option>
                    <option value="6 months">{t('sixMonthPlan')}</option>
                    <option value="12 months">{t('twelveMonthPlan')}</option>
                  </select>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={assignLoading}
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                >
                  {assignLoading ? t('assigning') : t('submit')}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
{/* Revoke Acreage Modal */}
      {revokeModalOpen && revokeManager && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            width: '500px',
            maxWidth: '90vw',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)'
          }}>
            <div className="modal-head" style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 20px',
              borderBottom: '1px solid #fee2e2',
              backgroundColor: '#fef2f2',
              borderTopLeftRadius: '12px',
              borderTopRightRadius: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <RotateCcw size={18} style={{ color: '#b91c1c' }} />
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: '#991b1b' }}>{t('revokeAcreage')}</h3>
              </div>
              <button
                onClick={handleCloseRevokeModal}
                style={{
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  padding: '4px',
                  color: '#6b7280'
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body" style={{ padding: '20px' }}>
              {revokeError && (
                <div style={{
                  backgroundColor: '#fee2e2',
                  color: '#dc2626',
                  padding: '12px',
                  borderRadius: '6px',
                  marginBottom: '16px',
                  fontSize: '14px',
                  border: '1px solid #fca5a5'
                }}>
                  {revokeError}
                </div>
              )}

              {/* Manager Info */}
              <div style={{
                backgroundColor: '#fff7ed',
                border: '1px solid #fed7aa',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '20px'
              }}>
                <div style={{ fontSize: '14px', fontWeight: '600', color: '#9a3412', marginBottom: '8px' }}>
                  {t('managerDetails')}
                </div>
                <table style={{ width: '100%', fontSize: '14px', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #ffedd5' }}>
                      <td style={{ padding: '6px 0', color: '#4b5563', width: '40%', fontWeight: '500' }}>{t('managerName')}</td>
                      <td style={{ padding: '6px 0', fontWeight: '600', color: '#1f2937' }}>
                        {revokeManager.full_name}
                      </td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #ffedd5' }}>
                      <td style={{ padding: '6px 0', color: '#4b5563', fontWeight: '500' }}>{t('clientId')}</td>
                      <td style={{ padding: '6px 0', fontWeight: '600', color: '#1f2937' }}>
                        {revokeManager.sub_admin_id || revokeManager.client_id || 'N/A'}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 0', color: '#4b5563', fontWeight: '500' }}>{t('availableToRevoke')}</td>
                      <td style={{ padding: '6px 0', fontWeight: '700', color: '#b91c1c' }}>
                        {(revokeManager.plan_acreages?.[revokeFormData.plan]?.available || 0).toFixed(2)} acres
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <form onSubmit={handleRevokeSubmit}>
                {/* Plan Selection */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', fontSize: '14px', color: '#374151' }}>
                    Select Plan *
                  </label>
                  <select
                    name="plan"
                    value={revokeFormData.plan}
                    onChange={handleRevokeInputChange}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                      backgroundColor: 'white'
                    }}
                  >
                    <option value="1 month">
                      {t('oneMonthPlan')} (Available: {(revokeManager.plan_acreages?.['1 month']?.available || 0).toFixed(2)} acres)
                    </option>
                    <option value="6 months">
                      {t('sixMonthPlan')} (Available: {(revokeManager.plan_acreages?.['6 months']?.available || 0).toFixed(2)} acres)
                    </option>
                    <option value="12 months">
                      {t('twelveMonthPlan')} (Available: {(revokeManager.plan_acreages?.['12 months']?.available || 0).toFixed(2)} acres)
                    </option>
                  </select>
                </div>

                {/* Area Input */}
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label style={{ fontWeight: '500', fontSize: '14px', color: '#374151' }}>
                      {t('areaToRevoke')} *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const maxAvail = revokeManager.plan_acreages?.[revokeFormData.plan]?.available || 0;
                        setRevokeFormData(prev => ({ ...prev, area: maxAvail > 0 ? String(maxAvail) : "" }));
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#b91c1c',
                        fontSize: '12px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        padding: '0 4px',
                        textDecoration: 'underline'
                      }}
                    >
                      {t('useMax')}
                    </button>
                  </div>
                  <input
                    type="number"
                    name="area"
                    value={revokeFormData.area}
                    onChange={handleRevokeInputChange}
                    placeholder="Enter area in acres to revoke"
                    min="0.01"
                    step="any"
                    required
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '14px',
                      boxSizing: 'border-box'
                    }}
                  />
                  <div style={{ marginTop: '6px', fontSize: '12px', color: '#6b7280' }}>
                    {t('revokeDescription')}
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={handleCloseRevokeModal}
                    style={{
                      flex: 1,
                      padding: '10px 16px',
                      border: '1px solid #d1d5db',
                      backgroundColor: '#f3f4f6',
                      color: '#374151',
                      borderRadius: '6px',
                      fontSize: '14px',
                      fontWeight: '500',
                      cursor: 'pointer'
                    }}
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={revokeLoading}
                    style={{
                      flex: 1,
                      padding: '10px 16px',
                      border: 'none',
                      backgroundColor: '#b91c1c',
                      color: 'white',
                      borderRadius: '6px',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: revokeLoading ? 'not-allowed' : 'pointer',
                      opacity: revokeLoading ? 0.7 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    {revokeLoading ? (
                      t('revoking')
                    ) : (
                      <>
                        <RotateCcw size={16} />
                        {t('revoke')}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Transfer Acreage Modal */}
      {transferModalOpen && transferManager && (
        <div
          onClick={handleCloseTransferModal}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            width: '500px',
            maxWidth: '90vw',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)'
          }}>
            <div className="modal-head" style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 20px',
              borderBottom: '1px solid #e0e7ff',
              backgroundColor: '#eff6ff',
              borderTopLeftRadius: '12px',
              borderTopRightRadius: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ArrowRightLeft size={18} style={{ color: '#2b530f' }} />
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: '#1e40af' }}>Transfer Acres</h3>
              </div>
              <button
                onClick={handleCloseTransferModal}
                style={{
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  padding: '4px',
                  color: '#6b7280'
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body" style={{ padding: '20px' }}>
              {transferError && (
                <div style={{
                  backgroundColor: '#fee2e2',
                  color: '#dc2626',
                  padding: '12px',
                  borderRadius: '6px',
                  marginBottom: '16px',
                  fontSize: '14px',
                  border: '1px solid #fca5a5'
                }}>
                  {transferError}
                </div>
              )}

              {/* Source Manager Info */}
              <div style={{
                backgroundColor: '#f0fdf4',
                border: '1px solid #86efac',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '20px'
              }}>
                <div style={{ fontSize: '14px', fontWeight: '600', color: '#166534', marginBottom: '8px' }}>
                  Source Manager
                </div>
                <table style={{ width: '100%', fontSize: '14px', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #bbf7d0' }}>
                      <td style={{ padding: '6px 0', color: '#4b5563', width: '40%', fontWeight: '500' }}>{t('managerName')}</td>
                      <td style={{ padding: '6px 0', fontWeight: '600', color: '#1f2937' }}>
                        {transferManager.full_name}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 0', color: '#4b5563', fontWeight: '500' }}>{t('clientId')}</td>
                      <td style={{ padding: '6px 0', fontWeight: '600', color: '#1f2937' }}>
                        {transferManager.sub_admin_id || transferManager.client_id || 'N/A'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <form onSubmit={handleTransferSubmit}>
                {/* Source Plan Selection */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', fontSize: '14px', color: '#374151' }}>
                    Source Plan *
                  </label>
                  <select
                    name="sourcePlan"
                    value={transferFormData.sourcePlan}
                    onChange={handleTransferInputChange}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                      backgroundColor: 'white'
                    }}
                  >
                    <option value="1 month">
                      {t('oneMonthPlan')} (Available: {(transferManager.plan_acreages?.['1 month']?.available || 0).toFixed(2)} acres)
                    </option>
                    <option value="6 months">
                      {t('sixMonthPlan')} (Available: {(transferManager.plan_acreages?.['6 months']?.available || 0).toFixed(2)} acres)
                    </option>
                    <option value="12 months">
                      {t('twelveMonthPlan')} (Available: {(transferManager.plan_acreages?.['12 months']?.available || 0).toFixed(2)} acres)
                    </option>
                  </select>
                </div>

                {/* Destination Manager Selection */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', fontSize: '14px', color: '#374151' }}>
                    Destination Manager *
                  </label>
                  <select
                    name="toManager"
                    value={transferFormData.toManager}
                    onChange={handleTransferInputChange}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                      backgroundColor: 'white'
                    }}
                  >
                    <option value="">— Select Manager —</option>
                    {adminInfo
                      .filter(m => (m.sub_admin_id || m.client_id) !== (transferManager.sub_admin_id || transferManager.client_id))
                      .map(m => (
                        <option key={m.sub_admin_id || m.client_id} value={m.sub_admin_id || m.client_id}>
                          {m.full_name} (ID: {m.sub_admin_id || m.client_id})
                        </option>
                      ))
                    }
                  </select>
                </div>

                {/* Destination Plan Selection */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', fontSize: '14px', color: '#374151' }}>
                    Destination Plan *
                  </label>
                  <select
                    name="destinationPlan"
                    value={transferFormData.destinationPlan}
                    onChange={handleTransferInputChange}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                      backgroundColor: 'white'
                    }}
                  >
                    <option value="1 month">
                      {t('oneMonthPlan')}
                    </option>
                    <option value="6 months">
                      {t('sixMonthPlan')}
                    </option>
                    <option value="12 months">
                      {t('twelveMonthPlan')}
                    </option>
                  </select>
                </div>

                {/* Area Input */}
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', fontSize: '14px', color: '#374151' }}>
                    Acres to Transfer *
                  </label>
                  <input
                    type="number"
                    name="area"
                    value={transferFormData.area}
                    onChange={handleTransferInputChange}
                    placeholder="Enter area in acres to transfer (minimum 1 acre)"
                    min="1"
                    step="any"
                    required
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '14px',
                      boxSizing: 'border-box'
                    }}
                  />
                  <div style={{ marginTop: '6px', fontSize: '12px', color: '#6b7280' }}>
                    Transfer acreage from {transferManager.full_name} 
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={handleCloseTransferModal}
                    style={{
                      flex: 1,
                      padding: '10px 16px',
                      border: '1px solid #d1d5db',
                      backgroundColor: '#f3f4f6',
                      color: '#374151',
                      borderRadius: '6px',
                      fontSize: '14px',
                      fontWeight: '500',
                      cursor: 'pointer'
                    }}
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={transferLoading}
                    style={{
                      flex: 1,
                      padding: '10px 16px',
                      border: 'none',
                      backgroundColor: '#2b530f',
                      color: 'white',
                      borderRadius: '6px',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: transferLoading ? 'not-allowed' : 'pointer',
                      opacity: transferLoading ? 0.7 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    {transferLoading ? (
                      'Transferring...'
                    ) : (
                      <>
                        <ArrowRightLeft size={16} />
                        Transfer
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
