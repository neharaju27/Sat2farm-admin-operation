import { useState, useEffect } from 'react';
import { X, MoreVertical, RefreshCw, AlertCircle, Download } from 'lucide-react';
import { normalizeUserRole } from '../utils/roleUtils';
import toast from 'react-hot-toast';
import axios from 'axios';
import { useLanguage } from '../context/LanguageContext';
import FeatureDashboard from './FeatureDashboard';
import FarmMap from './features/FarmMap';
import Weather from './features/Weather';
import CropCalendar from './features/CropCalendar';
import PestAndDisease from './features/PestAndDisease';
import SoilMoisture from './features/SoilMoisture';
import CropHealth from './features/CropHealth';
import LSWI from './features/LSWI';
import Irrigation from './features/Irrigation';
import SoilReport from './features/SoilReport';
import ImageAdvisory from './features/ImageAdvisory';
import NDCI from './features/NDCI';
import NDTI from './features/NDTI';
import TimeSeries from './features/TimeSeries';
import Guideline from './features/Guideline';
import DrawFarm from './DrawFarm';

export default function UnlockFarm({ user, onPageChange }) {
  const { t } = useLanguage();
  // Set currentRole based on actual user role
  const [currentRole, setCurrentRole] = useState(() => normalizeUserRole(user));
  const [modalOpen, setModalOpen] = useState(null);

  const openModal = (modalType) => {
    setModalOpen(modalType);
  };

  const closeModal = () => {
    setModalOpen(null);
  };

  const handleRoleSwitch = (role) => {
    setCurrentRole(role);
    if (role === 'partner' || role === 'manager') {
      setAcreageLoading(true);
      setAcreageError('');
    }
    // Stay on the unlock farm page for all role switches
    // No redirects for any role - ops, sales, manager, or client
  };
  // State for Unlock by Form ID modal
  const [showFormModal, setShowFormModal] = useState(false);
  const [farmId, setFarmId] = useState('');
  const [status, setStatus] = useState('unlock');
  const [paymentMode, setPaymentMode] = useState('cash');
  const [expiry, setExpiry] = useState('6');
  const [customExpiry, setCustomExpiry] = useState('');
  const [message, setMessage] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [farmDetails, setFarmDetails] = useState(null);
  const [farmDetailsLoading, setFarmDetailsLoading] = useState(false);
  const [farmDetailsError, setFarmDetailsError] = useState('');
  
  // State for recently added farms (for manager and client roles)
  const [recentFarms, setRecentFarms] = useState([]);
  const [recentFarmsLoading, setRecentFarmsLoading] = useState(false);
  const [recentFarmsError, setRecentFarmsError] = useState('');
  const [activePage, setActivePage] = useState(0);
  const [selectedView, setSelectedView] = useState('added'); // 'added' or 'expiring'
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchProgress, setSearchProgress] = useState(0);
  const [showLockConfirmModal, setShowLockConfirmModal] = useState(false);
  const [farmToLock, setFarmToLock] = useState(null);
  
  // State for ops role recent farms
  const [opsRecentFarms, setOpsRecentFarms] = useState([]);
  const [opsRecentFarmsLoading, setOpsRecentFarmsLoading] = useState(false);
  const [opsRecentFarmsError, setOpsRecentFarmsError] = useState('');
  const [opsActivePage, setOpsActivePage] = useState(0);
  
  // State for expiring farms
  const [expiringFarms, setExpiringFarms] = useState([]);
  const [expiringFarmsLoading, setExpiringFarmsLoading] = useState(false);
  const [expiringFarmsError, setExpiringFarmsError] = useState('');
  
  // State for acreages
  const [acreageLoading, setAcreageLoading] = useState(() => {
    const role = normalizeUserRole(user);
    return role === 'partner' || role === 'manager';
  });
  const [acreageError, setAcreageError] = useState('');
  
  // State for plan-based acreages
  const [planAcreages, setPlanAcreages] = useState({
    '1 month': { total: 0, used: 0, available: 0 },
    '6 months': { total: 0, used: 0, available: 0 },
    '12 months': { total: 0, used: 0, available: 0 }
  });
  
  // State for plan selection modal
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [selectedFarmId, setSelectedFarmId] = useState('');
  const [selectedPlan, setSelectedPlan] = useState('');
  const [planLoading, setPlanLoading] = useState(false);
  
  // State for plan purchase warning modal
  const [showPlanPurchaseWarning, setShowPlanPurchaseWarning] = useState(false);
  const [missingPlanName, setMissingPlanName] = useState('');

  // State for delete confirmation modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [farmToDelete, setFarmToDelete] = useState(null);

  // State for add farm modal
  const [selectedPolygonCategory, setSelectedPolygonCategory] = useState('');
  const [selectedUploadMethod, setSelectedUploadMethod] = useState('');
  const [showAddFarmModal, setShowAddFarmModal] = useState(false);
  const [addFarmModalStep, setAddFarmModalStep] = useState(1);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [extractedCoordinates, setExtractedCoordinates] = useState('');
  const [csvUploadedFile, setCsvUploadedFile] = useState(null);
  const [isCsvDragging, setIsCsvDragging] = useState(false);
  
  // State for farm details form
  const [farmName, setFarmName] = useState('');
  const [cropType, setCropType] = useState('');
  const [variety, setVariety] = useState('');
  const [sowingDate, setSowingDate] = useState('');
  const [irrigation, setIrrigation] = useState('');
  const [cropsList, setCropsList] = useState([]);
  const [loadingCrops, setLoadingCrops] = useState(false);
  const [varietiesList, setVarietiesList] = useState([]);

  // State for farmer selection
  const [farmerSearchQuery, setFarmerSearchQuery] = useState('');
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [farmersList, setFarmersList] = useState([]);
  const [farmersListLoading, setFarmersListLoading] = useState(false);
  const [selectedFarmerApiKey, setSelectedFarmerApiKey] = useState('');
  const [isFetchingFarmerApiKey, setIsFetchingFarmerApiKey] = useState(false);
  const [isAddFarmSubmitting, setIsAddFarmSubmitting] = useState(false);

  // State for manager selection (for partner role)
  const [managerSearchQuery, setManagerSearchQuery] = useState('');
  const [selectedManager, setSelectedManager] = useState(null);
  const [managersList, setManagersList] = useState([]);
  const [managersListLoading, setManagersListLoading] = useState(false);

  // State for new farmer registration
  const [showNewFarmerForm, setShowNewFarmerForm] = useState(false);
  const [newFarmer, setNewFarmer] = useState({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    email: ''
  });
  const [isRegisteringFarmer, setIsRegisteringFarmer] = useState(false);

  // State for DrawFarm
  const [showDrawFarm, setShowDrawFarm] = useState(false);
  const [drawnFarmData, setDrawnFarmData] = useState(null);

  // State for dropdown menu
  const [dropdownOpen, setDropdownOpen] = useState(null); // null or farmId

  // State for specific feature modal
  const [featureModalOpen, setFeatureModalOpen] = useState(null); // null or feature name
  const [featureFarmId, setFeatureFarmId] = useState(null); // store selected farm_id for features
  const [featureClientId, setFeatureClientId] = useState(null); // store selected client_id for features
  const [featureFarmStatus, setFeatureFarmStatus] = useState(null); // store farm status for features
  const [featureFarmCategory, setFeatureFarmCategory] = useState(null); // store farm category for features
  const [featureFarmPlan, setFeatureFarmPlan] = useState(null); // store farm plan duration for features
  const [featureFarmUnlockDate, setFeatureFarmUnlockDate] = useState(null); // store farm unlock date for features

  const getSelectedFarmerId = (farmer = selectedFarmer) =>
    farmer?.user_id || farmer?.userId || farmer?.id;

  const getLoggedInMobileNumber = () => {
    const fallback = 
      user?.phone_number || 
      user?.phoneNumber || 
      user?.mobile_no || 
      user?.mobile || 
      user?.phone || 
      user?.username || 
      '';
    try {
      const storedAuth = localStorage.getItem('sat2farm_auth');
      if (!storedAuth) return fallback;
      const authData = JSON.parse(storedAuth);
      return (
        authData?.phone_number || 
        authData?.phoneNumber || 
        authData?.mobile_no || 
        authData?.mobile || 
        authData?.phone || 
        authData?.username || 
        authData?.user?.phone_number || 
        fallback
      );
    } catch {
      return fallback;
    }
  };

  const getAdminApiKey = () => {
    if (user?.admin_api_key) return user.admin_api_key;
    try {
      const storedAuth = localStorage.getItem('sat2farm_auth');
      if (!storedAuth) return null;
      const authData = JSON.parse(storedAuth);
      return authData?.admin_api_key || null;
    } catch {
      return null;
    }
  };

  const fetchAdminApiKey = async () => {
    const mobileNo = getLoggedInMobileNumber();
    if (!mobileNo) {
      toast.error('Login mobile number not found.');
      return null;
    }

    const adminKeyBaseUrl = import.meta.env.VITE_GET_ADMIN_KEY_API_URL;
    if (!adminKeyBaseUrl) {
      toast.error('Admin key API URL is missing in .env');
      return null;
    }

    try {
      const response = await fetch(
        `${adminKeyBaseUrl}?mobile_no=${encodeURIComponent(mobileNo)}`,
        { method: 'GET' }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      const apiKey =
        result?.api_key ||
        result?.admin_key ||
        result?.key ||
        result?.data?.api_key;

      if (!apiKey) {
        throw new Error('Admin API key not found in response');
      }

      try {
        const storedAuth = localStorage.getItem('sat2farm_auth');
        if (storedAuth) {
          const authData = JSON.parse(storedAuth);
          localStorage.setItem(
            'sat2farm_auth',
            JSON.stringify({ ...authData, admin_api_key: apiKey })
          );
        }
      } catch {
        // Ignore localStorage update errors
      }

      return apiKey;
    } catch (error) {
      console.error('Error fetching admin API key:', error);
      toast.error(`Failed to fetch admin API key: ${error.message}`);
      return null;
    }
  };

  const fetchFarmerDetailsList = async () => {
    const farmFilterBaseUrl = import.meta.env.VITE_FARM_FILTER_DETAILS_API_URL;
    if (!farmFilterBaseUrl) {
      toast.error('Farm filter details API URL is missing in .env');
      return;
    }

    const adminApiKey = getAdminApiKey() || (await fetchAdminApiKey());
    if (!adminApiKey) {
      return;
    }

    try {
      setFarmersListLoading(true);
      const apiUrl = `${farmFilterBaseUrl}?key=${encodeURIComponent(adminApiKey)}`;
      console.log('Fetching farmers from:', apiUrl);
      console.log('Admin key:', adminApiKey);

      const response = await fetch(apiUrl, { method: 'GET' });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('API Response:', result);

      // Handle both array response and object with data property
      const rawList = Array.isArray(result) ? result : (Array.isArray(result?.data) ? result.data : []);
      console.log('Raw farmers list:', rawList);

      const farmerMap = new Map();

      rawList.forEach((item) => {
        // Map API field names to expected field names
        const userId = item?.sub_admin_id || item?.user_id;
        if (!userId || farmerMap.has(userId)) return;

        farmerMap.set(userId, {
          id: userId,
          user_id: userId,
          name: item.full_name || item.user_name || '',
          phone: item.mobile_no || item.phone_number || '',
          registeredDate: item.reg_date || item.date_of_registration || '',
          user_key: item.sub_admin_api_key || item.user_key || ''
        });
      });

      const uniqueFarmers = Array.from(farmerMap.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
      );
      console.log('Final farmers list:', uniqueFarmers);
      setFarmersList(uniqueFarmers);
    } catch (error) {
      console.error('Error fetching farmer details list:', error);
      toast.error('Failed to fetch farmer details');
      setFarmersList([]);
    } finally {
      setFarmersListLoading(false);
    }
  };

  const fetchManagerDetailsList = async () => {
    const farmFilterBaseUrl = import.meta.env.VITE_FARM_FILTER_DETAILS_API_URL;
    if (!farmFilterBaseUrl) {
      toast.error('Farm filter details API URL is missing in .env');
      return;
    }

    const adminApiKey = getAdminApiKey() || (await fetchAdminApiKey());
    if (!adminApiKey) {
      return;
    }

    try {
      setManagersListLoading(true);
      const apiUrl = `${farmFilterBaseUrl}?key=${encodeURIComponent(adminApiKey)}`;
      console.log('Fetching managers from:', apiUrl);
      console.log('Admin key:', adminApiKey);

      const response = await fetch(apiUrl, { method: 'GET' });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('API Response:', result);

      // Handle both array response and object with data property
      const rawList = Array.isArray(result) ? result : (Array.isArray(result?.data) ? result.data : []);
      console.log('Raw managers list:', rawList);

      const managerMap = new Map();

      rawList.forEach((item) => {
        // Map API field names to expected field names
        const userId = item?.sub_admin_id || item?.user_id;
        if (!userId || managerMap.has(userId)) return;

        managerMap.set(userId, {
          id: userId,
          user_id: userId,
          name: item.full_name || item.user_name || '',
          phone: item.mobile_no || item.phone_number || '',
          registeredDate: item.reg_date || item.date_of_registration || '',
          user_key: item.sub_admin_api_key || item.user_key || ''
        });
      });

      const uniqueManagers = Array.from(managerMap.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
      );
      console.log('Final managers list:', uniqueManagers);
      setManagersList(uniqueManagers);
    } catch (error) {
      console.error('Error fetching manager details list:', error);
      toast.error('Failed to fetch manager details');
      setManagersList([]);
    } finally {
      setManagersListLoading(false);
    }
  };

  const fetchFarmersUnderManager = async (manager) => {
    const farmFilterBaseUrl = import.meta.env.VITE_FARM_FILTER_DETAILS_API_URL;
    if (!farmFilterBaseUrl) {
      toast.error('Farm filter details API URL is missing in .env');
      return;
    }

    // Use the selected manager's API key instead of admin API key
    const managerApiKey = manager.user_key;
    if (!managerApiKey) {
      toast.error('Manager API key is missing');
      return;
    }

    try {
      setFarmersListLoading(true);
      // Call the API with the manager's API key
      const apiUrl = `${farmFilterBaseUrl}?key=${encodeURIComponent(managerApiKey)}`;
      console.log('Fetching farmers from admininfo API:', apiUrl);
      console.log('Manager API key:', managerApiKey);
      console.log('Selected Manager:', manager);

      const response = await fetch(apiUrl, { method: 'GET' });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('API Response:', result);

      // Handle both array response and object with data property
      const rawList = Array.isArray(result) ? result : (Array.isArray(result?.data) ? result.data : []);
      console.log('Raw farmers list:', rawList);

      const farmerMap = new Map();

      rawList.forEach((item) => {
        // Map API field names to expected field names
        const userId = item?.sub_admin_id || item?.user_id;
        if (!userId || farmerMap.has(userId)) return;

        farmerMap.set(userId, {
          id: userId,
          user_id: userId,
          name: item.full_name || item.user_name || '',
          phone: item.mobile_no || item.phone_number || '',
          registeredDate: item.reg_date || item.date_of_registration || '',
          user_key: item.sub_admin_api_key || item.user_key || ''
        });
      });

      const uniqueFarmers = Array.from(farmerMap.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
      );
      console.log('Final farmers list:', uniqueFarmers);
      setFarmersList(uniqueFarmers);
    } catch (error) {
      console.error('Error fetching farmers:', error);
      toast.error('Failed to fetch farmers');
      setFarmersList([]);
    } finally {
      setFarmersListLoading(false);
    }
  };

  const fetchCropsList = async () => {
    setLoadingCrops(true);
    try {
      const response = await axios.get(
        import.meta.env.VITE_CROPS_API_URL
      );

      console.log("Crops API response:", response.data);

      // Your API returns a direct array
      if (Array.isArray(response.data)) {
        setCropsList(response.data);
      } else {
        console.error("Unexpected crops API response:", response.data);
        setCropsList([]);
      }

    } catch (error) {
      console.error("Error fetching crops:", error);
      setCropsList([]);
    } finally {
      setLoadingCrops(false);
    }
  };

  // Crop-to-variety mapping
  const cropVarietyMapping = {
    'Paddymedium': ['Mahaveer', 'Amrut', 'Shakthi', 'IR-64', 'CO-47', 'ADT-36', 'Tulsi', 'Roshi', 'Annada', 'Maibee', 'Govind', 'Dimroo', 'Saket-4', 'Narender-80', 'ASP 25L', 'Rasi', 'IR-20', 'IR-36', 'CO-43', 'CO-46', 'Lalat', 'Banglami', 'Rangadoria', 'CSR-10', 'Kasturi', 'KNM-1638', 'Panth-4', 'BPT-5204', 'ASP-25 L','SD20A','signia','Fedearroz 50'],
    'Paddy-Basmati': ['Rities', '1509', '1692', '1718', '1121', 'PB-7', '1847', '1885'],
    'Paddylong':['BPT-5204'],
    'Paddyshort':['Rasi','IR 20', 'IR 36', 'CO 43', 'CO 46', 'Lalat','I.R 64', 'Banglami', 'Rangadoria', 'CSR-10', 'Kasturi', 'Panth-4','RNR 15048','ASP 18','Others' ],
   
    'Date_Palm': ['Barhi', 'Deglet Nour', 'Medjool', 'Khuneji'],
    'Lettuce': ['Iceberg', 'Romaine'],
    'Panicum': ['Siambaza'],
    'Bamboo': ['Bambusa tulda']
  };

  const handleCropTypeChange = (selectedCrop) => {
    setCropType(selectedCrop);
    setVariety(''); // Reset variety when crop changes

    console.log('Selected crop:', selectedCrop);

    // Get varieties for the selected crop
    const varieties = cropVarietyMapping[selectedCrop] || [];

    console.log('Varieties found:', varieties);

    setVarietiesList(varieties);
  };

  // Auto-set crop to 'pasture' for pasture category
  useEffect(() => {
    if (selectedPolygonCategory?.toLowerCase() === 'pasture') {
      setCropType('pasture');
    }
  }, [selectedPolygonCategory]);

  const fetchFarmerApiKey = async (farmer) => {
    const farmerId = getSelectedFarmerId(farmer);
    if (!farmerId) {
      toast.error('Farmer ID is missing');
      return null;
    }

    const fetchKeyBaseUrl = import.meta.env.VITE_FETCH_FARMER_KEY_API_URL;
    if (!fetchKeyBaseUrl) {
      toast.error('Fetch farmer key API URL is missing in .env');
      return null;
    }

    try {
      setIsFetchingFarmerApiKey(true);
      const response = await fetch(
        `${fetchKeyBaseUrl}?user_id=${encodeURIComponent(farmerId)}`,
        { method: 'GET' }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      const apiKey =
        result?.api_key || result?.data?.api_key || result?.key || result?.data?.key;

      if (!apiKey) {
        throw new Error('Farmer API key not found in response');
      }

      setSelectedFarmerApiKey(apiKey);
      return apiKey;
    } catch (error) {
      console.error('Error fetching farmer API key:', error);
      toast.error(`Failed to fetch farmer API key: ${error.message}`);
      setSelectedFarmerApiKey('');
      return null;
    } finally {
      setIsFetchingFarmerApiKey(false);
    }
  };

  const openAddFarmModal = () => {
    setShowAddFarmModal(true);
    setAddFarmModalStep(0);
    setSelectedPolygonCategory('');
    setSelectedUploadMethod('');
    fetchCropsList();
    setUploadedFile(null);
    setSelectedFarmer(null);
    setFarmerSearchQuery('');
    setSelectedFarmerApiKey('');
    setShowDrawFarm(false);
    setDrawnFarmData(null);
  };

  const registerNewFarmer = async () => {
    if (!newFarmer.firstName.trim()) {
      toast.error('Please enter first name');
      return;
    }
    if (!newFarmer.lastName.trim()) {
      toast.error('Please enter last name');
      return;
    }
    if (!newFarmer.phoneNumber.trim()) {
      toast.error('Please enter phone number');
      return;
    }

    try {
      setIsRegisteringFarmer(true);

      const apiUrl = 'https://api.sat2farm.com/user_registration/register';
      const params = new URLSearchParams({
        fName: newFarmer.firstName,
        lName: newFarmer.lastName,
        pNumber: newFarmer.phoneNumber,
        acc_id: '1000',
        category: 'Farmer',
        referal_code: '96391'
      });

      console.log('Registration URL:', `${apiUrl}?${params}`);

      const response = await fetch(`${apiUrl}?${params}`, { method: 'GET' });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('API Response:', result);

      // Check if user is already registered
      if (result?.Message === 'User already registered' || result?.message === 'User already registered') {
        toast.error('User already registered');
        // Refresh the page to update the farmer list
        setTimeout(() => window.location.reload(), 1000);
        return;
      }

      // Check for various possible success indicators
      if (result && (result.success === true || result.status === 'success' || result.message?.toLowerCase().includes('success') || result.user_id || result.id || result.data?.user_id || result.data?.id || result['Client ID'])) {
        toast.success('Farmer registered successfully!');

        // Extract farmer ID and user_key from response
        const farmerId = result.user_id || result.id || result.data?.user_id || result.data?.id || result['Client ID'];
        const userKey = result.User_key || result.user_key || result.data?.user_key || '';

        // Create farmer object with the registered data
        const newFarmerObj = {
          id: farmerId,
          user_id: farmerId,
          name: `${newFarmer.firstName} ${newFarmer.lastName}`,
          phone: newFarmer.phoneNumber,
          email: newFarmer.email,
          registeredDate: new Date().toISOString().split('T')[0],
          user_key: userKey
        };

        // Reset form
        setNewFarmer({
          firstName: '',
          lastName: '',
          phoneNumber: '',
          email: ''
        });
        setShowNewFarmerForm(false);

        // Refresh the farmer list
        await fetchFarmerDetailsList();

        // Add the newly registered farmer to the list if not already present
        setFarmersList(prevFarmers => {
          const farmerExists = prevFarmers.some(f => f.id === farmerId);
          if (!farmerExists) {
            return [...prevFarmers, newFarmerObj].sort((a, b) => a.name.localeCompare(b.name));
          }
          return prevFarmers;
        });

        // Show the farmer list
        setAddFarmModalStep(0);
      } else {
        console.log('Registration check failed. Result:', result);
        throw new Error(result?.Message || result?.message || result?.error || 'Registration failed');
      }
    } catch (error) {
      console.error('Error registering farmer:', error);
      toast.error(`Failed to register farmer: ${error.message}`);
    } finally {
      setIsRegisteringFarmer(false);
    }
  };

  const handleDrawFarmSubmit = async (farmData) => {
    console.log('handleDrawFarmSubmit called with farmData:', farmData);
    setDrawnFarmData(farmData);
    setShowDrawFarm(false);
    // Auto-fill form with drawn data
    setFarmName(farmData.name);
    setCropType(farmData.cropType);
    setVariety(farmData.variety || '');
    setSowingDate(farmData.sowingDate || '');
    setIrrigation(farmData.irrigation || '');
    // Set polygon category from DrawFarm
    setSelectedPolygonCategory(farmData.polygonCategory || 'Farm');
    // Convert coordinates from GeoJSON to the format needed
    let coordinatesPayload = '';
    if (farmData.geojson && farmData.geojson.geometry && farmData.geojson.geometry.coordinates) {
      const isTerraceGarden = farmData.polygonCategory?.toLowerCase() === 'terrace garden' || farmData.polygonCategory?.toLowerCase() === 'garden';
      const geometryType = farmData.geojson.geometry.type;

      console.log('GeoJSON geometry type:', geometryType);
      console.log('GeoJSON coordinates:', farmData.geojson.geometry.coordinates);

      if (geometryType === 'Point') {
        // Single point (marker) - format is [lng, lat]
        const coords = farmData.geojson.geometry.coordinates;
        const validCoord = [Number(coords[0]), Number(coords[1])];
        if (!isNaN(validCoord[0]) && !isNaN(validCoord[1])) {
          const payload = JSON.stringify([validCoord]); // Single point as [[lng, lat]]
          setExtractedCoordinates(payload);
          coordinatesPayload = payload;
          console.log('Set extracted coordinates (Point):', payload);
        } else {
          console.error('Invalid point coordinates:', coords);
          toast.error('Invalid coordinates. Please select a valid point.');
          return;
        }
      } else if (geometryType === 'Polygon') {
        // Polygon - format is [[[lng, lat], ...]]
        const coords = farmData.geojson.geometry.coordinates[0]; // Polygon coordinates array

        // Ensure coordinates are in [lng, lat] format and valid
        const validCoords = coords
          .filter(coord => Array.isArray(coord) && coord.length >= 2)
          .map(coord => [Number(coord[0]), Number(coord[1])])
          .filter(coord => !isNaN(coord[0]) && !isNaN(coord[1]));

        console.log('Valid coordinates:', validCoords);
        console.log('Valid coordinates count:', validCoords.length);

        if (isTerraceGarden) {
          // Terrace garden requires only 1 point
          if (validCoords.length >= 1) {
            const payload = JSON.stringify([validCoords[0]]); // Single point as [[lng, lat]]
            setExtractedCoordinates(payload);
            coordinatesPayload = payload;
            console.log('Set extracted coordinates (single point):', payload);
          } else {
            console.error('Not enough valid coordinates for terrace garden:', validCoords.length);
            toast.error('Not enough valid coordinates. Please select at least 1 point.');
            return;
          }
        } else {
          // Other categories require at least 3 points for a valid polygon
          if (validCoords.length >= 3) {
            const payload = JSON.stringify(validCoords);
            setExtractedCoordinates(payload);
            coordinatesPayload = payload;
            console.log('Set extracted coordinates:', payload);
          } else {
            console.error('Not enough valid coordinates:', validCoords.length);
            toast.error('Not enough valid coordinates. Please draw a valid polygon.');
            return;
          }
        }
      } else {
        console.error('Unknown geometry type:', geometryType);
        toast.error('Unknown geometry type. Please draw a valid shape.');
        return;
      }
    } else {
      console.error('No geojson coordinates in farmData');
      toast.error('No valid coordinates found in drawn farm data.');
      return;
    }

    // If farmer is already selected, auto-submit the farm with direct data
    if (selectedFarmer && selectedFarmerApiKey) {
      await handleAddFarmSubmit(coordinatesPayload, farmData.name, farmData.cropType, farmData.variety, farmData.sowingDate, farmData.irrigation, farmData.polygonCategory);
    } else {
      // Otherwise, fetch farmers and go to farmer selection step
      fetchFarmerDetailsList();
      setAddFarmModalStep(0);
    }
  };

  const formatSowingDate = (dateValue) => {
    if (!dateValue) return '';
    const [year, month, day] = dateValue.split('-');
    if (!year || !month || !day) return dateValue;
    return `${day}-${month}-${year}`;
  };

  const toCoordinatePayload = (pairs, isSinglePoint = false) => {
    if (!Array.isArray(pairs) || pairs.length < 1) return '';
    const cleaned = pairs
      .filter((pair) => Array.isArray(pair) && pair.length >= 2)
      .map(([lng, lat]) => [Number(lng), Number(lat)])
      .filter(([lng, lat]) => !Number.isNaN(lng) && !Number.isNaN(lat));

    // For single point (terrace garden), accept 1 coordinate
    if (isSinglePoint) {
      return cleaned.length >= 1 ? JSON.stringify(cleaned) : '';
    }
    // For polygon, require at least 3 coordinates
    return cleaned.length >= 3 ? JSON.stringify(cleaned) : '';
  };

  const parseKmlCoordinatePairs = (rawCoordinateText) => {
    if (!rawCoordinateText) return [];
    return rawCoordinateText
      .trim()
      .split(/\s+/)
      .map((tuple) => tuple.split(','))
      .filter((parts) => parts.length >= 2)
      .map(([lng, lat]) => [Number(lng), Number(lat)])
      .filter(([lng, lat]) => !Number.isNaN(lng) && !Number.isNaN(lat));
  };

  
const parseCsvCoordinatePairs = (content) => {
  const lines = content
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const pairs = [];

  for (const line of lines) {
    const parts = line.split(',').map((part) => part.trim());

    if (parts.length < 2) continue;

    let lng, lat;

    // CSV with point_order, longitude, latitude
    if (parts.length >= 3) {
      lng = Number(parts[1]);
      lat = Number(parts[2]);
    } else {
      // CSV with longitude, latitude
      lng = Number(parts[0]);
      lat = Number(parts[1]);
    }

    // Skip headers and invalid coordinates
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
      continue;
    }

    // Validate longitude and latitude ranges
    if (
      lng < -180 || lng > 180 ||
      lat < -90 || lat > 90
    ) {
      console.error('Invalid coordinate:', lng, lat);
      continue;
    }

    // Always maintain [longitude, latitude]
    pairs.push([lng, lat]);
  }

  return pairs;
};


  const buildCoordinatesPayload = (coordinateText, polygonCategory) => {
    if (!coordinateText) return '';

    let kmlPairs = [];

    try {
      const parsed = JSON.parse(coordinateText);
      kmlPairs = parsed;
    } catch {
      // Not JSON; fallback to KML string parsing.
      kmlPairs = parseKmlCoordinatePairs(coordinateText);
    }
    
    // For garden/terrace garden, return only the first coordinate point as JSON array [[lng,lat]]
    if (polygonCategory &&
      (polygonCategory.toLowerCase() === 'terrace garden' || polygonCategory.toLowerCase() === 'garden')) {
      if (Array.isArray(kmlPairs) && kmlPairs.length > 0) {
        const [lng, lat] = kmlPairs[0];
        console.log('Terrace garden - using single point:', lng, lat);
        // Return single point as JSON array: "[[longitude,latitude]]"
        return JSON.stringify([[lng, lat]]);
      }
      return '';
    }
    
    // For other categories, return normal polygon payload
    const payload = toCoordinatePayload(kmlPairs);
    return payload || '';
  };

  const handleAddFarmSubmit = async (directCoordinates = null, directName = null, directCropType = null, directVariety = null, directSowingDate = null, directIrrigation = null, directPolygonCategory = null) => {
    const farmerId = getSelectedFarmerId();
    if (!farmerId) {
      toast.error('Please select a farmer');
      return;
    }

    const addFarmBaseUrl = import.meta.env.VITE_ADD_FARM_API_URL;
    if (!addFarmBaseUrl) {
      toast.error('Add farm API URL is missing in .env');
      return;
    }

    // Use direct values if provided, otherwise use state
    const coordsToUse = directCoordinates || extractedCoordinates;
    const nameToUse = directName || farmName;
    const cropTypeToUse = directCropType || cropType;
    const varietyToUse = directVariety || variety;
    const sowingDateToUse = directSowingDate || sowingDate;
    const irrigationToUse = directIrrigation || irrigation;
    const polygonCategoryToUse = directPolygonCategory || selectedPolygonCategory;

    console.log('extractedCoordinates:', extractedCoordinates);
    console.log('directCoordinates:', directCoordinates);
    console.log('coordsToUse:', coordsToUse);
    console.log('selectedPolygonCategory:', selectedPolygonCategory);
    console.log('polygonCategoryToUse:', polygonCategoryToUse);
    console.log('nameToUse:', nameToUse);
    console.log('cropTypeToUse:', cropTypeToUse);

    // For CSV/KML upload, coordsToUse is already a JSON string payload, use it directly
    let coordinatesPayload;
    if (coordsToUse && typeof coordsToUse === 'string') {
      try {
        const parsed = JSON.parse(coordsToUse);
        if (Array.isArray(parsed) && parsed.length > 0) {
          coordinatesPayload = coordsToUse;
          console.log('Using coordinates as-is (already JSON):', coordinatesPayload);
        } else {
          console.error('Invalid coordinates format:', parsed);
          toast.error('Invalid coordinates. Please upload a valid file.');
          return;
        }
      } catch (e) {
        console.error('Failed to parse coordinates:', e);
        toast.error('Invalid coordinates. Please upload a valid file.');
        return;
      }
    } else {
      coordinatesPayload = buildCoordinatesPayload(coordsToUse, polygonCategoryToUse);
    }

    console.log('coordinatesPayload:', coordinatesPayload);
    if (!coordinatesPayload) {
      toast.error('Invalid coordinates. Please upload a valid file.');
      return;
    }

    const farmerApiKey =
      selectedFarmerApiKey || (await fetchFarmerApiKey(selectedFarmer));
    if (!farmerApiKey) {
      return;
    }

    try {
      setIsAddFarmSubmitting(true);
      toast.loading('Adding farm, please wait...');

      const isTerraceGarden =
        polygonCategoryToUse.toLowerCase() === 'terrace garden' ||
        polygonCategoryToUse.toLowerCase() === 'garden';

      let result;

      if (isTerraceGarden) {
        // Terrace garden uses single point with 'coordinates' parameter
        const queryParams = new URLSearchParams({
          name: nameToUse,
          coordinates: coordinatesPayload,
          category: 'garden',
          croptype: cropTypeToUse,
          sowingdate: formatSowingDate(sowingDateToUse),
          crop_variety: varietyToUse || '',
          irrigation_type: irrigationToUse || 'irrigated',
          api_key: farmerApiKey
        });

        const apiUrl = `${addFarmBaseUrl}?${queryParams.toString()}`;
        console.log('Adding terrace garden:', apiUrl);

        const response = await fetch(apiUrl, { method: 'GET' });
        result = await response.json();
        console.log('Terrace garden add response:', result);

        if (result?.status && String(result.status).toLowerCase() === 'failed') {
          throw new Error(result?.message || 'Failed to add terrace garden');
        }

        toast.dismiss();
        toast.success(`${polygonCategoryToUse} added successfully!`);

      } else {
        // All other categories use full polygon with 'coordinates' parameter
        const categoryMap = {
          'farm': 'farm',
          'aquaculture': 'tank',
          'polyhouse': 'polyhouse'
        };

        const normalizedCategory = polygonCategoryToUse.toLowerCase().replace(/\s+/g, '_');
        const apiCategory = categoryMap[normalizedCategory] || normalizedCategory;

        const queryParams = new URLSearchParams({
          name: nameToUse,
          coordinates: coordinatesPayload,
          category: apiCategory,
          api_key: farmerApiKey
        });

        // Only include crop-related fields if not aquaculture
        if (polygonCategoryToUse.toLowerCase() !== 'aquaculture') {
          queryParams.append('croptype', cropTypeToUse);
          queryParams.append('sowingdate', formatSowingDate(sowingDateToUse));
          queryParams.append('crop_variety', varietyToUse || '');
        }

        // Add irrigation_type parameter
        queryParams.append('irrigation_type', irrigationToUse || 'irrigated');

        const apiUrl = `${addFarmBaseUrl}?${queryParams.toString()}`;
        console.log('Adding farm:', apiUrl);

        const response = await fetch(apiUrl, { method: 'GET' });
        result = await response.json();
        console.log('Farm add response:', result);

        if (result?.status && String(result.status).toLowerCase() === 'failed') {
          throw new Error(result?.message || 'Failed to add farm');
        }

        toast.dismiss();
        toast.success(`${polygonCategoryToUse} farm added successfully!`);
      }

      console.log('Farm add API response:', result);
      setShowAddFarmModal(false);
      setShowDrawFarm(false);
      setDrawnFarmData(null);
      setAddFarmModalStep(0);
      setSelectedPolygonCategory('');
      setSelectedUploadMethod('');
      setUploadedFile(null);
      setFarmName('');
      setCropType('');
      setVariety('');
      setSowingDate('');
      setIrrigation('');
      setExtractedCoordinates('');
      setSelectedFarmer(null);
      setFarmerSearchQuery('');
      setSelectedFarmerApiKey('');

      // Refresh farm list based on role
      if (currentRole === 'ops' || currentRole === 'sales') {
        fetchOpsRecentFarms();
      } else if (currentRole === 'client' || currentRole === 'manager' || currentRole === 'partner') {
        if (selectedView === 'added') {
          fetchRecentFarms();
        } else {
          fetchExpiringFarms();
        }
      }
    } catch (error) {
      console.error('Error adding farm:', error);
      toast.dismiss();
      toast.error(`Failed to add farm: ${error.message}`);
    } finally {
      setIsAddFarmSubmitting(false);
    }
  };

  // Function to parse KML file and extract coordinates
  const parseKMLFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = String(e.target.result || '');
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(content, 'text/xml');
      
      // Try to find coordinates in different possible locations
      const coordinatesElements = xmlDoc.getElementsByTagName('coordinates');
      if (coordinatesElements.length > 0) {
        const coordinates = coordinatesElements[0].textContent.trim();
        const pairs = parseKmlCoordinatePairs(coordinates);
        
        // Check if this is for terrace garden (single point)
        const isTerraceGarden = selectedPolygonCategory &&
          (selectedPolygonCategory.toLowerCase() === 'terrace garden' ||
           selectedPolygonCategory.toLowerCase() === 'garden');
        
        const payload = toCoordinatePayload(pairs, isTerraceGarden);

        if (payload) {
          setExtractedCoordinates(payload);
          console.log('Extracted coordinates:', payload);
        } else {
          setExtractedCoordinates('');
          toast.error('No valid coordinates found in KML file');
        }
      } else {
        setExtractedCoordinates('');
        toast.error('No coordinates found in KML file');
      }
    };
    reader.onerror = () => {
      toast.error('Error reading KML file');
    };
    reader.readAsText(file);
  };

  // Function to parse CSV file and extract coordinates
  const parseCSVFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = String(e.target.result || '');
      console.log('CSV content:', content);

      const pairs = parseCsvCoordinatePairs(content);
      console.log('Parsed coordinate pairs:', pairs);

      // Check if this is for terrace garden (single point)
      const isTerraceGarden = selectedPolygonCategory &&
        (selectedPolygonCategory.toLowerCase() === 'terrace garden' ||
         selectedPolygonCategory.toLowerCase() === 'garden');

      const payload = toCoordinatePayload(pairs, isTerraceGarden);
      console.log('CSV payload:', payload);

      if (payload) {
        setExtractedCoordinates(payload);
        console.log('Extracted coordinates from CSV:', payload);
      } else {
        setExtractedCoordinates('');
        toast.error('No valid coordinates found in CSV file');
      }
    };
    reader.onerror = () => {
      toast.error('Error reading CSV file');
    };
    reader.readAsText(file);
  };

  // Helper to extract farmer details (handles root farmer_name and nested farmer_details object)
  const extractFarmerDetails = (farm) => {
    if (!farm) return undefined;

    let detailsObj = farm.farmer_details;
    if (typeof detailsObj === 'string' && detailsObj.trim().startsWith('{')) {
      try {
        detailsObj = JSON.parse(detailsObj);
      } catch (e) {
        // Keep as string if parsing fails
      }
    }

    const name = (typeof farm.farmer_name === 'string' && farm.farmer_name.trim()) 
      || (typeof farm.farmerName === 'string' && farm.farmerName.trim()) 
      || (typeof farm.farmer === 'string' && farm.farmer.trim())
      || (typeof detailsObj === 'object' && typeof detailsObj?.farmer_name === 'string' && detailsObj.farmer_name.trim())
      || (typeof detailsObj === 'object' && typeof detailsObj?.farmerName === 'string' && detailsObj.farmerName.trim())
      || (typeof detailsObj === 'object' && typeof detailsObj?.name === 'string' && detailsObj.name.trim())
      || (typeof detailsObj === 'object' && typeof detailsObj?.farmer === 'string' && detailsObj.farmer.trim())
      || '';

    const phone = (typeof detailsObj === 'object' && (detailsObj?.phone_number || detailsObj?.phoneNumber || detailsObj?.mobile || detailsObj?.mobile_no || detailsObj?.phone))
      || farm.phone_number
      || farm.phoneNumber
      || farm.mobile_no
      || farm.mobile
      || '';

    if (name || phone) {
      return {
        farmer_name: name,
        phone_number: String(phone || '').trim()
      };
    }

    return typeof farm.farmer_details === 'string' ? farm.farmer_details : undefined;
  };

  // Function to fetch top 50 recently added farms
  const fetchRecentFarms = async () => {
    // Fetch for client, manager, ops, sales, and partner roles
    if (currentRole !== 'client' && currentRole !== 'manager' && currentRole !== 'ops' && currentRole !== 'sales' && currentRole !== 'partner') {
      return;
    }

    setRecentFarmsLoading(true);
    setRecentFarmsError('');

    try {
      // Get user mobile number from login storage
      const storedAuth = localStorage.getItem('sat2farm_auth');
      let userMobileNumber = null;
      let authToken = null;
      
      if (storedAuth) {
        try {
          const authData = JSON.parse(storedAuth);
          userMobileNumber = authData.phone_number;
          authToken = authData.token || authData.jwt;
        } catch (e) {
          console.error('Error parsing auth data:', e);
        }
      }
      
      if (!userMobileNumber) {
        setRecentFarmsError('User mobile number not found. Please login again.');
        return;
      }

      // Check if original user role is partner to use partner API
      const originalRole = user?.role || user?.user_role || '';
      const isPartner = originalRole.toLowerCase() === 'partner';

      // Call appropriate API based on role
      let apiUrl;
      if (isPartner) {
        apiUrl = import.meta.env.VITE_FETCH_50_FARMS_PARTNER_API_URL + `?phone_number=${userMobileNumber}`;
      } else {
        apiUrl = import.meta.env.VITE_FETCH_50_FARMS_API_URL + `?mobile_no=${userMobileNumber}`;
      }
      console.log('Fetching top 50 farms:', apiUrl);
      
      // Prepare headers - only add Authorization if token exists to avoid CORS issues
      const headers = {
        'Content-Type': 'application/json'
      };
      
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: headers
      });
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('API endpoint not found. Please check the API URL configuration.');
        } else if (response.status === 500) {
          throw new Error('Server error occurred. Please try again later or contact support.');
        } else if (response.status === 401) {
          throw new Error('Unauthorized access. Please login again.');
        } else if (response.status === 403) {
          throw new Error('Access forbidden. You do not have permission to access this resource.');
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }
      
      const data = await response.json();
      console.log('Top 50 farms API response:', data);
      
      // Handle different response structures
      let farmsArray = null;
      if (data && (data.status === "Success" || data.status?.toLowerCase() === "success" || data.data) && Array.isArray(data.data)) {
        farmsArray = data.data;
      } else if (Array.isArray(data)) {
        farmsArray = data;
      }

      if (farmsArray && farmsArray.length > 0) {
        // Format the API response data to match the expected structure
        const formattedFarms = farmsArray.map((farm, index) => ({
          farmId: farm.farm_id || farm.farmId || `FARM${String(index + 1).padStart(5, '0')}`,
          farmName: farm.farm_name || farm.farmName || 'Unknown Farm',
          region: farm.state || farm.region || 'Unknown Region',
          area: farm.area !== undefined && farm.area !== null ? `${farm.area} acre` : 'N/A',
          createdTime: farm.created_time || farm.createdTime || farm.added_time || 'N/A',
          expiryTime: farm.expiry_time || farm.expiry || farm.expiry_date || 'N/A',
          status: farm.farm_status || 'N/A',
          plan: farm.plan || 'N/A',
          adminName: isPartner ? (farm.admin_name || farm.adminName || farm.adminname || 'N/A') : undefined,
          clientId: isPartner ? (farm.farmer_client_id || farm.client_id || farm.clientId || undefined) : (farm.client_id || farm.clientId || undefined),
          farmerDetails: extractFarmerDetails(farm)
        }));
        
        setRecentFarms(formattedFarms);
        console.log(`Successfully loaded ${formattedFarms.length} farms`);
      } else if (data && data.count === 0) {
        // Handle case when API returns count: 0 - don't set error, just empty array
        setRecentFarms([]);
      } else {
        console.log('API response structure:', data);
        setRecentFarmsError('No farms data received from server');
      }
    } catch (error) {
      console.error('Error fetching recent farms:', error);
      setRecentFarmsError('Failed to fetch recent farms');
    } finally {
      setRecentFarmsLoading(false);
    }
  };

  // Function to fetch top 50 recently added farms for ops role
  const fetchOpsRecentFarms = async () => {
    // Only fetch for ops role
    if (currentRole !== 'ops') {
      return;
    }

    setOpsRecentFarmsLoading(true);
    setOpsRecentFarmsError('');

    try {
      const apiUrl = import.meta.env.VITE_OPS_RECENT_FARMS_API_URL;
      console.log('Fetching ops recent farms:', apiUrl);
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('API endpoint not found. Please check the API URL configuration.');
        } else if (response.status === 500) {
          throw new Error('Server error occurred. Please try again later or contact support.');
        } else if (response.status === 401) {
          throw new Error('Unauthorized access. Please login again.');
        } else if (response.status === 403) {
          throw new Error('Access forbidden. You do not have permission to access this resource.');
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }
      
      const data = await response.json();
      console.log('Ops recent farms API response:', data);
      
      if (data && Array.isArray(data)) {
        // Format the API response data to match the expected structure
        const formattedFarms = data.map((farm, index) => ({
          farmId: farm.farm_id || farm.farmId || `FARM${String(index + 1).padStart(5, '0')}`,
          farmName: farm.farm_name || farm.farmName || 'Unknown Farm',
          region: farm.state || farm.region || 'Unknown Region',
          area: farm.area !== undefined && farm.area !== null ? `${farm.area} acre` : 'N/A',
          createdTime: farm.created_time || farm.createdTime || farm.added_time || 'N/A',
          plan: farm.plan || 'N/A',
          clientId: farm.farmer_client_id || farm.client_id || farm.clientId || farm.user_id || farm.userId || undefined,
          status: farm.farm_status || farm.status || farm.lockstatus || 'N/A',
          farmerDetails: extractFarmerDetails(farm)
        }));

        setOpsRecentFarms(formattedFarms);
        console.log(`Successfully loaded ${formattedFarms.length} ops farms`);
      } else if (data && (data.status === "Success" || data.status?.toLowerCase() === "success" || data.data) && Array.isArray(data.data)) {
        // Handle if API returns data in {status: "Success", data: [...]} format
        const formattedFarms = data.data.map((farm, index) => ({
          farmId: farm.farm_id || farm.farmId || `FARM${String(index + 1).padStart(5, '0')}`,
          farmName: farm.farm_name || farm.farmName || 'Unknown Farm',
          region: farm.state || farm.region || 'Unknown Region',
          area: farm.area !== undefined && farm.area !== null ? `${farm.area} acre` : 'N/A',
          createdTime: farm.created_time || farm.createdTime || farm.added_time || 'N/A',
          plan: farm.plan || 'N/A',
          clientId: farm.farmer_client_id || farm.client_id || farm.clientId || farm.user_id || farm.userId || undefined,
          status: farm.farm_status || farm.status || farm.lockstatus || 'N/A',
          farmerDetails: extractFarmerDetails(farm)
        }));
        
        setOpsRecentFarms(formattedFarms);
        console.log(`Successfully loaded ${formattedFarms.length} ops farms`);
      } else {
        console.log('API response structure:', data);
        setOpsRecentFarmsError('No farms data received from server');
      }
    } catch (error) {
      console.error('Error fetching ops recent farms:', error);
      setOpsRecentFarmsError('Failed to fetch recent farms');
    } finally {
      setOpsRecentFarmsLoading(false);
    }
  };

  // Function to fetch top 50 expiring farms
  const fetchExpiringFarms = async () => {
    // Only fetch for client, manager, and partner roles
    if (currentRole !== 'client' && currentRole !== 'manager' && currentRole !== 'partner') {
      return;
    }

    setExpiringFarmsLoading(true);
    setExpiringFarmsError('');

    try {
      // Get user mobile number from login storage
      const storedAuth = localStorage.getItem('sat2farm_auth');
      let userMobileNumber = null;
      let authToken = null;

      if (storedAuth) {
        try {
          const authData = JSON.parse(storedAuth);
          userMobileNumber = authData.phone_number;
          authToken = authData.token || authData.jwt;
        } catch (e) {
          console.error('Error parsing auth data:', e);
        }
      }

      if (!userMobileNumber) {
        setExpiringFarmsError('User mobile number not found. Please login again.');
        return;
      }

      // Check if original user role is partner to use partner API
      const originalRole = user?.role || user?.user_role || '';
      const isPartner = originalRole.toLowerCase() === 'partner';

      // Call appropriate API based on role
      let apiUrl;
      if (isPartner) {
        apiUrl = import.meta.env.VITE_EXPIRING_FARMS_PARTNER_API_URL + `?phone_number=${userMobileNumber}`;
      } else {
        apiUrl = import.meta.env.VITE_EXPIRING_FARMS_API_URL + `?mobile_no=${userMobileNumber}`;
      }
      console.log('Fetching expiring farms:', apiUrl);
      
      // Prepare headers - only add Authorization if token exists to avoid CORS issues
      const headers = {
        'Content-Type': 'application/json'
      };
      
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: headers
      });
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('API endpoint not found. Please check the API URL configuration.');
        } else if (response.status === 500) {
          throw new Error('Server error occurred. Please try again later or contact support.');
        } else if (response.status === 401) {
          throw new Error('Unauthorized access. Please login again.');
        } else if (response.status === 403) {
          throw new Error('Access forbidden. You do not have permission to access this resource.');
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }
      
      const data = await response.json();
      console.log('Expiring farms API response:', data);
      
      if (data && (data.status === "Success" || data.status?.toLowerCase() === "success" || data.data) && Array.isArray(data.data)) {
        // Format the API response data to match the expected structure
        const formattedFarms = data.data.map((farm, index) => ({
          farmId: farm.farm_id || `FARM${String(index + 1).padStart(5, '0')}`,
          farmName: farm.farm_name || 'Unknown Farm',
          region: farm.state || 'Unknown Region',
          area: farm.area ? `${farm.area} acre` : 'N/A',
          createdTime: farm.created_time || 'N/A',
          expiryTime: farm.date_of_expiry || 'N/A',
          status: farm.farm_status || 'N/A',
          plan: farm.plan || 'N/A',
          adminName: isPartner ? (farm.admin_name || farm.adminName || farm.adminname || 'N/A') : undefined,
          clientId: isPartner ? (farm.farmer_client_id || farm.client_id || farm.clientId || undefined) : (farm.client_id || farm.clientId || undefined),
          farmerDetails: extractFarmerDetails(farm)
        }));
        
        setExpiringFarms(formattedFarms);
        console.log(`Successfully loaded ${formattedFarms.length} expiring farms`);
      } else {
        console.log('API response structure:', data);
        setExpiringFarmsError('No expiring farms data received from server');
      }
    } catch (error) {
      console.error('Error fetching expiring farms:', error);
      setExpiringFarmsError('Failed to fetch expiring farms');
    } finally {
      setExpiringFarmsLoading(false);
    }
  };

  // Function to download recent farms as CSV
  const handleDownloadRecentFarms = async () => {
    try {
      // Get user mobile number from login storage
      const storedAuth = localStorage.getItem('sat2farm_auth');
      let userMobileNumber = null;

      if (storedAuth) {
        try {
          const authData = JSON.parse(storedAuth);
          userMobileNumber = authData.phone_number;
        } catch (e) {
          console.error('Error parsing auth data:', e);
        }
      }

      if (!userMobileNumber) {
        toast.error('User mobile number not found. Please login again.');
        return;
      }

      // Check if user is partner (super admin) or manager
      const originalRole = user?.role || user?.user_role || '';
      const isPartner = originalRole.toLowerCase() === 'partner';
      
      // Select appropriate API based on role
      let apiUrl;
      if (isPartner) {
        apiUrl = import.meta.env.VITE_FETCH_50_FARMS_PARTNER_API_URL;
      } else {
        apiUrl = import.meta.env.VITE_FETCH_50_FARMS_API_URL;
      }

      if (!apiUrl) {
        toast.error('Download API URL not configured');
        return;
      }

      // Build URL with download parameter
      const paramKey = isPartner ? 'phone_number' : 'mobile_no';
      const downloadUrl = `${apiUrl}?${paramKey}=${userMobileNumber}&download=1`;

      toast.loading('Downloading farms...', { id: 'download-farms' });

      // Fetch the CSV file
      const response = await fetch(downloadUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Get the blob from response
      const blob = await response.blob();
      
      // Create download link
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `${selectedView}_farms_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('Farms downloaded successfully', { id: 'download-farms' });
    } catch (error) {
      console.error('Error downloading farms:', error);
      toast.error('Failed to download farms', { id: 'download-farms' });
    }
  };

  // Function to fetch acreages data
  const fetchAcreages = async () => {
    setAcreageLoading(true);
    setAcreageError('');
    
    try {
      const userMobileNumber = getLoggedInMobileNumber();
      if (!userMobileNumber) {
        console.error('User mobile number not found');
        setAcreageError('User mobile number not found in session.');
        return;
      }

      let cleanMobile = String(userMobileNumber).trim();
      if (cleanMobile.startsWith('+91')) cleanMobile = cleanMobile.slice(3);
      else if (cleanMobile.startsWith('+')) cleanMobile = cleanMobile.slice(1);

      // Call API to fetch available area
      const baseAreaUrl = import.meta.env.VITE_AVAILABLE_AREA_API_URL;
      let apiUrl = `${baseAreaUrl}?mobile_no=${encodeURIComponent(cleanMobile)}`;
      console.log('Fetching acreages:', apiUrl);
      
      let response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        console.error('Failed to fetch acreages:', response.status);
        setAcreageError(`Server responded with status ${response.status}`);
        return;
      }
      
      let data = await response.json();
      console.log('Acreages API response:', data);

      // If failed and number had 91 prefix, try stripping it
      if ((data.status === 'Failure' || data.status === 'failed') && cleanMobile.startsWith('91') && cleanMobile.length > 10) {
        const retryMobile = cleanMobile.slice(2);
        const retryUrl = `${baseAreaUrl}?mobile_no=${encodeURIComponent(retryMobile)}`;
        const retryResp = await fetch(retryUrl, { method: 'GET', headers: { 'Content-Type': 'application/json' } });
        if (retryResp.ok) {
          const retryData = await retryResp.json();
          if (retryData && (retryData.status === 'Success' || retryData.status === 'success')) {
            data = retryData;
          }
        }
      }
      
      if (data && (data.status === "Success" || data.status === "success") && data.data) {
        setAcreageError('');
        // Handle new API response structure with plan-specific data
        if (data.data['1_month'] || data.data['6_month'] || data.data['12_month']) {
          setPlanAcreages({
            '1 month': {
              total: Number(data.data['1_month']?.total_area || 0),
              used: Number(data.data['1_month']?.used_area || 0),
              available: Number(data.data['1_month']?.available_area || 0)
            },
            '6 months': {
              total: Number(data.data['6_month']?.total_area || 0),
              used: Number(data.data['6_month']?.used_area || 0),
              available: Number(data.data['6_month']?.available_area || 0)
            },
            '12 months': {
              total: Number(data.data['12_month']?.total_area || 0),
              used: Number(data.data['12_month']?.used_area || 0),
              available: Number(data.data['12_month']?.available_area || 0)
            }
          });
          
        } else {
          // Handle old API response structure for backward compatibility
        }
      } else {
        setAcreageError(data?.message || 'Failed to fetch acreage plans from server');
      }
    } catch (error) {
      console.error('Error fetching acreages:', error);
      setAcreageError('Unable to connect to acreage server. Please try again.');
    } finally {
      setAcreageLoading(false);
    }
  };

  // Function to fetch superadmin area data for partner role
  const fetchSuperadminArea = async () => {
    setAcreageLoading(true);
    setAcreageError('');
    
    try {
      const userMobileNumber = getLoggedInMobileNumber();
      if (!userMobileNumber) {
        console.error('User mobile number not found');
        setAcreageError('User mobile number not found in session.');
        return;
      }

      let cleanMobile = String(userMobileNumber).trim();
      if (cleanMobile.startsWith('+91')) cleanMobile = cleanMobile.slice(3);
      else if (cleanMobile.startsWith('+')) cleanMobile = cleanMobile.slice(1);

      // Call API to fetch superadmin area data
      const baseSuperadminUrl = import.meta.env.VITE_FETCH_SUPERADMIN_AREA_API_URL;
      let apiUrl = `${baseSuperadminUrl}?mobile_no=${encodeURIComponent(cleanMobile)}`;
      console.log('Fetching superadmin area:', apiUrl);
      
      let response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        console.error('Failed to fetch superadmin area:', response.status);
        setAcreageError(`Server responded with status ${response.status}`);
        return;
      }
      
      let data = await response.json();
      console.log('Superadmin area API response:', data);

      // If failed and number had 91 prefix, try stripping it
      if ((data.status === 'Failure' || data.status === 'failed') && cleanMobile.startsWith('91') && cleanMobile.length > 10) {
        const retryMobile = cleanMobile.slice(2);
        const retryUrl = `${baseSuperadminUrl}?mobile_no=${encodeURIComponent(retryMobile)}`;
        const retryResp = await fetch(retryUrl, { method: 'GET', headers: { 'Content-Type': 'application/json' } });
        if (retryResp.ok) {
          const retryData = await retryResp.json();
          if (retryData && (retryData.status === 'Success' || retryData.status === 'success')) {
            data = retryData;
          }
        }
      }
      
      if (data && (data.status === "Success" || data.status === "success") && data.data) {
        setAcreageError('');
        // Handle new API response structure with plan-specific data
        if (data.data['1_month'] || data.data['6_month'] || data.data['12_month']) {
          setPlanAcreages({
            '1 month': {
              total: Number(data.data['1_month']?.total_area || 0),
              used: Number(data.data['1_month']?.used_area || 0),
              available: Number(data.data['1_month']?.available_area || 0)
            },
            '6 months': {
              total: Number(data.data['6_month']?.total_area || 0),
              used: Number(data.data['6_month']?.used_area || 0),
              available: Number(data.data['6_month']?.available_area || 0)
            },
            '12 months': {
              total: Number(data.data['12_month']?.total_area || 0),
              used: Number(data.data['12_month']?.used_area || 0),
              available: Number(data.data['12_month']?.available_area || 0)
            }
          });
          
          // Calculate overall totals
          const totalArea = data.data.total_area !== undefined && data.data.total_area !== null
            ? Number(data.data.total_area)
            : ((data.data['1_month']?.total_area || 0) +
               (data.data['6_month']?.total_area || 0) +
               (data.data['12_month']?.total_area || 0));
        } else {
          // Handle old API response structure for backward compatibility
        }
      } else {
        setAcreageError(data?.message || 'Failed to fetch superadmin acreage from server');
      }
    } catch (error) {
      console.error('Error fetching superadmin area:', error);
      setAcreageError('Unable to connect to acreage server. Please try again.');
    } finally {
      setAcreageLoading(false);
    }
  };

  // Function to show plan selection modal for farm unlock
  const unlockRecentFarm = (farmId) => {
    setSelectedFarmId(farmId);
    setSelectedPlan('');
    setShowPlanModal(true);
  };

  // Function to lock farm directly
  const lockRecentFarm = async (farmId) => {
    if (!confirm('Are you sure you want to lock this farm?')) {
      return;
    }

    setFormLoading(true);
    setFormError('');

    try {
      const apiUrl = import.meta.env.VITE_UNLOCK_FARM_API_URL + `?farm_id=${farmId}&lockstatus=0&mode=cash&expiry=0`;
      console.log('Locking farm:', apiUrl);

      const response = await fetch(apiUrl, {
        method: 'GET'
      });

      const data = await response.json();
      console.log('Lock farm API response:', data);
      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      // Check for multiple possible success response formats
      const isSuccess = response.ok && (
        data.success === true ||
        data.status === 'success' ||
        data.status === 'Success' ||
        data.status?.toLowerCase() === 'success' ||
        !data.error
      );

      if (isSuccess) {
        toast.success('Farm successfully locked!');
        setMessage('Farm successfully locked!');
      } else {
        const errorMessage = data?.message || data?.error || 'Failed to lock farm';
        setFormError(errorMessage);
        toast.error(errorMessage);
      }
    } catch (err) {
      console.error('Error locking farm:', err);
      const errorMessage = `Failed to lock farm: ${err.message}`;
      setFormError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setFormLoading(false);
      // Always close the modal and reset farm to lock
      setShowLockConfirmModal(false);
      setFarmToLock(null);

      // Always refresh farm list based on role (even if there was an error, to show updated state)
      if (currentRole === 'ops' || currentRole === 'sales') {
        fetchOpsRecentFarms();
      } else if (currentRole === 'client' || currentRole === 'manager' || currentRole === 'partner') {
        if (selectedView === 'added') {
          fetchRecentFarms();
        } else {
          fetchExpiringFarms();
        }
      }
    }
  };

  // Function to close lock confirmation modal
  const closeLockConfirmModal = () => {
    setShowLockConfirmModal(false);
    setFarmToLock(null);
  };

  // Function to unlock farm with selected plan
  const unlockFarmWithPlan = async () => {
    if (!selectedPlan) {
      toast.error('Please select a plan');
      return;
    }

    // Check if the selected plan has acreages for partner and manager roles
    if (currentRole === 'partner' || currentRole === 'manager') {
      const planKey = selectedPlan === '1' ? '1 month' : selectedPlan === '6' ? '6 months' : '12 months';
      const planData = planAcreages[planKey];
      
      // Check if acreages are null or zero for the selected plan
      if (!planData || planData.total === null || planData.total === 0) {
        // Show warning modal for missing plan purchase
        const planName = selectedPlan === '1' ? '1 month' : selectedPlan === '6' ? '6 months' : '12 months';
        setMissingPlanName(planName);
        setShowPlanPurchaseWarning(true);
        return;
      }
    }

    setPlanLoading(true);
    setFormError('');
    setMessage('');

    try {
      // Call unlock API with selected plan using the new endpoint
      const apiUrl = import.meta.env.VITE_UNLOCK_FARM_API_URL + `?farm_id=${selectedFarmId}&lockstatus=1&mode=cash&expiry=${selectedPlan}`;
      console.log('Unlocking farm with plan:', apiUrl);
      
      const response = await fetch(apiUrl, {
        method: 'GET'
      });

      // Try to parse response body even for 500 errors, as API may return success with 500 status
      let data;
      try {
        data = await response.json();
      } catch (e) {
        data = null;
      }
      console.log('Unlock API response:', data);

      // Check if the operation succeeded based on response body, not just status code
      // API returns 500 but may still succeed (e.g., "farm already unlock")
      if (data && (data.status === 'Success' || data.status === 'success' || data.message?.toLowerCase().includes('unlock'))) {
        // Treat as success even if HTTP status was 500
        console.log('Unlock succeeded despite HTTP status:', response.status);
      } else if (!response.ok) {
        if (response.status === 500 || response.status === 503 || response.status === 502) {
          throw new Error('Service unavailable');
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      if (data && data.status !== 'Failure') {
        toast.success(`Farm successfully unlocked with ${selectedPlan} month plan!`);
        setMessage(`Farm successfully unlocked with ${selectedPlan} month plan!`);
        
        // Store unlock details
        try {
          const storedAuth = localStorage.getItem('sat2farm_auth');
          let userName = null;
          let userMobileNumber = null;
          
          if (storedAuth) {
            try {
              const authData = JSON.parse(storedAuth);
              userName = authData.name || authData.full_name || authData.firstName || authData.fName || 'Unknown';
              userMobileNumber = authData.phone_number || authData.phoneNumber || authData.mobile || authData.pNumber;
            } catch (e) {
              console.error('Error parsing auth data:', e);
            }
          }
          
          if (userMobileNumber && selectedFarmId) {
            const storeUnlockUrl = import.meta.env.VITE_STORE_UNLOCK_DETAILS_API_URL;
            console.log('Storing unlock details:', storeUnlockUrl);
            
            const storePayload = {
              name: userName,
              mobile_no: userMobileNumber,
              farm_id: selectedFarmId
            };
            
            const storeResponse = await fetch(storeUnlockUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify(storePayload)
            });
            
            console.log('Store unlock details response:', await storeResponse.json());
          }
        } catch (storeErr) {
          console.error('Error storing unlock details:', storeErr);
          // Don't fail the main operation if storing details fails
        }
        
        // Refresh farm list based on role
        if (currentRole === 'ops' || currentRole === 'sales') {
          fetchOpsRecentFarms();
        } else if (currentRole === 'client' || currentRole === 'manager' || currentRole === 'partner') {
          if (selectedView === 'added') {
            fetchRecentFarms();
          } else {
            fetchExpiringFarms();
          }
        }

        // Close the modal
        setShowPlanModal(false);
        setSelectedFarmId('');
        setSelectedPlan('');
      } else {
        const errorMessage = data?.message || 'Farm already unlocked';
        // Check if the farm is already unlocked - treat this as success since farm is in desired state
        if (errorMessage.toLowerCase().includes('already unlock') || errorMessage.toLowerCase().includes('already unlocked')) {
          toast.success('Farm is already unlocked!');
          setMessage('Farm is already unlocked!');
          
          // Store unlock details even for already unlocked farms
          try {
            const storedAuth = localStorage.getItem('sat2farm_auth');
            let userName = null;
            let userMobileNumber = null;
            
            if (storedAuth) {
              try {
                const authData = JSON.parse(storedAuth);
                userName = authData.name || authData.full_name || authData.firstName || authData.fName || 'Unknown';
                userMobileNumber = authData.phone_number || authData.phoneNumber || authData.mobile || authData.pNumber;
              } catch (e) {
                console.error('Error parsing auth data:', e);
              }
            }
            
            if (userMobileNumber && selectedFarmId) {
              const storeUnlockUrl = import.meta.env.VITE_STORE_UNLOCK_DETAILS_API_URL;
              console.log('Storing unlock details for already unlocked farm:', storeUnlockUrl);
              
              const storePayload = {
                name: userName,
                mobile_no: userMobileNumber,
                farm_id: selectedFarmId
              };
              
              const storeResponse = await fetch(storeUnlockUrl, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify(storePayload)
              });
              
              console.log('Store unlock details response:', await storeResponse.json());
            }
          } catch (storeErr) {
            console.error('Error storing unlock details:', storeErr);
          }
          
          // Remove the farm from the list since it's already unlocked
          if (selectedView === 'added') {
            setRecentFarms(prev => prev.filter(farm => farm.farmId !== selectedFarmId));
          } else {
            setExpiringFarms(prev => prev.filter(farm => farm.farmId !== selectedFarmId));
          }
          
          // Close the modal
          setShowPlanModal(false);
          setSelectedFarmId('');
          setSelectedPlan('');
        } else {
          setFormError(errorMessage);
          toast.error(errorMessage);
        }
      }
    } catch (err) {
      console.error('API Error:', err);
      const errorMessage = `Failed to unlock farm: ${err.message}`;
      setFormError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setPlanLoading(false);
    }
  };

  // Function to open delete confirmation modal
  const openDeleteModal = (farmId, index) => {
    setFarmToDelete({ farmId, index });
    setShowDeleteModal(true);
  };

  // Function to close delete confirmation modal
  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setFarmToDelete(null);
  };

  // Function to close plan purchase warning modal
  const closePlanPurchaseWarning = () => {
    setShowPlanPurchaseWarning(false);
    setMissingPlanName('');
  };

  // Function to delete a farm
  const handleDeleteFarm = async () => {
    if (!farmToDelete) return;

    const { farmId } = farmToDelete;
    console.log('=== DELETE FUNCTION START ===');
    console.log('farmId:', farmId);

    closeDeleteModal();
    setFormLoading(true);
    setFormError('');

    try {
      // Get user mobile number from login storage
      const storedAuth = localStorage.getItem('sat2farm_auth');
      let userMobileNumber = null;

      console.log('storedAuth:', storedAuth);

      if (storedAuth) {
        try {
          const authData = JSON.parse(storedAuth);
          userMobileNumber = authData.phone_number;
          console.log('authData:', authData);
          console.log('userMobileNumber:', userMobileNumber);
        } catch (e) {
          console.error('Error parsing auth data:', e);
        }
      }

      if (!userMobileNumber) {
        console.log('=== NO MOBILE NUMBER FOUND ===');
        setFormError('User mobile number not found. Please login again.');
        toast.error('User mobile number not found. Please login again.');
        setFormLoading(false);
        return;
      }

      // Call delete API with mobile_no and farm_id parameters
      const apiUrl = import.meta.env.VITE_DELETE_FARM_API_URL + `?mobile_no=${userMobileNumber}&farm_id=${farmId}`;
      console.log('=== CALLING DELETE API ===');
      console.log('API URL:', apiUrl);
      console.log('VITE_DELETE_FARM_API_URL:', import.meta.env.VITE_DELETE_FARM_API_URL);

      const response = await fetch(apiUrl, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      console.log('=== API RESPONSE RECEIVED ===');
      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('=== API RESPONSE DATA ===');
      console.log('Response data:', data);

      if (data && data.status !== 'Failure') {
        console.log('=== DELETE SUCCESSFUL ===');
        toast.success('Farm has been deleted successfully!');

        // Remove the deleted farm from the appropriate list based on current view
        if (selectedView === 'added') {
          setRecentFarms(prev => prev.filter(farm => farm.farmId !== farmId));
        } else {
          setExpiringFarms(prev => prev.filter(farm => farm.farmId !== farmId));
        }
      } else {
        console.log('=== DELETE FAILED ===');
        const errorMessage = data?.message || 'Failed to delete farm';
        setFormError(errorMessage);
        toast.error(errorMessage);
      }
    } catch (err) {
      console.error('=== API ERROR ===');
      console.error('Error:', err);
      const errorMessage = `Failed to delete farm: ${err.message}`;
      setFormError(errorMessage);
      toast.error(errorMessage);
    } finally {
      console.log('=== DELETE FUNCTION END ===');
      setFormLoading(false);
    }
  };

  // Function to fetch farm details with referral code validation
  const handleSearchFarm = async () => {
    if (!searchQuery.trim()) {
      setSearchResult(null);
      return;
    }

    setSearchLoading(true);
    setSearchResult(null);
    setFarmDetailsError('');
    setSearchProgress(0);

    // Helper function to update progress
    const updateProgress = (progress) => {
      setSearchProgress(progress);
    };

    try {
      // Check if search query is a farm ID or farm name
      const isFarmId = /^\d+$/.test(searchQuery.trim());
      
      if (isFarmId) {
        const farmIdValue = searchQuery.trim();
        
        // Start validation
        updateProgress(15);
        
        // Step 1: Validate farm access for partner role (check first)
        if (user?.role === 'partner' || user?.user_role === 'partner') {
          // Get user data from AuthContext storage
          const storedAuth = localStorage.getItem('sat2farm_auth');
          let userMobileNumber = null;
          
          if (storedAuth) {
            try {
              const authData = JSON.parse(storedAuth);
              userMobileNumber = authData.phone_number;
            } catch (e) {
              console.error('Error parsing auth data:', e);
            }
          }
          
          if (!userMobileNumber) {
            setFarmDetailsError('User mobile number not found. Please login again.');
            return;
          }

          // Check if farm ID is under super admin access
          updateProgress(30);
          const superFarmCheckUrl = import.meta.env.VITE_FETCH_SUPER_FARM_API_URL + `?mobile_no=${userMobileNumber}&farm_id=${farmIdValue}`;
          console.log('Checking super admin farm access:', superFarmCheckUrl);
          
          const superFarmResponse = await fetch(superFarmCheckUrl, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json'
            }
          });
          
          const superFarmData = await superFarmResponse.json();
          console.log('Super admin farm access response:', superFarmData);
          
          // Check if access is granted
          const isAccessGranted = superFarmData.message?.toLowerCase() === "access granted" || 
                                superFarmData.status?.toLowerCase() === "success" || 
                                superFarmData.success === true ||
                                (superFarmData.data && superFarmData.data.access === true) ||
                                (superFarmData.data && Array.isArray(superFarmData.data) && superFarmData.data.length > 0) ||
                                (superFarmData.farm_id || superFarmData.farmId || superFarmData.farm_name || superFarmData.farmName);
          
          if (!isAccessGranted) {
            setFarmDetailsError('Access denied: This farm ID is not under your super admin access.');
            return;
          }
          
          console.log('Super admin farm access validation successful');
          updateProgress(50);
        }
        // Step 2: Validate referral code for manager and client roles (non-partner)
        else if (currentRole === 'manager' || currentRole === 'client') {
          // Get user data from AuthContext storage
          const storedAuth = localStorage.getItem('sat2farm_auth');
          let userMobileNumber = null;
          let authToken = null;
          
          if (storedAuth) {
            try {
              const authData = JSON.parse(storedAuth);
              userMobileNumber = authData.phone_number;
              authToken = authData.token || authData.jwt;
            } catch (e) {
              console.error('Error parsing auth data:', e);
            }
          }
          
          if (!userMobileNumber) {
            setFarmDetailsError('User mobile number not found. Please login again.');
            return;
          }

          // Check if farm ID is under this referral code
          updateProgress(30);
          const referralCheckUrl = import.meta.env.VITE_FETCH_FARM_API_URL + `?mobile_no=${userMobileNumber}&farm_id=${farmIdValue}`;
          console.log('Checking referral code access:', referralCheckUrl);
          
          // Prepare headers - only add Authorization if token exists to avoid CORS issues
          const referralHeaders = {
            'Content-Type': 'application/json'
          };
          
          if (authToken) {
            referralHeaders['Authorization'] = `Bearer ${authToken}`;
          }
          
          const referralResponse = await fetch(referralCheckUrl, {
            method: 'GET',
            headers: referralHeaders
          });
          
          const referralData = await referralResponse.json();
          console.log('Referral code validation response:', referralData);
          
          // Check if farm belongs to this user - look for 'Access granted' message
          const isAccessGranted = referralData.message?.toLowerCase() === "access granted" || 
                                referralData.status?.toLowerCase() === "success" || 
                                referralData.success === true ||
                                (referralData.data && referralData.data.access === true) ||
                                (referralData.data && Array.isArray(referralData.data) && referralData.data.length > 0) ||
                                (referralData.farm_id || referralData.farmId || referralData.farm_name || referralData.farmName);
          
          if (!isAccessGranted) {
            setFarmDetailsError('Access denied: This farm ID is not under your referral code.');
            return;
          }
          
          console.log('Referral code validation successful');
          updateProgress(50);
        }
        
        // Step 3: Fetch farm details after successful validation
        updateProgress(70);
        const apiUrl = import.meta.env.VITE_FARM_DETAILS_API_URL + `?farm_id=${farmIdValue}`;
        console.log('Fetching farm details:', apiUrl);
        
        const response = await fetch(apiUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          },
          cache: 'no-cache'
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        updateProgress(90);
        const data = await response.json();
        console.log('Farm search API response:', data);
        
        if ((data.status === 'Success' || data.success) && data.data) {
          const farmArray = Array.isArray(data.data) ? data.data : [data.data];
          const farmInfo = farmArray[0] || {};
          const farmData = {
            farmId: farmInfo.farm_id || farmIdValue,
            farmName: farmInfo.farm_name || 'N/A',
            farmerDetails: extractFarmerDetails(farmInfo),
            area: farmInfo.area ? `${farmInfo.area} acre` : 'N/A',
            region: farmInfo.district || 'N/A',
            cropType: farmInfo.croptype || 'N/A',
            status: farmInfo.farm_status || 'N/A',
            clientId: farmInfo.farmer_client_id || farmInfo.client_id || farmInfo.clientId || farmInfo.user_id || farmInfo.userId || undefined,
            createdTime: farmInfo.created_time || 'N/A',
            state: farmInfo.state || 'N/A',
            country: farmInfo.country || 'N/A',
            plan: farmInfo.plan || 'N/A'
          };
          setSearchResult(farmData);
          updateProgress(100);
        } else {
          setFarmDetailsError('Farm ID doesn\'t exist, please enter proper farm ID');
        }
      } else {
        // Search by farm name - search through recent farms
        updateProgress(50);
        const foundFarm = recentFarms.find(farm => 
          farm.farmName && farm.farmName.toLowerCase().includes(searchQuery.toLowerCase())
        );
        
        if (foundFarm) {
          setSearchResult(foundFarm);
          updateProgress(100);
        } else {
          setFarmDetailsError('Farm not found');
        }
      }
    } catch (err) {
      console.error('Error searching farm:', err);
      setFarmDetailsError('Failed to search farm');
    } finally {
      setSearchLoading(false);
      // Reset progress after a short delay
      setTimeout(() => setSearchProgress(0), 500);
    }
  };

  const fetchFarmDetails = async (farmIdValue) => {
    if (!farmIdValue.trim()) {
      setFarmDetails(null);
      setFarmDetailsError('');
      return;
    }

    setFarmDetailsLoading(true);
    setFarmDetailsError('');

    try {
      // Step 1: Validate farm access for partner role (check first)
      if (user?.role === 'partner' || user?.user_role === 'partner') {
        // Get user data from AuthContext storage
        const storedAuth = localStorage.getItem('sat2farm_auth');
        let userMobileNumber = null;
        
        if (storedAuth) {
          try {
            const authData = JSON.parse(storedAuth);
            userMobileNumber = authData.phone_number;
          } catch (e) {
            console.error('Error parsing auth data:', e);
          }
        }
        
        if (!userMobileNumber) {
          setFarmDetailsError('User mobile number not found. Please login again.');
          return;
        }

        // Check if farm ID is under super admin access
        const superFarmCheckUrl = import.meta.env.VITE_FETCH_SUPER_FARM_API_URL + `?mobile_no=${userMobileNumber}&farm_id=${farmIdValue.trim()}`;
        console.log('Checking super admin farm access:', superFarmCheckUrl);
        
        const superFarmResponse = await fetch(superFarmCheckUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        const superFarmData = await superFarmResponse.json();
        console.log('Super admin farm access response:', superFarmData);
        
        // Check if access is granted - look for success indicators (case-insensitive)
        // Also check if the API returns the farm data (which means access is granted)
        const isAccessGranted = superFarmData.message?.toLowerCase() === "access granted" || 
                              superFarmData.status?.toLowerCase() === "success" || 
                              superFarmData.success === true ||
                              (superFarmData.data && superFarmData.data.access === true) ||
                              (superFarmData.data && Array.isArray(superFarmData.data) && superFarmData.data.length > 0) ||
                              (superFarmData.farm_id || superFarmData.farmId || superFarmData.farm_name || superFarmData.farmName);
        
        if (!isAccessGranted) {
          setFarmDetailsError('Access denied: This farm ID is not under your super admin access.');
          return;
        }
        
        console.log('Super admin farm access validation successful');
      }
      // Step 2: Validate referral code for manager and client roles (non-partner)
      else if (currentRole === 'manager' || currentRole === 'client') {
        // Get user data from AuthContext storage
        const storedAuth = localStorage.getItem('sat2farm_auth');
        let userMobileNumber = null;
        let authToken = null;
        
        if (storedAuth) {
          try {
            const authData = JSON.parse(storedAuth);
            userMobileNumber = authData.phone_number;
            authToken = authData.token || authData.jwt;
          } catch (e) {
            console.error('Error parsing auth data:', e);
          }
        }
        
        if (!userMobileNumber) {
          setFarmDetailsError('User mobile number not found. Please login again.');
          return;
        }

        // Check if farm ID is under this referral code
        const referralCheckUrl = import.meta.env.VITE_FETCH_FARM_API_URL + `?mobile_no=${userMobileNumber}&farm_id=${farmIdValue.trim()}`;
        console.log('Checking referral code access:', referralCheckUrl);
        
        // Prepare headers - only add Authorization if token exists to avoid CORS issues
        const referralHeaders = {
          'Content-Type': 'application/json'
        };
        
        if (authToken) {
          referralHeaders['Authorization'] = `Bearer ${authToken}`;
        }
        
        const referralResponse = await fetch(referralCheckUrl, {
          method: 'GET',
          headers: referralHeaders
        });
        
        const referralData = await referralResponse.json();
        console.log('Referral validation response:', referralData);
        
        // Check if referral validation passed - look for success indicators
        const isAccessGranted = referralData.message === "Access granted" || 
                              referralData.status === "Success" || 
                              referralData.success === true ||
                              (referralData.data && referralData.data.access === true);
        
        if (!isAccessGranted) {
          setFarmDetailsError('Access denied: This farm ID is not under your referral code.');
          return;
        }
        
        console.log('Referral code validation successful');
      }

      // Step 2: Fetch farm details after successful validation
      const apiUrl = import.meta.env.VITE_FARM_DETAILS_API_URL + `?farm_id=${farmIdValue.trim()}`;
      console.log('Fetching farm details:', apiUrl);
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('Farm details API response:', data);
      
      if ((data.status === 'Success' || data.success) && data.data) {
        // Clear any previous error messages
        setFarmDetailsError('');
        
        // Handle array response
        const farmArray = Array.isArray(data.data) ? data.data : [data.data];
        const farmInfo = farmArray[0] || {};
        
        // Handle null values and format the data
        const farmData = {
          farmId: farmInfo.farm_id || farmIdValue.trim(),
          cropType: farmInfo.croptype || 'N/A',
          area: farmInfo.area ? `${farmInfo.area} acre` : 'N/A',
          district: farmInfo.district || 'N/A',
          state: farmInfo.state || 'N/A',
          country: farmInfo.country || 'N/A',
          timeOfRegistration: farmInfo.time || farmInfo.created_time || 'N/A',
          plan: farmInfo.plan || 'N/A',
          farmerDetails: extractFarmerDetails(farmInfo)
        };
        
        setFarmDetails(farmData);
      } else {
        setFarmDetailsError('Farm ID doesn\'t exist, please enter proper farm ID');
      }
    } catch (error) {
      console.error('Error fetching farm details:', error);
      setFarmDetailsError('Failed to fetch farm details');
    } finally {
      setFarmDetailsLoading(false);
    }
  };


  const handleFormSubmit = async () => {
    if (!farmId.trim()) {
      const errorMessage = 'Please enter a Farm ID.';
      setFormError(errorMessage);
      toast.error(errorMessage);
      return;
    }

    setFormLoading(true);
    setFormError('');
    setMessage('');

    try {
      // Step 1: Verify farm ownership first (for client and manager roles)
      if (currentRole === 'client' || currentRole === 'manager') {
        // Get user data from AuthContext storage
        const storedAuth = localStorage.getItem('sat2farm_auth');
        let userMobileNumber = null;
        let authToken = null;
        
        if (storedAuth) {
          try {
            const authData = JSON.parse(storedAuth);
            userMobileNumber = authData.phone_number;
            authToken = authData.token || authData.jwt;
          } catch (e) {
            console.error('Error parsing auth data:', e);
          }
        }
        
        if (!userMobileNumber) {
          const errorMessage = 'User mobile number not found. Please login again.';
          setFormError(errorMessage);
          toast.error(errorMessage);
          return;
        }

        // Verify farm belongs to this user
        const verifyUrl = import.meta.env.VITE_FETCH_FARM_API_URL + `?mobile_no=${userMobileNumber}&farm_id=${farmId.trim()}`;
        console.log('Verifying farm ownership:', verifyUrl);
        
        const verifyResponse = await fetch(verifyUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}` 
          }
        });
        
        const verifyData = await verifyResponse.json();
        console.log('Farm verification response:', verifyData);
        
        if (verifyData.message !== "Access granted") {
          const errorMessage = 'Access denied: This farm does not belong to your account.';
          setFormError(errorMessage);
          toast.error(errorMessage);
          return;
        }
        
        console.log('Farm ownership verified successfully');
      } else if (currentRole === 'partner') {
        // For partner role, verify using super admin farm API
        const storedAuth = localStorage.getItem('sat2farm_auth');
        let userMobileNumber = null;
        
        if (storedAuth) {
          try {
            const authData = JSON.parse(storedAuth);
            userMobileNumber = authData.phone_number;
          } catch (e) {
            console.error('Error parsing auth data:', e);
          }
        }
        
        if (!userMobileNumber) {
          const errorMessage = 'User mobile number not found. Please login again.';
          setFormError(errorMessage);
          toast.error(errorMessage);
          return;
        }

        // Verify farm access using super admin API
        const verifyUrl = import.meta.env.VITE_FETCH_SUPER_FARM_API_URL + `?mobile_no=${userMobileNumber}&farm_id=${farmId.trim()}`;
        console.log('Verifying partner farm access:', verifyUrl);
        
        const verifyResponse = await fetch(verifyUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        const verifyData = await verifyResponse.json();
        console.log('Partner farm verification response:', verifyData);
        
        // Check if access is granted - look for success indicators or farm data
        const isAccessGranted = verifyData.message?.toLowerCase() === "access granted" || 
                              verifyData.status?.toLowerCase() === "success" || 
                              verifyData.success === true ||
                              (verifyData.data && verifyData.data.access === true) ||
                              (verifyData.data && Array.isArray(verifyData.data) && verifyData.data.length > 0) ||
                              (verifyData.farm_id || verifyData.farmId || verifyData.farm_name || verifyData.farmName);
        
        if (!isAccessGranted) {
          const errorMessage = 'Access denied: This farm ID is not under your super admin access.';
          setFormError(errorMessage);
          toast.error(errorMessage);
          return;
        }
        
        console.log('Partner farm access verified successfully');
      }

      // Step 2: Proceed with unlock/lock operation
      // Map status to lockstatus: unlock -> 1, lock -> 0 (reversed based on API behavior)
      const lockStatus = status === 'lock' ? 0 : 1;
      
      console.log('Form status:', status);
      console.log('Mapped lockstatus:', lockStatus);
      console.log('Farm ID:', farmId.trim());
      
      // Map expiry to numeric value
      let expiryValue = expiry;
      if (expiry === 'other') {
        expiryValue = customExpiry.trim();
      }
      
      // Construct API URL
      const apiUrl = import.meta.env.VITE_UNLOCK_FARM_API_URL + `?farm_id=${farmId.trim()}&lockstatus=${lockStatus}&mode=${paymentMode}&expiry=${expiryValue}`;
      console.log('Calling API:', apiUrl);
      
      const response = await fetch(apiUrl, {
        method: 'GET'
      });
      
      if (!response.ok) {
        // Try to get the error message from the response body
        let errorDetails = '';
        try {
          const errorData = await response.json();
          errorDetails = errorData?.message || JSON.stringify(errorData);
        } catch {
          try {
            errorDetails = await response.text();
          } catch {
            errorDetails = 'No error details available';
          }
        }
        
        if (response.status === 500 || response.status === 503 || response.status === 502) {
          throw new Error(`Service unavailable: ${errorDetails}`);
        }
        if (response.status === 400) {
          throw new Error(`Bad Request - ${errorDetails}`);
        }
        throw new Error(`HTTP error! status: ${response.status} - ${errorDetails}`);
      }
      
      const data = await response.json().catch(err => {
        console.log('Response is not JSON, trying to get text:', err);
        return response.text().then(text => {
          console.log('Response text:', text);
          return { rawResponse: text };
        });
      });
      console.log('API Response:', data);
      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);

      // Check for multiple possible success response formats
      const wasSuccessful = response.ok && (
        data?.status?.toLowerCase() === 'success' ||
        data?.success === true ||
        !data?.error
      );

      const apiMessage = data?.message || `Farm successfully ${status === 'lock' ? 'locked' : 'unlocked'}!`;

      if (wasSuccessful) {
        toast.success(apiMessage);
        setMessage(apiMessage);

        // Close the form modal
        setShowFormModal(false);

        // Store unlock details
        try {
          const storedAuth = localStorage.getItem('sat2farm_auth');
          let userName = null;
          let userMobileNumber = null;

          if (storedAuth) {
            try {
              const authData = JSON.parse(storedAuth);
              userName = authData.name || authData.full_name || authData.firstName || authData.fName || 'Unknown';
              userMobileNumber = authData.phone_number || authData.phoneNumber || authData.mobile || authData.pNumber;
            } catch (e) {
              console.error('Error parsing auth data:', e);
            }
          }

          if (userMobileNumber && farmId.trim()) {
            const storeUnlockUrl = import.meta.env.VITE_STORE_UNLOCK_DETAILS_API_URL;
            console.log('Storing unlock details:', storeUnlockUrl);

            const storePayload = {
              name: userName,
              mobile_no: userMobileNumber,
              farm_id: farmId.trim()
            };

            const storeResponse = await fetch(storeUnlockUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify(storePayload)
            });

            console.log('Store unlock details response:', await storeResponse.json());
          }
        } catch (storeErr) {
          console.error('Error storing unlock details:', storeErr);
          // Don't fail the main operation if storing details fails
        }

        // Reset form only when the operation is truly completed or idempotent success
        setFarmId('');
        setStatus('unlock');
        setPaymentMode('cash');
        setExpiry('6');
        setCustomExpiry('');
      } else {
        console.log('API indicates failure:', apiMessage);
        setFormError(apiMessage);
        toast.error(apiMessage);
      }

    } catch (err) {
      console.error('API Error:', err);
      const errorMessage = `Failed to update farm status: ${err.message}`;
      setFormError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setFormLoading(false);

      // Always refresh farm list and acreages automatically (even if there was an error)
      if (currentRole === 'ops' || currentRole === 'sales') {
        fetchOpsRecentFarms();
      } else if (currentRole === 'client' || currentRole === 'manager' || currentRole === 'partner') {
        if (selectedView === 'added') {
          fetchRecentFarms();
        } else {
          fetchExpiringFarms();
        }
      }
      if (currentRole === 'partner') {
        fetchSuperadminArea();
      } else {
        fetchAcreages();
      }
    }
  };

  // useEffect to fetch farm details when farm ID changes
  useEffect(() => {
    fetchFarmDetails(farmId);
  }, [farmId]);

  // useEffect to fetch recent farms on component load
  useEffect(() => {
    if (currentRole === 'ops' || currentRole === 'sales') {
      fetchOpsRecentFarms();
    } else if (currentRole === 'client' || currentRole === 'manager' || currentRole === 'partner') {
      if (selectedView === 'added') {
        fetchRecentFarms();
      } else {
        fetchExpiringFarms();
      }
    }
  }, [currentRole, selectedView]);

  // useEffect to fetch acreages on component load
  useEffect(() => {
    if (currentRole === 'partner') {
      fetchSuperadminArea();
    } else if (currentRole === 'manager') {
      fetchAcreages();
    }
  }, [currentRole]);

  // Fetch farmers/managers list when entering Step 0
  useEffect(() => {
    if (addFarmModalStep === 0) {
      if (currentRole === 'partner') {
        fetchManagerDetailsList();
      } else {
        fetchFarmerDetailsList();
      }
    }
  }, [addFarmModalStep, currentRole]);

  return (
    <div className="content-area" style={{backgroundColor: '#ffffff', padding: '0', overflow: 'auto', height: '100vh', width: '100%'}}>
      {/* Top Navigation Bar - Full Width */}
      <div className="topbar" style={{marginBottom: '16px', marginLeft: '0', marginRight: '0', backgroundColor: '#ffffff', borderBottom: '1px solid var(--border)', padding: '0 24px'}}>
        <div className="tb-left">
          <div>
            <div className="tb-page">{t('farms')}</div>
            <div className="tb-sub">
              {currentRole === 'ops' ? 'Operations · Access Control' : 
               currentRole === 'sales' ? 'Sales · Access Control' : 
               currentRole === 'manager' ? 'Manager · Access Control' :
               currentRole === 'partner' ? 'Partner · Access Control' :
               'Client · Access Control'}
            </div>
          </div>
        </div>
      </div>

      {/* Section Header */}
      <div className="section-head" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 24px'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
          <div className="section-title">{t('farmRequests')}</div>
        </div>
        {(currentRole === 'manager' || currentRole === 'client' || currentRole === 'partner') && (
          <button className="btn btn-primary btn-sm" onClick={openAddFarmModal}>+ {t('addFarms')}</button>
        )}
      </div>

      {/* Plan Acreages Cards - For Manager and Partner */}
      {(currentRole === 'manager' || currentRole === 'partner') && (
        <div style={{display: 'flex', gap: '16px', padding: '0 24px', marginBottom: '16px', flexWrap: 'wrap'}}>
          {acreageLoading ? (
            <div 
              className="card" 
              style={{
                flex: 1, 
                padding: '24px 20px', 
                textAlign: 'center', 
                backgroundColor: '#f8fafc', 
                border: '1px dashed #cbd5e1', 
                borderRadius: '8px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                minHeight: '100px'
              }}
            >
              <div style={{display: 'flex', alignItems: 'center', gap: '10px', color: '#16a34a', fontWeight: '600', fontSize: '14px'}}>
                <RefreshCw style={{width: '18px', height: '18px', animation: 'spin 1s linear infinite'}} />
                <span>{t('fetchingAcreagePlans')}</span>
              </div>
              <div style={{fontSize: '12px', color: '#64748b'}}>{t('retrievingAcreageData')}</div>
            </div>
          ) : acreageError ? (
            <div 
              className="card" 
              style={{
                flex: 1, 
                padding: '20px 24px', 
                textAlign: 'center', 
                backgroundColor: '#fef2f2', 
                border: '1px solid #fecaca', 
                borderRadius: '8px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <div style={{display: 'flex', alignItems: 'center', gap: '8px', color: '#dc2626', fontWeight: '600', fontSize: '14px'}}>
                <AlertCircle style={{width: '18px', height: '18px'}} />
                <span>{t('failedFetchAcreage')}</span>
              </div>
              <div style={{fontSize: '12px', color: '#7f1d1d'}}>{acreageError}</div>
              <button 
                className="btn btn-outline btn-sm" 
                onClick={currentRole === 'partner' ? fetchSuperadminArea : fetchAcreages}
                style={{marginTop: '4px', fontSize: '12px', padding: '4px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px'}}
              >
                <RefreshCw style={{width: '12px', height: '12px'}} />
                Retry
              </button>
            </div>
          ) : (
            <>
              {/* 1 Month Plan Card */}
              {(planAcreages['1 month'].total !== null) && (
                <div 
                  className="card metric-accent" 
                  style={{
                    flex: '1 1 300px', 
                    minWidth: '280px', 
                    maxWidth: '460px',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease', 
                    cursor: 'pointer',
                    borderLeft: '4px solid #16a34a'
                  }} 
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.1)'; }} 
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
                >
                  <div className="card-body" style={{padding: '16px 20px'}}>
                    <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px'}}>
                      <span style={{fontSize: '14px', fontWeight: '600', color: '#111827'}}>{t('oneMonthPlan')}</span>
                      <span style={{
                        fontSize: '11px',
                        fontWeight: '500',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        backgroundColor: (planAcreages['1 month'].total || 0) > 0 ? '#ecfdf5' : '#f3f4f6',
                        color: (planAcreages['1 month'].total || 0) > 0 ? '#059669' : '#6b7280'
                      }}>
                        {(planAcreages['1 month'].total || 0) > 0 ? t('activePlan') : t('inactivePlan')}
                      </span>
                    </div>
                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', textAlign: 'center', paddingTop: '10px', borderTop: '1px solid #f1f5f9'}}>
                      <div>
                        <div style={{fontSize: '11px', color: '#64748b', fontWeight: '600', letterSpacing: '0.04em', marginBottom: '2px'}}>{t('total')}</div>
                        <div style={{fontSize: '15px', fontWeight: '700', color: '#0f172a'}}>
                          {(planAcreages['1 month'].total || 0).toFixed(2)} <span style={{fontSize: '11px', fontWeight: '400', color: '#64748b'}}>ac</span>
                        </div>
                      </div>
                      <div style={{borderLeft: '1px solid #f1f5f9', borderRight: '1px solid #f1f5f9'}}>
                        <div style={{fontSize: '11px', color: '#64748b', fontWeight: '600', letterSpacing: '0.04em', marginBottom: '2px'}}>{t('used')}</div>
                        <div style={{fontSize: '15px', fontWeight: '700', color: '#d97706'}}>
                          {(planAcreages['1 month'].used || 0).toFixed(2)} <span style={{fontSize: '11px', fontWeight: '400', color: '#64748b'}}>ac</span>
                        </div>
                      </div>
                      <div>
                        <div style={{fontSize: '11px', color: '#64748b', fontWeight: '600', letterSpacing: '0.04em', marginBottom: '2px'}}>{t('available')}</div>
                        <div style={{fontSize: '15px', fontWeight: '700', color: '#16a34a'}}>
                          {(planAcreages['1 month'].available || 0).toFixed(2)} <span style={{fontSize: '11px', fontWeight: '400', color: '#64748b'}}>ac</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 6 Months Plan Card */}
              {(planAcreages['6 months'].total !== null) && (
                <div 
                  className="card metric-accent" 
                  style={{
                    flex: '1 1 300px', 
                    minWidth: '280px', 
                    maxWidth: '460px',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease', 
                    cursor: 'pointer',
                    borderLeft: '4px solid #16a34a'
                  }} 
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.1)'; }} 
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
                >
                  <div className="card-body" style={{padding: '16px 20px'}}>
                    <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px'}}>
                      <span style={{fontSize: '14px', fontWeight: '600', color: '#111827'}}>{t('sixMonthsPlan')}</span>
                      <span style={{
                        fontSize: '11px',
                        fontWeight: '500',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        backgroundColor: (planAcreages['6 months'].total || 0) > 0 ? '#ecfdf5' : '#f3f4f6',
                        color: (planAcreages['6 months'].total || 0) > 0 ? '#059669' : '#6b7280'
                      }}>
                        {(planAcreages['6 months'].total || 0) > 0 ? t('activePlan') : t('inactivePlan')}
                      </span>
                    </div>
                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', textAlign: 'center', paddingTop: '10px', borderTop: '1px solid #f1f5f9'}}>
                      <div>
                        <div style={{fontSize: '11px', color: '#64748b', fontWeight: '600', letterSpacing: '0.04em', marginBottom: '2px'}}>{t('total')}</div>
                        <div style={{fontSize: '15px', fontWeight: '700', color: '#0f172a'}}>
                          {(planAcreages['6 months'].total || 0).toFixed(2)} <span style={{fontSize: '11px', fontWeight: '400', color: '#64748b'}}>ac</span>
                        </div>
                      </div>
                      <div style={{borderLeft: '1px solid #f1f5f9', borderRight: '1px solid #f1f5f9'}}>
                        <div style={{fontSize: '11px', color: '#64748b', fontWeight: '600', letterSpacing: '0.04em', marginBottom: '2px'}}>{t('used')}</div>
                        <div style={{fontSize: '15px', fontWeight: '700', color: '#d97706'}}>
                          {(planAcreages['6 months'].used || 0).toFixed(2)} <span style={{fontSize: '11px', fontWeight: '400', color: '#64748b'}}>ac</span>
                        </div>
                      </div>
                      <div>
                        <div style={{fontSize: '11px', color: '#64748b', fontWeight: '600', letterSpacing: '0.04em', marginBottom: '2px'}}>{t('available')}</div>
                        <div style={{fontSize: '15px', fontWeight: '700', color: '#16a34a'}}>
                          {(planAcreages['6 months'].available || 0).toFixed(2)} <span style={{fontSize: '11px', fontWeight: '400', color: '#64748b'}}>ac</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 12 Months Plan Card */}
              {(planAcreages['12 months'].total !== null) && (
                <div 
                  className="card metric-accent" 
                  style={{
                    flex: '1 1 300px', 
                    minWidth: '280px', 
                    maxWidth: '460px',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease', 
                    cursor: 'pointer',
                    borderLeft: '4px solid #16a34a'
                  }} 
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.1)'; }} 
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
                >
                  <div className="card-body" style={{padding: '16px 20px'}}>
                    <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px'}}>
                      <span style={{fontSize: '14px', fontWeight: '600', color: '#111827'}}>{t('twelveMonthsPlan')}</span>
                      <span style={{
                        fontSize: '11px',
                        fontWeight: '500',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        backgroundColor: (planAcreages['12 months'].total || 0) > 0 ? '#ecfdf5' : '#f3f4f6',
                        color: (planAcreages['12 months'].total || 0) > 0 ? '#059669' : '#6b7280'
                      }}>
                        {(planAcreages['12 months'].total || 0) > 0 ? t('activePlan') : t('inactivePlan')}
                      </span>
                    </div>
                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', textAlign: 'center', paddingTop: '10px', borderTop: '1px solid #f1f5f9'}}>
                      <div>
                        <div style={{fontSize: '11px', color: '#64748b', fontWeight: '600', letterSpacing: '0.04em', marginBottom: '2px'}}>{t('total')}</div>
                        <div style={{fontSize: '15px', fontWeight: '700', color: '#0f172a'}}>
                          {(planAcreages['12 months'].total || 0).toFixed(2)} <span style={{fontSize: '11px', fontWeight: '400', color: '#64748b'}}>ac</span>
                        </div>
                      </div>
                      <div style={{borderLeft: '1px solid #f1f5f9', borderRight: '1px solid #f1f5f9'}}>
                        <div style={{fontSize: '11px', color: '#64748b', fontWeight: '600', letterSpacing: '0.04em', marginBottom: '2px'}}>{t('used')}</div>
                        <div style={{fontSize: '15px', fontWeight: '700', color: '#d97706'}}>
                          {(planAcreages['12 months'].used || 0).toFixed(2)} <span style={{fontSize: '11px', fontWeight: '400', color: '#64748b'}}>ac</span>
                        </div>
                      </div>
                      <div>
                        <div style={{fontSize: '11px', color: '#64748b', fontWeight: '600', letterSpacing: '0.04em', marginBottom: '2px'}}>{t('available')}</div>
                        <div style={{fontSize: '15px', fontWeight: '700', color: '#16a34a'}}>
                          {(planAcreages['12 months'].available || 0).toFixed(2)} <span style={{fontSize: '11px', fontWeight: '400', color: '#64748b'}}>ac</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Quick Actions Modal */}
      {modalOpen === 'quick-actions' && (
        <div className="modal-overlay">
          <div className="modal" style={{width: '420px', maxWidth: '90vw'}}>
            <div className="modal-head">
              <h3>{t('quickActions')}</h3>
              <button className="btn btn-ghost btn-sm" onClick={closeModal}>
                <X className="ic-xs" />
              </button>
            </div>
            <div className="modal-body">
              <div style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
                {currentRole === 'client' || currentRole === 'manager' ? (
                  // Client and Manager user options
                  <>
                    <button className="btn" style={{justifyContent: 'flex-start', textAlign: 'left'}} onClick={() => { closeModal(); onPageChange('register'); }}>
                      <span style={{marginRight: '8px'}}>+</span> {t('newRegistration')}
                    </button>
                    <button className="btn" style={{justifyContent: 'flex-start', textAlign: 'left'}} onClick={() => { closeModal(); onPageChange('unlock-farm'); }}>
                      <span style={{marginRight: '8px'}}>+</span> {t('unlockFarmBtn')}
                    </button>
                  </>
                ) : (
                  // Sales/Operations user options
                  <>
                    <button className="btn" style={{justifyContent: 'flex-start', textAlign: 'left'}} onClick={() => { closeModal(); onPageChange('assign-acreages'); }}>
                      <span style={{marginRight: '8px'}}>+</span> {t('assignAcreageToClient')}
                    </button>
                    
                    <button className="btn" style={{justifyContent: 'flex-start', textAlign: 'left'}} onClick={() => { closeModal(); onPageChange('unlock-farm'); }}>
                      <span style={{marginRight: '8px'}}>+</span> {t('unlockFarmBtn')}
                    </button>
                    <button className="btn" style={{justifyContent: 'flex-start', textAlign: 'left'}} onClick={() => { closeModal(); onPageChange('monthly-acreages'); openModal('add-registration-modal'); }}>
                      <span style={{marginRight: '8px'}}>+</span> {t('addNewRegistration')}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Plan Selection Modal */}
      {showPlanModal && (
        <div className="modal-overlay">
          <div className="modal" style={{width: '420px', maxWidth: '90vw', maxHeight: '80vh', overflowY: 'auto'}}>
            <div className="modal-head">
              <h3>{t('selectUnlockPlan')}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowPlanModal(false)}>
                <X className="ic-xs" />
              </button>
            </div>
            <div className="modal-body">
              <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                <div>
                  <label style={{display: 'block', marginBottom: '8px', fontWeight: '500', color: 'var(--text-1)'}}>
                    {t('farmId')}: <span style={{fontWeight: '600', color: 'var(--primary)'}}>{selectedFarmId}</span>
                  </label>
                </div>
                
                <div>
                  <label style={{display: 'block', marginBottom: '8px', fontWeight: '500', color: 'var(--text-1)'}}>
                    {t('selectPlanDuration')}
                  </label>
                  <div style={{display: 'flex', flexDirection: 'column', gap: '8px'}}>
                    <button 
                      className={`btn ${selectedPlan === '1' ? 'btn-primary' : 'btn-outline'}`}
                      style={{justifyContent: 'flex-start', textAlign: 'left', padding: '12px 16px', minHeight: '60px', position: 'relative'}}
                      onClick={(e) => { e.stopPropagation(); setSelectedPlan('1'); }}
                    >
                      <div>
                        <strong>1 Month</strong>
                        <div style={{fontSize: '12px', color: selectedPlan === '1' ? '#ffffff' : 'var(--text-2)', marginTop: '4px'}}>
                          Short term access
                        </div>
                      </div>
                      {(currentRole === 'partner' || currentRole === 'manager') &&
                       (planAcreages['1 month'].total === null) && (
                        <div style={{position: 'absolute', top: '8px', right: '8px', fontSize: '16px'}}>⚠️</div>
                      )}
                    </button>
                    
                    <button 
                      className={`btn ${selectedPlan === '6' ? 'btn-primary' : 'btn-outline'}`}
                      style={{justifyContent: 'flex-start', textAlign: 'left', padding: '12px 16px', minHeight: '60px', position: 'relative'}}
                      onClick={(e) => { e.stopPropagation(); setSelectedPlan('6'); }}
                    >
                      <div>
                        <strong>6 Months</strong>
                        <div style={{fontSize: '12px', color: selectedPlan === '6' ? '#ffffff' : 'var(--text-2)', marginTop: '4px'}}>
                          Standard plan
                        </div>
                      </div>
                      {(currentRole === 'partner' || currentRole === 'manager') &&
                       (planAcreages['6 months'].total === null) && (
                        <div style={{position: 'absolute', top: '8px', right: '8px', fontSize: '16px'}}>⚠️</div>
                      )}
                    </button>
                    
                    <button 
                      className={`btn ${selectedPlan === '12' ? 'btn-primary' : 'btn-outline'}`}
                      style={{justifyContent: 'flex-start', textAlign: 'left', padding: '12px 16px', minHeight: '60px', position: 'relative'}}
                      onClick={(e) => { e.stopPropagation(); setSelectedPlan('12'); }}
                    >
                      <div>
                        <strong>12 Months</strong>
                        <div style={{fontSize: '12px', color: selectedPlan === '12' ? '#ffffff' : 'var(--text-2)', marginTop: '4px'}}>
                          Best value
                        </div>
                      </div>
                      {(currentRole === 'partner' || currentRole === 'manager') &&
                       (planAcreages['12 months'].total === null) && (
                        <div style={{position: 'absolute', top: '8px', right: '8px', fontSize: '16px'}}>⚠️</div>
                      )}
                    </button>
                  </div>
                  {(currentRole === 'partner' || currentRole === 'manager') &&
                   ((planAcreages['1 month'].total === null) ||
                    (planAcreages['6 months'].total === null) ||
                    (planAcreages['12 months'].total === null)) && (
                    <div style={{fontSize: '12px', color: '#f59e0b', marginTop: '8px'}}>
                      ⚠️ Plans with warning icon are not purchased. Contact support to purchase.
                    </div>
                  )}
                </div>
                
                <div style={{display: 'flex', gap: '8px', justifyContent: 'flex-end'}}>
                  <button 
                    className="btn btn-ghost" 
                    onClick={() => setShowPlanModal(false)}
                    disabled={planLoading}
                  >
                    {t('cancel')}
                  </button>
                  <button 
                    className="btn btn-primary" 
                    onClick={unlockFarmWithPlan}
                    disabled={planLoading || !selectedPlan}
                  >
                    {planLoading ? t('processing') : t('unlockFarm')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Plan Purchase Warning Modal */}
      {showPlanPurchaseWarning && (
        <div className="modal-overlay">
          <div className="modal" style={{width: '400px', maxWidth: '90vw'}}>
            <div className="modal-head">
              <h3>Plan Not Purchased</h3>
              <button className="btn btn-ghost btn-sm" onClick={closePlanPurchaseWarning}>
                <X className="ic-xs" />
              </button>
            </div>
            <div className="modal-body">
              <div style={{padding: '16px 0', textAlign: 'center'}}>
                <div style={{fontSize: '48px', marginBottom: '16px'}}>⚠️</div>
                <p style={{fontSize: '16px', color: 'var(--text-1)', marginBottom: '8px', fontWeight: '500'}}>
                  You have not purchased the {missingPlanName} plan
                </p>
                <p style={{fontSize: '14px', color: 'var(--text-2)', marginBottom: '24px'}}>
                  To unlock farms with this plan, please contact the support team to purchase the {missingPlanName} plan.
                </p>
                <div style={{display: 'flex', gap: '8px', justifyContent: 'center'}}>
                  <button 
                    className="btn btn-ghost" 
                    onClick={closePlanPurchaseWarning}
                  >
                    Close
                  </button>
                  <button 
                    className="btn btn-primary" 
                    onClick={() => {
                      // Open support contact (you can customize this based on your support system)
                      window.open('mailto:support@sat2farm.com?subject=Plan Purchase Inquiry - ' + missingPlanName + ' Plan', '_blank');
                      closePlanPurchaseWarning();
                    }}
                  >
                    Contact Support
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && farmToDelete && (
        <div className="modal-overlay">
          <div className="modal" style={{width: '400px', maxWidth: '90vw'}}>
            <div className="modal-head">
              <h3>Confirm Delete</h3>
              <button className="btn btn-ghost btn-sm" onClick={closeDeleteModal}>
                <X className="ic-xs" />
              </button>
            </div>
            <div className="modal-body">
              <div style={{padding: '16px 0'}}>
                <p style={{fontSize: '14px', color: 'var(--text-1)', marginBottom: '8px'}}>
                  Are you sure you want to delete Farm ID <strong>{farmToDelete.farmId}</strong>?
                </p>
                <p style={{fontSize: '12px', color: 'var(--text-3)'}}>
                  This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="modal-foot">
              <button 
                className="btn btn-ghost" 
                onClick={closeDeleteModal}
                disabled={formLoading}
              >
                No
              </button>
              <button 
                className="btn btn-danger" 
                onClick={handleDeleteFarm}
                disabled={formLoading}
              >
                {formLoading ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lock Confirmation Modal */}
      {showLockConfirmModal && farmToLock && (
        <div className="modal-overlay">
          <div className="modal" style={{width: '400px', maxWidth: '90vw'}}>
            <div className="modal-head">
              <h3>Confirm Lock</h3>
              <button className="btn btn-ghost btn-sm" onClick={closeLockConfirmModal}>
                <X className="ic-xs" />
              </button>
            </div>
            <div className="modal-body">
              <div style={{padding: '16px 0'}}>
                <p style={{fontSize: '14px', color: 'var(--text-1)', marginBottom: '8px'}}>
                  Are you sure you want to lock Farm ID <strong>{farmToLock}</strong>?
                </p>
                <p style={{fontSize: '12px', color: 'var(--text-3)'}}>
                  This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="modal-foot">
              <button 
                className="btn btn-ghost" 
                onClick={closeLockConfirmModal}
                disabled={formLoading}
              >
                No
              </button>
              <button 
                className="btn btn-danger" 
                onClick={() => lockRecentFarm(farmToLock)}
                disabled={formLoading}
              >
                {formLoading ? 'Locking...' : 'Yes, Lock'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Combined Add Farm Modal */}
      {showAddFarmModal && (
        <div className="modal-overlay">
          <div className="modal" style={{width: addFarmModalStep === 3 ? '600px' : '550px', maxWidth: '95vw', maxHeight: '85vh', display: 'flex', flexDirection: 'column'}}>
            <div className="modal-head">
              <h3>
                {addFarmModalStep === 0 && (currentRole === 'partner' ? t('selectManager') : t('selectFarmer'))}
                {addFarmModalStep === 0.5 && t('selectFarmer')}
                {addFarmModalStep === 1 && t('choosePolygonCategory')}
                {addFarmModalStep === 2 && t('chooseUploadMethod')}
                {addFarmModalStep === 3 && `${t('uploadUsing')} ${selectedUploadMethod} ${t('file')} - ${selectedPolygonCategory}`}
                {addFarmModalStep === 4 && t('farmDetails')}
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => { setShowAddFarmModal(false); setAddFarmModalStep(0); setSelectedPolygonCategory(''); setSelectedUploadMethod(''); setUploadedFile(null); setFarmName(''); setCropType(''); setVariety(''); setSowingDate(''); setIrrigation(''); setSelectedFarmer(null); setFarmerSearchQuery(''); setSelectedManager(null); setManagerSearchQuery(''); }}>
                <X className="ic-xs" />
              </button>
            </div>
            <div className="modal-body" style={{flex: 1, overflow: 'auto'}}>
              {/* Step 0: Select Manager (Partner) or Select Farmer (Other Roles) */}
              {addFarmModalStep === 0 && (
                <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                  {currentRole === 'partner' ? (
                    <>
                      <input
                        type="text"
                        placeholder={t('searchManager')}
                        value={managerSearchQuery}
                        onChange={(e) => setManagerSearchQuery(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '12px',
                          borderRadius: '8px',
                          border: '1px solid var(--border)',
                          backgroundColor: 'var(--bg-2)',
                          color: 'var(--text-1)',
                          fontSize: '14px'
                        }}
                      />
                      <div style={{display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '400px', overflow: 'auto'}}>
                        {managersListLoading && (
                          <div style={{padding: '12px', color: 'var(--text-2)', fontSize: '13px'}}>Loading managers...</div>
                        )}
                        {!managersListLoading && managersList.length === 0 && (
                          <div style={{padding: '12px', color: 'var(--text-2)', fontSize: '13px'}}>No managers found.</div>
                        )}
                        {managersList
                          .filter(manager =>
                            manager.name.toLowerCase().includes(managerSearchQuery.toLowerCase()) ||
                            String(manager.id).includes(managerSearchQuery)
                          )
                          .map(manager => (
                            <div
                              key={manager.id}
                              onClick={async () => {
                                setSelectedManager(manager);
                                await fetchFarmersUnderManager(manager);
                                setAddFarmModalStep(0.5);
                              }}
                              style={{
                                padding: '16px',
                                backgroundColor: 'var(--bg-2)',
                                border: '1px solid var(--border)',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                              }}
                              onMouseOver={(e) => e.target.style.borderColor = 'var(--primary)'}
                              onMouseOut={(e) => e.target.style.borderColor = 'var(--border)'}
                            >
                              <div style={{fontWeight: '600', marginBottom: '8px', color: 'var(--text-1)'}}>
                                {manager.name}
                              </div>
                              <div style={{borderTop: '1px solid var(--border)', paddingTop: '8px'}}>
                                <div style={{fontSize: '12px', color: 'var(--text-2)', marginBottom: '4px'}}>
                                  <strong>ID:</strong> {manager.id}
                                </div>
                                <div style={{fontSize: '12px', color: 'var(--text-2)', marginBottom: '4px'}}>
                                  <strong>Phone:</strong> {manager.phone}
                                </div>
                                <div style={{fontSize: '12px', color: 'var(--text-2)'}}>
                                  <strong>Registered Date:</strong> {manager.registeredDate}
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <input
                        type="text"
                        placeholder={t('searchFarmer')}
                        value={farmerSearchQuery}
                        onChange={(e) => setFarmerSearchQuery(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '12px',
                          borderRadius: '8px',
                          border: '1px solid var(--border)',
                          backgroundColor: 'var(--bg-2)',
                          color: 'var(--text-1)',
                          fontSize: '14px'
                        }}
                      />
                      <div style={{display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '400px', overflow: 'auto'}}>
                        {farmersListLoading && (
                          <div style={{padding: '12px', color: 'var(--text-2)', fontSize: '13px'}}>Loading farmers...</div>
                        )}
                        {!farmersListLoading && farmersList.length === 0 && (
                          <div style={{padding: '12px', color: 'var(--text-2)', fontSize: '13px'}}>No farmers found.</div>
                        )}
                        {farmersList
                          .filter(farmer =>
                            farmer.name.toLowerCase().includes(farmerSearchQuery.toLowerCase()) ||
                            String(farmer.id).includes(farmerSearchQuery)
                          )
                          .map(farmer => (
                            <div
                              key={farmer.id}
                              onClick={async () => {
                                setSelectedFarmer(farmer);
                                const key = await fetchFarmerApiKey(farmer);
                                if (key) {
                                  // If we have drawn farm data, directly add the farm
                                  if (drawnFarmData) {
                                    await handleAddFarmSubmit();
                                  } else {
                                    // Otherwise go to polygon category selection
                                    setAddFarmModalStep(1);
                                  }
                                }
                              }}
                              style={{
                                padding: '16px',
                                backgroundColor: 'var(--bg-2)',
                                border: '1px solid var(--border)',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                              }}
                              onMouseOver={(e) => e.target.style.borderColor = 'var(--primary)'}
                              onMouseOut={(e) => e.target.style.borderColor = 'var(--border)'}
                            >
                              <div style={{fontWeight: '600', marginBottom: '8px', color: 'var(--text-1)'}}>
                                {farmer.name}
                              </div>
                              <div style={{borderTop: '1px solid var(--border)', paddingTop: '8px'}}>
                                <div style={{fontSize: '12px', color: 'var(--text-2)', marginBottom: '4px'}}>
                                  <strong>ID:</strong> {farmer.id}
                                </div>
                                <div style={{fontSize: '12px', color: 'var(--text-2)', marginBottom: '4px'}}>
                                  <strong>Phone:</strong> {farmer.phone}
                                </div>
                                <div style={{fontSize: '12px', color: 'var(--text-2)'}}>
                                  <strong>Registered Date:</strong> {farmer.registeredDate}
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>
                      <div style={{marginTop: '12px', textAlign: 'center'}}>
                        <button
                          className="btn btn-ghost"
                          style={{color: 'var(--primary)', fontSize: '14px', padding: '8px 16px'}}
                          onClick={() => setShowNewFarmerForm(true)}
                        >
                          + Add new farmer
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Step 0.5: Select Farmer (After Manager Selection for Partner) */}
              {addFarmModalStep === 0.5 && (
                <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px'}}>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setAddFarmModalStep(0);
                        setSelectedManager(null);
                        setFarmersList([]);
                      }}
                      style={{padding: '4px 8px'}}
                    >
                      ← Back
                    </button>
                    <span style={{fontSize: '14px', color: 'var(--text-2)'}}>
                      Selected Manager: <strong>{selectedManager?.name}</strong>
                    </span>
                  </div>
                  <input
                    type="text"
                    placeholder={t('searchFarmer')}
                    value={farmerSearchQuery}
                    onChange={(e) => setFarmerSearchQuery(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      backgroundColor: 'var(--bg-2)',
                      color: 'var(--text-1)',
                      fontSize: '14px'
                    }}
                  />
                  <div style={{display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '400px', overflow: 'auto'}}>
                    {farmersListLoading && (
                      <div style={{padding: '12px', color: 'var(--text-2)', fontSize: '13px'}}>Loading farmers...</div>
                    )}
                    {!farmersListLoading && farmersList.length === 0 && (
                      <div style={{padding: '12px', color: 'var(--text-2)', fontSize: '13px'}}>No farmers found under this manager.</div>
                    )}
                    {farmersList
                      .filter(farmer =>
                        farmer.name.toLowerCase().includes(farmerSearchQuery.toLowerCase()) ||
                        String(farmer.id).includes(farmerSearchQuery)
                      )
                      .map(farmer => (
                        <div
                          key={farmer.id}
                          onClick={async () => {
                            setSelectedFarmer(farmer);
                            const key = await fetchFarmerApiKey(farmer);
                            if (key) {
                              // If we have drawn farm data, directly add the farm
                              if (drawnFarmData) {
                                await handleAddFarmSubmit();
                              } else {
                                // Otherwise go to polygon category selection
                                setAddFarmModalStep(1);
                              }
                            }
                          }}
                          style={{
                            padding: '16px',
                            backgroundColor: 'var(--bg-2)',
                            border: '1px solid var(--border)',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                          onMouseOver={(e) => e.target.style.borderColor = 'var(--primary)'}
                          onMouseOut={(e) => e.target.style.borderColor = 'var(--border)'}
                        >
                          <div style={{fontWeight: '600', marginBottom: '8px', color: 'var(--text-1)'}}>
                            {farmer.name}
                          </div>
                          <div style={{borderTop: '1px solid var(--border)', paddingTop: '8px'}}>
                            <div style={{fontSize: '12px', color: 'var(--text-2)', marginBottom: '4px'}}>
                              <strong>ID:</strong> {farmer.id}
                            </div>
                            <div style={{fontSize: '12px', color: 'var(--text-2)', marginBottom: '4px'}}>
                              <strong>Phone:</strong> {farmer.phone}
                            </div>
                            <div style={{fontSize: '12px', color: 'var(--text-2)'}}>
                              <strong>Registered Date:</strong> {farmer.registeredDate}
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* New Farmer Registration Form */}
              {showNewFarmerForm && (
                <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                  <h3 style={{fontSize: '18px', fontWeight: '600', marginBottom: '8px'}}>Register New Farmer</h3>
                  <div className="form-group">
                    <label>First Name</label>
                    <input
                      type="text"
                      value={newFarmer.firstName}
                      onChange={(e) => setNewFarmer({...newFarmer, firstName: e.target.value})}
                      placeholder="Enter first name"
                    />
                  </div>
                  <div className="form-group">
                    <label>Last Name</label>
                    <input
                      type="text"
                      value={newFarmer.lastName}
                      onChange={(e) => setNewFarmer({...newFarmer, lastName: e.target.value})}
                      placeholder="Enter last name"
                    />
                  </div>
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      value={newFarmer.phoneNumber}
                      onChange={(e) => setNewFarmer({...newFarmer, phoneNumber: e.target.value})}
                      placeholder="Enter phone number"
                    />
                  </div>
                  <div className="form-group">
                    <label>Email (Optional)</label>
                    <input
                      type="email"
                      value={newFarmer.email}
                      onChange={(e) => setNewFarmer({...newFarmer, email: e.target.value})}
                      placeholder="Enter email (optional)"
                    />
                  </div>
                  <div style={{display: 'flex', gap: '8px', justifyContent: 'flex-end'}}>
                    <button
                      className="btn btn-ghost"
                      onClick={() => {
                        setShowNewFarmerForm(false);
                        setNewFarmer({
                          firstName: '',
                          lastName: '',
                          phoneNumber: '',
                          email: ''
                        });
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-primary"
                      disabled={isRegisteringFarmer}
                      onClick={registerNewFarmer}
                    >
                      {isRegisteringFarmer ? 'Registering...' : 'Register'}
                    </button>
                  </div>
                </div>
              )}

              {/* Step 1: Choose Polygon Category */}
              {addFarmModalStep === 1 && (
                <div style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
                  {drawnFarmData && (
                    <div style={{backgroundColor: '#f0fdf4', border: '1px solid #86efac', borderRadius: '6px', padding: '12px', marginBottom: '12px'}}>
                      <div style={{fontSize: '14px', fontWeight: '600', color: '#166534', marginBottom: '8px'}}>Farm Boundary Drawn</div>
                      <div style={{fontSize: '13px', marginBottom: '4px'}}><strong>Name:</strong> {drawnFarmData.name}</div>
                      <div style={{fontSize: '13px', marginBottom: '4px'}}><strong>Crop:</strong> {drawnFarmData.cropType}</div>
                      <div style={{fontSize: '13px', marginBottom: '4px'}}><strong>Area:</strong> {drawnFarmData.areaAcres.toFixed(2)} acres</div>
                    </div>
                  )}
                  <button
                    style={{justifyContent: 'flex-start', textAlign: 'left', padding: '16px', backgroundColor: '#f3f4f6', color: '#1f2937', border: '1px solid #d1d5db', borderRadius: '8px', cursor: 'pointer', width: '100%', fontSize: '14px'}}
                    onClick={() => { setSelectedPolygonCategory('Farm'); setAddFarmModalStep(2); }}
                  >
                    <div>
                      <strong>Farm</strong>
                      <div style={{fontSize: '12px', marginTop: '4px', opacity: 0.9}}>
                        {selectedPolygonCategory === 'Farm' ? '✓ Selected' : 'Select Farm category'}
                      </div>
                    </div>
                  </button>
                  <button
                    style={{justifyContent: 'flex-start', textAlign: 'left', padding: '16px', backgroundColor: '#f3f4f6', color: '#1f2937', border: '1px solid #d1d5db', borderRadius: '8px', cursor: 'pointer', width: '100%', fontSize: '14px'}}
                    onClick={() => { setSelectedPolygonCategory('Aquaculture'); setAddFarmModalStep(2); }}
                  >
                    <div>
                      <strong>Aquaculture</strong>
                      <div style={{fontSize: '12px', color: '#6b7280', marginTop: '4px'}}>
                        {selectedPolygonCategory === 'Aquaculture' ? '✓ Selected' : 'Select Aquaculture category'}
                      </div>
                    </div>
                  </button>
                  <button
                    style={{justifyContent: 'flex-start', textAlign: 'left', padding: '16px', backgroundColor: '#f3f4f6', color: '#1f2937', border: '1px solid #d1d5db', borderRadius: '8px', cursor: 'pointer', width: '100%', fontSize: '14px'}}
                    onClick={() => { setSelectedPolygonCategory('Polyhouse'); setAddFarmModalStep(2); }}
                  >
                    <div>
                      <strong>Polyhouse</strong>
                      <div style={{fontSize: '12px', color: '#6b7280', marginTop: '4px'}}>
                        {selectedPolygonCategory === 'Polyhouse' ? '✓ Selected' : 'Select Polyhouse category'}
                      </div>
                    </div>
                  </button>
                  <button
                    style={{justifyContent: 'flex-start', textAlign: 'left', padding: '16px', backgroundColor: '#f3f4f6', color: '#1f2937', border: '1px solid #d1d5db', borderRadius: '8px', cursor: 'pointer', width: '100%', fontSize: '14px'}}
                    onClick={() => { setSelectedPolygonCategory('Terrace Garden'); setAddFarmModalStep(2); }}
                  >
                    <div>
                      <strong>Terrace Garden</strong>
                      <div style={{fontSize: '12px', color: '#6b7280', marginTop: '4px'}}>
                        {selectedPolygonCategory === 'Terrace Garden' ? '✓ Selected' : 'Select Terrace Garden category'}
                      </div>
                    </div>
                  </button>
                  <button
                    style={{justifyContent: 'flex-start', textAlign: 'left', padding: '16px', backgroundColor: '#f3f4f6', color: '#1f2937', border: '1px solid #d1d5db', borderRadius: '8px', cursor: 'pointer', width: '100%', fontSize: '14px'}}
                    onClick={() => { setSelectedPolygonCategory('Pasture'); setAddFarmModalStep(2); }}
                  >
                    <div>
                      <strong>Pasture</strong>
                      <div style={{fontSize: '12px', color: '#6b7280', marginTop: '4px'}}>
                        {selectedPolygonCategory === 'Pasture' ? '✓ Selected' : 'Select Pasture category'}
                      </div>
                    </div>
                  </button>
                </div>
              )}

              {/* Step 2: Choose Upload Method */}
              {addFarmModalStep === 2 && (
                <div style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
                  <button
                    style={{justifyContent: 'flex-start', textAlign: 'left', padding: '16px', backgroundColor: '#f3f4f6', color: '#1f2937', border: '1px solid #d1d5db', borderRadius: '8px', cursor: 'pointer', width: '100%', fontSize: '14px'}}
                    onClick={() => {
                      setSelectedUploadMethod('Draw');
                      setAddFarmModalStep(4);
                      setShowAddFarmModal(false);
                      setShowDrawFarm(true);
                    }}
                  >
                    <div>
                      <strong>Draw farm map</strong>
                      <div style={{fontSize: '12px', color: '#6b7280', marginTop: '4px'}}>
                        Draw farm boundary on interactive map
                      </div>
                    </div>
                  </button>
                  <button
                    style={{justifyContent: 'flex-start', textAlign: 'left', padding: '16px', backgroundColor: '#f3f4f6', color: '#1f2937', border: '1px solid #d1d5db', borderRadius: '8px', cursor: 'pointer', width: '100%', fontSize: '14px'}}
                    onClick={() => { setSelectedUploadMethod('KML'); setAddFarmModalStep(3); }}
                  >
                    <div>
                      <strong>Upload via KML</strong>
                      <div style={{fontSize: '12px', color: '#6b7280', marginTop: '4px'}}>
                        Upload polygon data using KML file format
                      </div>
                    </div>
                  </button>
                  <button
                    style={{justifyContent: 'flex-start', textAlign: 'left', padding: '16px', backgroundColor: '#f3f4f6', color: '#1f2937', border: '1px solid #d1d5db', borderRadius: '8px', cursor: 'pointer', width: '100%', fontSize: '14px'}}
                    onClick={() => { setSelectedUploadMethod('CSV'); setAddFarmModalStep(3); }}
                  >
                    <div>
                      <strong>Upload via CSV</strong>
                      <div style={{fontSize: '12px', color: '#6b7280', marginTop: '4px'}}>
                        Upload polygon data using CSV file format
                      </div>
                    </div>
                  </button>
                </div>
              )}

              {/* Step 3: Upload KML File */}
              {addFarmModalStep === 3 && selectedUploadMethod === 'KML' && (
                <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                  <div>
                    {selectedPolygonCategory.toLowerCase() === 'terrace garden' ? (
                      <>
                        <a
                          href="./terrace_garden_sample.kml"
                          download="terrace_garden_sample.kml"
                          style={{color: 'var(--primary)', textDecoration: 'underline'}}
                        >
                          Download sample KML file for Terrace Garden here
                        </a>
                        <p style={{fontSize: '12px', color: 'var(--text-2)', marginTop: '8px', fontStyle: 'italic'}}>
                          Note: Terrace Garden requires only one coordinate point. Download this sample file, replace the coordinate with your own, and then proceed with the upload
                        </p>
                      </>
                    ) : selectedPolygonCategory.toLowerCase() === 'aquaculture' ? (
                      <>
                        <a
                          href="./aquaculture_sample.kml"
                          download="aquaculture_sample.kml"
                          style={{color: 'var(--primary)', textDecoration: 'underline'}}
                        >
                          Download sample KML file for Aquaculture here
                        </a>
                        <p style={{fontSize: '12px', color: 'var(--text-2)', marginTop: '8px', fontStyle: 'italic'}}>
                          Note: Download this sample file, replace the coordinates with your own, and then proceed with the upload
                        </p>
                      </>
                    ) : (
                      <>
                        <a
                          href="./sample.kml"
                          download="sample.kml"
                          style={{color: 'var(--primary)', textDecoration: 'underline'}}
                        >
                          Download sample KML file format here
                        </a>
                        <p style={{fontSize: '12px', color: 'var(--text-2)', marginTop: '8px', fontStyle: 'italic'}}>
                          Note: Please download the sample KML file provided here. Replace the sample coordinates in the downloaded file with your own coordinates, and then proceed with the upload
                        </p>
                      </>
                    )}
                  </div>

                  <div
                    style={{
                      border: '2px dashed',
                      borderColor: isDragging ? 'var(--primary)' : 'var(--border)',
                      borderRadius: '8px',
                      padding: '32px',
                      textAlign: 'center',
                      cursor: 'pointer',
                      backgroundColor: isDragging ? 'var(--primary-bg)' : 'var(--bg-2)'
                    }}
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files[0];
                      if (file && file.name.endsWith('.kml')) {
                        setUploadedFile(file);
                        setExtractedCoordinates('');
                        parseKMLFile(file);
                      } else {
                        toast.error('Please upload a .kml file');
                      }
                    }}
                    onClick={() => document.getElementById('kml-file-input').click()}
                  >
                    <input
                      id="kml-file-input"
                      type="file"
                      accept=".kml"
                      style={{display: 'none'}}
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setUploadedFile(file);
                          setExtractedCoordinates('');
                          parseKMLFile(file);
                        }
                      }}
                    />
                    {uploadedFile ? (
                      <div>
                        <div style={{fontSize: '14px', fontWeight: '500', marginBottom: '8px'}}>
                          {uploadedFile.name}
                        </div>
                        <div style={{fontSize: '12px', color: 'var(--text-2)'}}>
                          {(uploadedFile.size / 1024).toFixed(2)} KB
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div style={{fontSize: '16px', fontWeight: '500', marginBottom: '8px'}}>
                          Drag and drop your KML file here
                        </div>
                        <div style={{fontSize: '12px', color: 'var(--text-2)'}}>
                          or click to browse
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{display: 'flex', gap: '8px', justifyContent: 'flex-end'}}>
                    <button
                      className="btn btn-ghost"
                      onClick={() => { setShowAddFarmModal(false); setAddFarmModalStep(0); setSelectedPolygonCategory(''); setSelectedUploadMethod(''); setUploadedFile(null); setSelectedFarmer(null); setFarmerSearchQuery(''); }}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-primary"
                      disabled={!uploadedFile}
                      onClick={() => {
                        setAddFarmModalStep(4);
                      }}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Upload CSV File */}
              {addFarmModalStep === 3 && selectedUploadMethod === 'CSV' && (
                <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                  <div>
                    {selectedPolygonCategory.toLowerCase() === 'terrace garden' ? (
                      <>
                        <a
                          href="./terrace_garden_sample.csv"
                          download="terrace_garden_sample.csv"
                          style={{color: 'var(--primary)', textDecoration: 'underline'}}
                        >
                          Download sample CSV file for Terrace Garden here
                        </a>
                        <p style={{fontSize: '12px', color: 'var(--text-2)', marginTop: '8px', fontStyle: 'italic'}}>
                          Note: Terrace Garden requires only one coordinate point. Download this sample file, replace the coordinate with your own, and then proceed with the upload
                        </p>
                      </>
                    ) : selectedPolygonCategory.toLowerCase() === 'aquaculture' ? (
                      <>
                        <a
                          href="./aquaculture_sample.csv"
                          download="aquaculture_sample.csv"
                          style={{color: 'var(--primary)', textDecoration: 'underline'}}
                        >
                          Download sample CSV file for Aquaculture here
                        </a>
                        <p style={{fontSize: '12px', color: 'var(--text-2)', marginTop: '8px', fontStyle: 'italic'}}>
                          Note: Download this sample file, replace the coordinates with your own, and then proceed with the upload
                        </p>
                      </>
                    ) : (
                      <>
                        <a
                          href="/sample_coordinates.csv"
                          download="sample_coordinates.csv"
                          style={{color: 'var(--primary)', textDecoration: 'underline'}}
                        >
                          Download sample CSV file format here
                        </a>
                        <p style={{fontSize: '12px', color: 'var(--text-2)', marginTop: '8px', fontStyle: 'italic'}}>
                          Note: Please download the sample CSV file provided here. Replace the sample coordinates in the downloaded file with your own coordinates, and then proceed with the upload
                        </p>
                      </>
                    )}
                  </div>

                  <div
                    style={{
                      border: '2px dashed',
                      borderColor: isCsvDragging ? 'var(--primary)' : 'var(--border)',
                      borderRadius: '8px',
                      padding: '32px',
                      textAlign: 'center',
                      cursor: 'pointer',
                      backgroundColor: isCsvDragging ? 'var(--primary-bg)' : 'var(--bg-2)'
                    }}
                    onDragOver={(e) => { e.preventDefault(); setIsCsvDragging(true); }}
                    onDragLeave={(e) => { e.preventDefault(); setIsCsvDragging(false); }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsCsvDragging(false);
                      const file = e.dataTransfer.files[0];
                      if (file && file.name.endsWith('.csv')) {
                        setCsvUploadedFile(file);
                        setExtractedCoordinates('');
                        parseCSVFile(file);
                      } else {
                        toast.error('Please upload a .csv file');
                      }
                    }}
                    onClick={() => document.getElementById('csv-file-input').click()}
                  >
                    <input
                      id="csv-file-input"
                      type="file"
                      accept=".csv"
                      style={{display: 'none'}}
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setCsvUploadedFile(file);
                          setExtractedCoordinates('');
                          parseCSVFile(file);
                        }
                      }}
                    />
                    {csvUploadedFile ? (
                      <div>
                        <div style={{fontSize: '14px', fontWeight: '500', marginBottom: '8px'}}>
                          {csvUploadedFile.name}
                        </div>
                        <div style={{fontSize: '12px', color: 'var(--text-2)'}}>
                          {(csvUploadedFile.size / 1024).toFixed(2)} KB
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div style={{fontSize: '16px', fontWeight: '500', marginBottom: '8px'}}>
                          Drag and drop your CSV file here
                        </div>
                        <div style={{fontSize: '12px', color: 'var(--text-2)'}}>
                          or click to browse
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{display: 'flex', gap: '8px', justifyContent: 'flex-end'}}>
                    <button
                      className="btn btn-ghost"
                      onClick={() => { setShowAddFarmModal(false); setAddFarmModalStep(0); setSelectedPolygonCategory(''); setSelectedUploadMethod(''); setCsvUploadedFile(null); setSelectedFarmer(null); setFarmerSearchQuery(''); }}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-primary"
                      disabled={!csvUploadedFile}
                      onClick={() => {
                        setAddFarmModalStep(4);
                      }}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}

              {/* Step 4: Farm Details Form */}
              {addFarmModalStep === 4 && (
                <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                  <div className="form-group">
                    <label>
                      {selectedPolygonCategory.toLowerCase() === 'aquaculture' 
                        ? 'Aquaculture Name' 
                        : selectedPolygonCategory.toLowerCase() === 'polyhouse'
                        ? 'Polyhouse Name'
                        : selectedPolygonCategory.toLowerCase() === 'terrace garden'
                        ? 'Garden Name'
                        : 'Farm Name'}
                    </label>
                    {selectedFarmer && (
                      <div style={{fontSize: '13px', color: 'var(--text-2)', marginBottom: '8px'}}>
                        Farmer: {selectedFarmer.name} ({selectedFarmer.user_id || selectedFarmer.userId || selectedFarmer.id})
                      </div>
                    )}
                    <input
                      type="text"
                      value={farmName}
                      onChange={(e) => setFarmName(e.target.value)}
                      placeholder={
                        selectedPolygonCategory.toLowerCase() === 'aquaculture' 
                          ? 'Enter aquaculture name' 
                          : selectedPolygonCategory.toLowerCase() === 'polyhouse'
                          ? 'Enter polyhouse name'
                          : selectedPolygonCategory.toLowerCase() === 'terrace garden'
                          ? 'Enter garden name'
                          : 'Enter farm name'
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Polygon Category</label>
                    <input
                      type="text"
                      value={selectedPolygonCategory}
                      disabled
                      style={{backgroundColor: 'var(--bg-2)', cursor: 'not-allowed'}}
                    />
                  </div>

                  {selectedPolygonCategory.toLowerCase() !== 'aquaculture' && (
                    <>
                      {selectedPolygonCategory.toLowerCase() === 'pasture' ? (
                        <div className="form-group">
                          <label>Crop Type</label>
                          <div style={{padding: '9px 10px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '14px', backgroundColor: 'var(--bg-2)'}}>
                            pasture
                          </div>
                        </div>
                      ) : (
                        <div className="form-group">
                          <label>Crop Type</label>
                          <select
                            value={cropType}
                            onChange={(e) => handleCropTypeChange(e.target.value)}
                            disabled={loadingCrops}
                          >
                            <option value="">
                              {loadingCrops ? 'Loading crops...' : 'Select crop type'}
                            </option>
                            {cropsList.map((crop) => (
                              <option key={crop} value={crop}>
                                {crop.replace(/_/g, ' ')}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="form-group">
                        <label>Variety</label>
                        {varietiesList.length > 0 ? (
                          <select
                            value={variety}
                            onChange={(e) => setVariety(e.target.value)}
                          >
                            <option value="">Select variety</option>
                            {varietiesList.map((varietyItem) => (
                              <option key={varietyItem} value={varietyItem}>
                                {varietyItem}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={variety}
                            onChange={(e) => setVariety(e.target.value)}
                            placeholder="Enter variety"
                          />
                        )}
                      </div>

                      <div className="form-group">
                        <label>Sowing Date</label>
                        <input
                          type="date"
                          value={sowingDate}
                          onChange={(e) => setSowingDate(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label>Irrigation</label>
                        <div style={{display: 'flex', gap: '16px', marginTop: '8px'}}>
                          <label style={{display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer'}}>
                            <input
                              type="radio"
                              name="irrigation"
                              value="rainfed"
                              checked={irrigation === 'rainfed'}
                              onChange={(e) => setIrrigation(e.target.value)}
                            />
                            <span>Rainfed</span>
                          </label>
                          <label style={{display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer'}}>
                            <input
                              type="radio"
                              name="irrigation"
                              value="irrigated"
                              checked={irrigation === 'irrigated'}
                              onChange={(e) => setIrrigation(e.target.value)}
                            />
                            <span>Irrigated</span>
                          </label>
                        </div>
                      </div>
                    </>
                  )}

                  <div style={{display: 'flex', gap: '8px', justifyContent: 'flex-end'}}>
                    <button 
                      className="btn btn-ghost" 
                      onClick={() => { setShowAddFarmModal(false); setAddFarmModalStep(1); setSelectedPolygonCategory(''); setSelectedUploadMethod(''); setUploadedFile(null); setFarmName(''); setCropType(''); setVariety(''); setSowingDate(''); setIrrigation(''); }}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-primary"
                      disabled={
                        selectedPolygonCategory.toLowerCase() === 'aquaculture'
                          ? (!farmName || isFetchingFarmerApiKey || isAddFarmSubmitting)
                          : (!farmName || !cropType || !sowingDate || !irrigation || isFetchingFarmerApiKey || isAddFarmSubmitting)
                      }
                      onClick={() => handleAddFarmSubmit()}
                    >
                      {isAddFarmSubmitting ? 'Submitting...' : 'Submit'}
                    </button>
                  </div>
                </div>
              )}
            </div>
            {/* Back Button for Steps 1, 2, 3, 4, and 5 */}
            {addFarmModalStep > 0 && (
              <div className="modal-foot">
                <button
                  className="btn btn-ghost"
                  onClick={() => {
                    if (addFarmModalStep === 4) {
                      setAddFarmModalStep(3);
                      setUploadedFile(null);
                    } else if (addFarmModalStep === 3) {
                      setAddFarmModalStep(2);
                      setSelectedUploadMethod('');
                    } else if (addFarmModalStep === 2) {
                      setAddFarmModalStep(1);
                      setSelectedPolygonCategory('');
                    } else if (addFarmModalStep === 1) {
                      setAddFarmModalStep(0);
                      setSelectedFarmer(null);
                      setFarmerSearchQuery('');
                      setSelectedFarmerApiKey('');
                    }
                  }}
                >
                  ← Back
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* DrawFarm Full Screen Modal */}
      {showDrawFarm && (
        <div style={{position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, backgroundColor: '#fff'}}>
          <DrawFarm
            onSubmit={handleDrawFarmSubmit}
            onClose={() => { setShowDrawFarm(false); setAddFarmModalStep(4); }}
            farmerInfo={selectedFarmer}
            polygonCategory={selectedPolygonCategory || 'Farm'}
          />
        </div>
      )}

      {/* Unlock by Form ID Card - Not for manager and partner roles */}
      {currentRole !== 'manager' && currentRole !== 'partner' && (
        <div className="card" style={{marginBottom: '16px', marginLeft: '24px', marginRight: '24px'}}>
        <div className="card-head">
          <span className="card-title">Unlock/Lock Farm by Farm ID</span>
        </div>
        <div className="card-body">
          <div style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
            <div className="two-col">
              <div className="form-group">
                <label>Farm ID</label>
                <input
                  type="text"
                  value={farmId}
                  onChange={(e) => setFarmId(e.target.value)}
                  placeholder={t('enterFarmId')}
                />
              </div>
              <div className="form-group">
                <label>Lock Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="unlock">Unlock</option>
                  <option value="lock">Lock</option>
                </select>
              </div>
            </div>

            {status === 'unlock' && (
              <div className="two-col">
                <div className="form-group">
                  <label>Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                  >
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="upi">UPI</option>
                    <option value="netbanking">Netbanking</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Expiry (in months)</label>
                  <select
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                  >
                    <option value="1">1</option>
                    <option value="6">6</option>
                    <option value="12">12</option>
                    <option value="other">Other</option>
                  </select>
                  {expiry === 'other' && (
                    <input
                      type="text"
                      value={customExpiry}
                      onChange={(e) => setCustomExpiry(e.target.value)}
                      placeholder="Enter custom expiry (e.g. 2)"
                      style={{marginTop: '8px'}}
                    />
                  )}
                </div>
              </div>
            )}

            {status === 'lock' && (
              <p style={{fontSize: '13px', color: 'var(--text-2)', fontStyle: 'italic'}}>
                No payment/expiry required for lock.
              </p>
            )}

            <div style={{display: 'flex', gap: '8px', marginTop: '8px'}}>
              <button
                onClick={handleFormSubmit}
                disabled={formLoading}
                className="btn btn-primary"
              >
                {formLoading ? 'Processing...' : 'Update Status'}
              </button>
            </div>

            {message && (
              <p style={{fontSize: '13px', color: 'var(--green-600)', marginTop: '8px'}}>
                {message}
              </p>
            )}
            {formError && (
              <p style={{fontSize: '13px', color: 'var(--red-600)', marginTop: '8px'}}>
                {formError}
              </p>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Farm Details Table */}
      {farmDetails && farmId.trim() && (
        <div className="card" style={{marginBottom: '16px', marginLeft: '24px', marginRight: '24px'}}>
          <div className="card-head">
            <span className="card-title">{t('farmDetails')}</span>
          </div>
          <div className="card-body">
            <div style={{overflowX: 'auto'}}>
              <table style={{width: '100%', borderCollapse: 'collapse', fontSize: '14px'}}>
                <thead>
                  <tr style={{backgroundColor: 'var(--bg-1)', borderBottom: '1px solid var(--border)'}}>
                    <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)'}}>{t('farmId')}</th>
                    <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)'}}>{t('cropType')}</th>
                    <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)'}}>{t('area')}</th>
                    <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)'}}>{t('district')}</th>
                    <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)'}}>{t('state')}</th>
                    <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)'}}>{t('country')}</th>
                    <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)'}}>{t('timeOfRegistration')}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{borderBottom: '1px solid var(--border)'}}>
                    <td style={{padding: '12px', color: 'var(--text-1)'}}>{farmDetails.farmId}</td>
                    <td style={{padding: '12px', color: 'var(--text-1)'}}>{farmDetails.cropType}</td>
                    <td style={{padding: '12px', color: 'var(--text-1)'}}>{farmDetails.area}</td>
                    <td style={{padding: '12px', color: 'var(--text-1)'}}>{farmDetails.district}</td>
                    <td style={{padding: '12px', color: 'var(--text-1)'}}>{farmDetails.state}</td>
                    <td style={{padding: '12px', color: 'var(--text-1)'}}>{farmDetails.country}</td>
                    <td style={{padding: '12px', color: 'var(--text-1)'}}>{farmDetails.timeOfRegistration}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Farm Details Loading */}
      {farmDetailsLoading && farmId.trim() && (
        <div className="card" style={{marginBottom: '16px', marginLeft: '24px', marginRight: '24px'}}>
          <div className="card-body" style={{textAlign: 'center', padding: '24px'}}>
            <p style={{color: 'var(--text-2)', fontSize: '14px'}}>Loading farm details...</p>
          </div>
        </div>
      )}

      {/* Farm Details Error */}
      {farmDetailsError && farmId.trim() && (
        <div className="card" style={{marginBottom: '16px', marginLeft: '24px', marginRight: '24px'}}>
          <div className="card-body" style={{textAlign: 'center', padding: '24px'}}>
            <p style={{color: 'var(--red-600)', fontSize: '14px'}}>{farmDetailsError}</p>
          </div>
        </div>
      )}

      {/* 50 Recently Added Farms Section - Only for Ops */}
      {currentRole === 'ops' && (
        <div className="card" style={{marginBottom: '16px', marginLeft: '24px', marginRight: '24px'}}>
          <div className="card-head">
            <span className="card-title">{t('recentlyAddedFarm')}</span>
          </div>
          <div className="card-body">
            {opsRecentFarmsLoading && (
              <div style={{textAlign: 'center', padding: '24px'}}>
                <p style={{color: 'var(--text-2)', fontSize: '14px'}}>{t('loadingRecentFarms')}</p>
              </div>
            )}
            {opsRecentFarmsError && (
              <div style={{textAlign: 'center', padding: '24px'}}>
                <p style={{color: 'var(--red-600)', fontSize: '14px'}}>{opsRecentFarmsError}</p>
              </div>
            )}
            {!opsRecentFarmsLoading && !opsRecentFarmsError && opsRecentFarms.length > 0 && (
              <div>
                {(() => {
                  const startIdx = opsActivePage * 10;
                  const endIdx = Math.min(startIdx + 10, opsRecentFarms.length);
                  const groupFarms = opsRecentFarms.slice(startIdx, endIdx);
                  const groupNumber = opsActivePage + 1;

                  return (
                    <div>
                      <div style={{backgroundColor: 'var(--bg-1)', padding: '8px 12px', margin: '8px 0 4px 0', borderRadius: '4px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                        <span style={{fontWeight: '600', color: 'var(--text-1)', fontSize: '13px'}}>
                          {startIdx + 1} to {endIdx} farm ids in {groupNumber}
                        </span>
                        <button
                          onClick={handleDownloadRecentFarms}
                          disabled={opsRecentFarmsLoading || opsRecentFarms.length === 0}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 14px',
                            background: 'var(--green-600)',
                            color: 'white',
                            border: 'none',
                            borderRadius: 'var(--r)',
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: '500',
                            opacity: (opsRecentFarmsLoading || opsRecentFarms.length === 0) ? 0.5 : 1
                          }}
                        >
                          <Download size={14} />
                          Download
                        </button>
                      </div>
                      <div style={{overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%'}}>
                        <table style={{width: '100%', minWidth: '1100px', borderCollapse: 'collapse', fontSize: '14px'}}>
                          <thead>
                            <tr style={{backgroundColor: 'var(--bg-1)', borderBottom: '1px solid var(--border)'}}>
                              <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{t('farmId')}</th>
                              <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{t('farmName')}</th>
                              <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{t('clientId')}</th>
                              <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{t('farmerDetails')}</th>
                              <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{t('region')}</th>
                              <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{t('area')}</th>
                              <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{t('plan')}</th>
                              <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{t('addedTime')}</th>
                              <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{t('status')}</th>
                              <th style={{padding: '12px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{t('action')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {groupFarms.map((farm, index) => (
                              <tr key={startIdx + index} style={{borderBottom: '1px solid var(--border)'}}>
                                <td style={{padding: '12px', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{farm.farmId}</td>
                                <td style={{padding: '12px', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{farm.farmName}</td>
                                <td style={{padding: '12px', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{farm.clientId || farm.client_id || farm.user_id || farm.userId || 'N/A'}</td>
                                <td style={{padding: '12px', color: 'var(--text-1)', minWidth: '150px'}}>
                                  {farm.farmerDetails && typeof farm.farmerDetails === 'object' ? (
                                    <div>
                                      <div style={{fontWeight: '500'}}>{farm.farmerDetails.farmer_name || farm.farmerDetails.name || 'N/A'}</div>
                                      {farm.farmerDetails.phone_number && (
                                        <div style={{fontSize: '12px', color: 'var(--text-2, #6b7280)', marginTop: '2px'}}>
                                          {farm.farmerDetails.phone_number}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    farm.farmerDetails || 'N/A'
                                  )}
                                </td>
                                <td style={{padding: '12px', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{farm.region}</td>
                                <td style={{padding: '12px', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{farm.area}</td>
                                <td style={{padding: '12px', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{farm.plan || 'N/A'}</td>
                                <td style={{padding: '12px', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{farm.createdTime}</td>
                                <td style={{padding: '12px', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>{farm.status || 'N/A'}</td>
                                <td style={{padding: '12px', color: 'var(--text-1)', whiteSpace: 'nowrap'}}>
                                  {String(farm.status).toLowerCase() === 'locked' ? (
                                    <button
                                      onClick={() => unlockRecentFarm(farm.farmId)}
                                      disabled={formLoading}
                                      className="btn btn-primary btn-sm"
                                      style={{fontSize: '12px', padding: '6px 12px', height: '32px', cursor: formLoading ? 'not-allowed' : 'pointer'}}
                                    >
                                      {formLoading ? '...' : t('unlock')}
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => lockRecentFarm(farm.farmId)}
                                      disabled={formLoading}
                                      className="btn btn-danger btn-sm"
                                      style={{fontSize: '12px', padding: '6px 12px', height: '32px', cursor: formLoading ? 'not-allowed' : 'pointer'}}
                                    >
                                      {formLoading ? '...' : t('lock')}
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {/* Pagination Buttons */}
                      <div style={{display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '16px', padding: '8px', backgroundColor: 'var(--bg-1)', borderRadius: '4px', border: '1px solid var(--border)'}}>
                        {Array.from({ length: Math.ceil(opsRecentFarms.length / 10) }, (_, index) => (
                          <button
                            key={index}
                            onClick={() => setOpsActivePage(index)}
                            className="btn btn-sm"
                            style={{
                              padding: '6px 12px',
                              fontSize: '14px',
                              borderRadius: '20px',
                              backgroundColor: opsActivePage === index ? '#2d7a3d' : '#ffffff',
                              color: opsActivePage === index ? '#ffffff' : '#333333',
                              border: opsActivePage === index ? 'none' : '1px solid #cccccc',
                              cursor: 'pointer',
                              fontWeight: opsActivePage === index ? '600' : '400',
                              minWidth: '36px',
                              height: '36px',
                              transition: 'all 0.2s ease'
                            }}
                          >
                            {index + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
            {!opsRecentFarmsLoading && !opsRecentFarmsError && opsRecentFarms.length === 0 && (
              <div style={{textAlign: 'center', padding: '24px'}}>
                <p style={{color: 'var(--text-2)', fontSize: '14px'}}>{t('noRecentlyAddedFarms')}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Search Farm Card - Only for Client, Manager, and Partner */}
      {(currentRole === 'client' || currentRole === 'manager' || currentRole === 'partner') && (
        <div className="card" style={{marginBottom: '16px', marginLeft: '24px', marginRight: '24px'}}>
          <div className="card-head">
            <span className="card-title">{t('searchFarm')}</span>
          </div>
          <div className="card-body" style={{padding: '16px'}}>
            <div style={{display: 'flex', gap: '8px'}}>
              <input
                type="text"
                placeholder={t('enterFarmId')}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (!e.target.value.trim()) {
                    setSearchResult(null);
                    setFarmDetailsError('');
                  }
                }}
                onKeyPress={(e) => e.key === 'Enter' && handleSearchFarm()}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  border: '1px solid var(--border)',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
              <button
                onClick={handleSearchFarm}
                disabled={searchLoading}
                className="btn btn-primary"
                style={{padding: '8px 16px'}}
              >
                {searchLoading ? `${searchProgress}%` : t('search')}
              </button>
            </div>

            {/* Search Progress Indicator */}
            {searchLoading && (
              <div style={{marginTop: '16px'}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px'}}>
                  <span style={{fontSize: '13px', color: 'var(--text-2)'}}>{t('searchingFarm')}</span>
                  <span style={{fontSize: '13px', fontWeight: '600', color: 'var(--text-1)'}}>{searchProgress}%</span>
                </div>
                <div style={{
                  width: '100%',
                  height: '8px',
                  backgroundColor: '#e5e7eb',
                  borderRadius: '4px',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    width: `${searchProgress}%`,
                    height: '100%',
                    backgroundColor: '#2d7a3d',
                    borderRadius: '4px',
                    transition: 'width 0.3s ease-in-out'
                  }} />
                </div>
              </div>
            )}
            
            {/* Search Result */}
            {searchResult && (
              <div style={{marginTop: '16px', overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%'}}>
                <table style={{width: '100%', minWidth: '950px', borderCollapse: 'collapse', fontSize: '16px'}}>
                  <thead>
                    <tr style={{borderBottom: '1px solid var(--border)'}}>
                      <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('farmId')}</th>
                      <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('farmName')}</th>
                      <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('farmerDetails')}</th>
                      <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('region')}</th>
                      <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('area')}</th>
                      <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('plan')}</th>
                      <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('cropType')}</th>
                      <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('status')}</th>
                      <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', width: '100px', whiteSpace: 'nowrap'}}>{t('action')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{borderBottom: '1px solid var(--border)'}}>
                      <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{searchResult.farmId || searchResult.farm_id || 'N/A'}</td>
                      <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{searchResult.farmName || searchResult.farm_name || 'N/A'}</td>
                      <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', minWidth: '150px'}}>
                        {searchResult.farmerDetails && typeof searchResult.farmerDetails === 'object' ? (
                          <div>
                            {(searchResult.farmerDetails.farmer_name || searchResult.farmerDetails.name) && (
                              <div style={{fontWeight: '500'}}>{searchResult.farmerDetails.farmer_name || searchResult.farmerDetails.name}</div>
                            )}
                            {searchResult.farmerDetails.phone_number && (
                              <div style={{
                                fontSize: (searchResult.farmerDetails.farmer_name || searchResult.farmerDetails.name) ? '12px' : '14px',
                                color: (searchResult.farmerDetails.farmer_name || searchResult.farmerDetails.name) ? 'var(--text-2, #6b7280)' : 'var(--text-1)',
                                marginTop: (searchResult.farmerDetails.farmer_name || searchResult.farmerDetails.name) ? '2px' : '0px'
                              }}>
                                {searchResult.farmerDetails.phone_number}
                              </div>
                            )}
                            {!searchResult.farmerDetails.farmer_name && !searchResult.farmerDetails.name && !searchResult.farmerDetails.phone_number && 'N/A'}
                          </div>
                        ) : (
                          searchResult.farmerDetails || 'N/A'
                        )}
                      </td>
                      <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{searchResult.region || searchResult.district || 'N/A'}</td>
                      <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{searchResult.area || 'N/A'}</td>
                      <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{searchResult.plan || 'N/A'}</td>
                      <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{searchResult.cropType || searchResult.croptype || 'N/A'}</td>
                      <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{searchResult.status || 'N/A'}</td>
                      <td style={{padding: '10px 16px'}}>
                        <div style={{display: 'flex', gap: '8px', alignItems: 'center'}}>
                          {String(searchResult.status).toLowerCase() === 'locked' ? (
                            <button
                              onClick={() => {
                                console.log('Unlock button clicked for search result - Farm ID:', searchResult.farmId || searchResult.farm_id);
                                unlockRecentFarm(searchResult.farmId || searchResult.farm_id);
                              }}
                              disabled={formLoading}
                              className="btn btn-primary btn-sm"
                              style={{fontSize: '12px', padding: '6px 12px', height: '32px', width: '80px'}}
                            >
                              {formLoading ? '...' : 'Unlock'}
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setFarmToLock(searchResult.farmId || searchResult.farm_id);
                                setShowLockConfirmModal(true);
                              }}
                              disabled={formLoading}
                              className="btn btn-danger btn-sm"
                              style={{fontSize: '12px', padding: '6px 12px', height: '32px', width: '80px', fontWeight: 'bold'}}
                            >
                              {formLoading ? '...' : 'Lock'}
                            </button>
                          )}
                          <button
                            onClick={() => {
                              openDeleteModal(searchResult.farmId || searchResult.farm_id, 0);
                            }}
                            disabled={formLoading || (searchResult.status && String(searchResult.status).toLowerCase() === 'unlocked')}
                            className="btn btn-danger btn-sm"
                            style={{fontSize: '12px', padding: '6px 12px', height: '32px', width: '80px', cursor: (formLoading || (searchResult.status && String(searchResult.status).toLowerCase() === 'unlocked')) ? 'not-allowed' : 'pointer'}}
                          >
                            {t('delete')}
                          </button>
                          {(currentRole === 'partner' || currentRole === 'manager') && (
                            <button
                              onClick={async () => {
                                setFeatureFarmId(searchResult.farmId || searchResult.farm_id);
                                setFeatureClientId(searchResult.clientId);
                                setFeatureFarmStatus(searchResult.status);

                                // Fetch farm category from farm details API
                                try {
                                  const apiUrl = import.meta.env.VITE_FARM_DETAILS_API_URL + `?farm_id=${searchResult.farmId || searchResult.farm_id}`;
                                  const response = await fetch(apiUrl, {
                                    method: 'GET',
                                    headers: {
                                      'Content-Type': 'application/json'
                                    }
                                  });

                                  if (response.ok) {
                                    const data = await response.json();
                                    if ((data.status === 'Success' || data.success) && data.data) {
                                      const farmArray = Array.isArray(data.data) ? data.data : [data.data];
                                      const farmInfo = farmArray[0] || {};
                                      setFeatureFarmCategory(farmInfo.category || farmInfo.Category || '');
                                      // Extract plan duration from plan field
                                      const plan = farmInfo.plan || '';
                                      console.log('Farm plan from search:', plan);
                                      setFeatureFarmPlan(plan);
                                      // Extract unlock date from created_time or unlock_date
                                      const unlockDate = farmInfo.created_time || farmInfo.unlock_date || '';
                                      console.log('Farm unlock date:', unlockDate);
                                      setFeatureFarmUnlockDate(unlockDate);
                                    }
                                  }
                                } catch (error) {
                                  console.error('Error fetching farm category:', error);
                                  setFeatureFarmCategory('');
                                  setFeatureFarmPlan('6');
                                }

                                openModal('feature-dashboard');
                              }}
                              style={{
                                background: 'transparent',
                                border: '1px solid var(--border)',
                                borderRadius: '6px',
                                padding: '6px 8px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                height: '32px',
                                width: '32px'
                              }}
                            title="Features"
                          >
                              <MoreVertical size={16} style={{color: 'var(--text-2)'}} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
            
            {farmDetailsError && searchQuery && (
              <div style={{marginTop: '16px', padding: '12px', backgroundColor: '#fee2e2', borderRadius: '8px', border: '1px solid #fecaca'}}>
                <p style={{color: '#dc2626', fontSize: '14px'}}>{farmDetailsError}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recently Added Farms Table - Only for Client, Manager, and Partner */}
      {(currentRole === 'client' || currentRole === 'manager' || currentRole === 'partner') && (
        <div className="card" style={{marginBottom: '16px', marginLeft: '24px', marginRight: '24px'}}>
          <div className="card-head" style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
            <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%'}}>
              <span className="card-title">{t('top50Farms')}</span>
            </div>
            <div style={{display: 'flex', gap: '8px'}}>
              <button
                className={`btn btn-sm ${selectedView === 'added' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  setSelectedView('added');
                  fetchRecentFarms();
                }}
                style={{flex: 1, padding: '4px 12px', fontSize: '12px'}}
              >
                {t('addedFarms')}
              </button>
              <button
                className={`btn btn-sm ${selectedView === 'expiring' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  setSelectedView('expiring');
                  fetchExpiringFarms();
                }}
                style={{flex: 1, padding: '4px 12px', fontSize: '12px'}}
              >
                {t('expiringFarms')}
              </button>
            </div>
          </div>
          <div className="card-body" style={{padding: '16px'}}>
            {selectedView === 'added' && recentFarmsLoading && (
              <div style={{textAlign: 'center', padding: '24px'}}>
                <p style={{color: 'var(--text-2)', fontSize: '14px'}}>{t('loadingRecentFarms')}</p>
              </div>
            )}
            
            {selectedView === 'expiring' && expiringFarmsLoading && (
              <div style={{textAlign: 'center', padding: '24px'}}>
                <p style={{color: 'var(--text-2)', fontSize: '14px'}}>{t('loadingExpiringFarms')}</p>
              </div>
            )}
            
            {selectedView === 'added' && recentFarmsError && (
              <div style={{textAlign: 'center', padding: '24px'}}>
                <p style={{color: 'var(--red-600)', fontSize: '14px'}}>{recentFarmsError}</p>
              </div>
            )}
            
            {selectedView === 'expiring' && expiringFarmsError && (
              <div style={{textAlign: 'center', padding: '24px'}}>
                <p style={{color: 'var(--red-600)', fontSize: '14px'}}>{expiringFarmsError}</p>
              </div>
            )}
            
            {!recentFarmsLoading && !expiringFarmsLoading && !recentFarmsError && !expiringFarmsError && 
             ((selectedView === 'added' && recentFarms.length > 0) || (selectedView === 'expiring' && expiringFarms.length > 0)) && (
              <div>
                {/* Show only the selected farm group */}
                {(() => {
                  const currentFarms = selectedView === 'added' ? recentFarms : expiringFarms;
                  const startIdx = activePage * 10;
                  const endIdx = Math.min(startIdx + 10, currentFarms.length);
                  const groupFarms = currentFarms.slice(startIdx, endIdx);
                  const groupNumber = activePage + 1;

                  return (
                    <div>
                      <div style={{backgroundColor: 'var(--bg-1)', padding: '8px 12px', margin: '8px 0 4px 0', borderRadius: '4px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                        <span style={{fontWeight: '600', color: 'var(--text-1)', fontSize: '13px'}}>
                          {startIdx + 1} to {endIdx} farm ids in {groupNumber}
                        </span>
                        {(currentRole === 'manager' || currentRole === 'partner') && (
                          <button
                            onClick={handleDownloadRecentFarms}
                            disabled={recentFarmsLoading || (selectedView === 'added' && recentFarms.length === 0) || (selectedView === 'expiring' && expiringFarms.length === 0)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '6px 14px',
                              background: 'var(--green-600)',
                              color: 'white',
                              border: 'none',
                              borderRadius: 'var(--r)',
                              cursor: 'pointer',
                              fontSize: '13px',
                              fontWeight: '500',
                              opacity: (recentFarmsLoading || (selectedView === 'added' && recentFarms.length === 0) || (selectedView === 'expiring' && expiringFarms.length === 0)) ? 0.5 : 1
                            }}
                          >
                            <Download size={14} />
                            Download
                          </button>
                        )}
                      </div>
                      <div style={{overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%'}}>
                        <table style={{width: '100%', minWidth: '1100px', borderCollapse: 'collapse', fontSize: '14px'}}>
                          <thead>
                            <tr style={{borderBottom: '1px solid var(--border)'}}>
                              <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('farmId')}</th>
                              <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('farmName')}</th>
                              <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('clientId')}</th>
                              <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('farmerDetails')}</th>
                              <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('region')}</th>
                              <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('area')}</th>
                              <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('plan')}</th>
                              <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{selectedView === 'added' ? t('addedTime') : t('expiryTime')}</th>
                              {selectedView === 'added' && (
                                <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('status')}</th>
                              )}
                              {currentRole === 'partner' && (
                                <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{t('adminName')}</th>
                              )}
                              {selectedView === 'added' && (
                                <th style={{padding: '10px 16px', textAlign: 'left', fontWeight: '600', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap', minWidth: '220px'}}>{t('action')}</th>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {groupFarms.map((farm, index) => (
                              <tr key={startIdx + index} style={{borderBottom: '1px solid var(--border)'}}>
                                <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{farm.farmId}</td>
                                <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{farm.farmName}</td>
                                <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{farm.clientId || farm.farmer_client_id || farm.client_id || farm.user_id || farm.userId || 'N/A'}</td>
                                <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', minWidth: '150px'}}>
                                  {farm.farmerDetails && typeof farm.farmerDetails === 'object' ? (
                                    <div>
                                      {(farm.farmerDetails.farmer_name || farm.farmerDetails.name) && (
                                        <div style={{fontWeight: '500'}}>{farm.farmerDetails.farmer_name || farm.farmerDetails.name}</div>
                                      )}
                                      {farm.farmerDetails.phone_number && (
                                        <div style={{
                                          fontSize: (farm.farmerDetails.farmer_name || farm.farmerDetails.name) ? '12px' : '14px',
                                          color: (farm.farmerDetails.farmer_name || farm.farmerDetails.name) ? 'var(--text-2, #6b7280)' : 'var(--text-1)',
                                          marginTop: (farm.farmerDetails.farmer_name || farm.farmerDetails.name) ? '2px' : '0px'
                                        }}>
                                          {farm.farmerDetails.phone_number}
                                        </div>
                                      )}
                                      {!farm.farmerDetails.farmer_name && !farm.farmerDetails.name && !farm.farmerDetails.phone_number && 'N/A'}
                                    </div>
                                  ) : (
                                    farm.farmerDetails || 'N/A'
                                  )}
                                </td>
                                <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{farm.region}</td>
                                <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{farm.area}</td>
                                <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{farm.plan || 'N/A'}</td>
                                <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{selectedView === 'added' ? farm.createdTime : farm.expiryTime}</td>
                                {selectedView === 'added' && (
                                  <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{farm.status}</td>
                                )}
                                {currentRole === 'partner' && (
                                  <td style={{padding: '10px 16px', color: 'var(--text-1)', fontSize: '14px', whiteSpace: 'nowrap'}}>{farm.adminName || 'N/A'}</td>
                                )}
                                {selectedView === 'added' && (
                                  <td style={{padding: '10px 16px', whiteSpace: 'nowrap'}}>
                                    <div style={{display: 'flex', gap: '8px', alignItems: 'center'}}>
                                      {String(farm.status).toLowerCase() === 'locked' ? (
                                        <button
                                          onClick={() => {
                                            console.log('Unlock button clicked - Role:', currentRole, 'Status:', farm.status, 'Farm ID:', farm.farmId);
                                            unlockRecentFarm(farm.farmId);
                                          }}
                                          disabled={formLoading}
                                          className="btn btn-primary btn-sm"
                                          style={{fontSize: '12px', padding: '6px 12px', height: '32px', width: '80px'}}
                                        >
                                          {formLoading ? '...' : t('unlock')}
                                        </button>
                                      ) : (
                                        <button
                                          onClick={() => {
                                            setFarmToLock(farm.farmId);
                                            setShowLockConfirmModal(true);
                                          }}
                                          disabled={formLoading}
                                          className="btn btn-danger btn-sm"
                                          style={{fontSize: '12px', padding: '6px 12px', height: '32px', width: '80px', fontWeight: 'bold'}}
                                        >
                                          {formLoading ? '...' : t('lock')}
                                        </button>
                                      )}
                                      <button
                                        onClick={() => {
                                          console.log('Delete button clicked - Role:', currentRole, 'Status:', farm.status, 'Farm ID:', farm.farmId);
                                          openDeleteModal(farm.farmId, startIdx + index);
                                        }}
                                        disabled={formLoading || (currentRole === 'manager' && String(farm.status).toLowerCase() === 'unlocked')}
                                        className="btn btn-danger btn-sm"
                                        style={{fontSize: '12px', padding: '6px 12px', height: '32px', width: '80px', cursor: (currentRole === 'manager' && String(farm.status).toLowerCase() === 'unlocked') ? 'not-allowed' : 'pointer', opacity: (currentRole === 'manager' && String(farm.status).toLowerCase() === 'unlocked') ? 0.5 : 1}}
                                      >
                                        {t('delete')}
                                      </button>
                                      {(currentRole === 'partner' || currentRole === 'manager') && (
                                        <button
                                          onClick={async () => {
                                            setFeatureFarmId(farm.farmId);
                                            setFeatureFarmStatus(farm.status);

                                            // Fetch clientId, category and plan from farm details API
                                            try {
                                              const apiUrl = import.meta.env.VITE_FARM_DETAILS_API_URL + `?farm_id=${farm.farmId}`;
                                              const response = await fetch(apiUrl, {
                                                method: 'GET',
                                                headers: {
                                                  'Content-Type': 'application/json'
                                                }
                                              });

                                              if (response.ok) {
                                                const data = await response.json();
                                                if ((data.status === 'Success' || data.success) && data.data) {
                                                  const farmArray = Array.isArray(data.data) ? data.data : [data.data];
                                                  const farmInfo = farmArray[0] || {};
                                                  setFeatureClientId(farmInfo.farmer_client_id || farmInfo.client_id || farmInfo.clientId || farm.clientId || undefined);
                                                  setFeatureFarmCategory(farmInfo.category || farmInfo.Category || '');
                                                  // Extract plan duration from plan field
                                                  const plan = farmInfo.plan || '';
                                                  console.log('Farm plan:', plan);
                                                  setFeatureFarmPlan(plan);
                                                  // Extract unlock date from created_time or unlock_date
                                                  const unlockDate = farmInfo.created_time || farmInfo.unlock_date || '';
                                                  console.log('Farm unlock date:', unlockDate);
                                                  setFeatureFarmUnlockDate(unlockDate);
                                                }
                                              }
                                            } catch (error) {
                                              console.error('Error fetching farm details:', error);
                                              setFeatureClientId(farm.clientId || undefined);
                                              setFeatureFarmCategory('');
                                              setFeatureFarmPlan('6');
                                            }

                                            openModal('feature-dashboard');
                                          }}
                                          style={{
                                            background: 'transparent',
                                            border: '1px solid var(--border)',
                                            borderRadius: '6px',
                                            padding: '6px 8px',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            height: '32px',
                                            width: '32px'
                                          }}
                                          title="Features"
                                        >
                                          <MoreVertical size={16} style={{color: 'var(--text-2)'}} />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      
                      {/* Pagination Buttons */}
                      <div style={{display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '16px', padding: '8px', backgroundColor: 'var(--bg-1)', borderRadius: '4px', border: '1px solid var(--border)'}}>
                        {Array.from({ length: Math.ceil(currentFarms.length / 10) }, (_, index) => (
                          <button
                            key={index}
                            onClick={() => setActivePage(index)}
                            className="btn btn-sm"
                            style={{
                              padding: '6px 12px',
                              fontSize: '14px',
                              borderRadius: '20px',
                              backgroundColor: activePage === index ? '#2d7a3d' : '#ffffff',
                              color: activePage === index ? '#ffffff' : '#333333',
                              border: activePage === index ? 'none' : '1px solid #cccccc',
                              cursor: 'pointer',
                              fontWeight: activePage === index ? '600' : '400',
                              minWidth: '36px',
                              height: '36px',
                              transition: 'all 0.2s ease'
                            }}
                          >
                            {index + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
            
            {!recentFarmsLoading && !expiringFarmsLoading && !recentFarmsError && !expiringFarmsError && 
             ((selectedView === 'added' && recentFarms.length === 0) || (selectedView === 'expiring' && expiringFarms.length === 0)) && (
              <div style={{textAlign: 'center', padding: '24px'}}>
                <p style={{color: 'var(--text-2)', fontSize: '14px'}}>No farms found</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Feature Dashboard Modal */}
      {modalOpen === 'feature-dashboard' && (
        <FeatureDashboard 
          onClose={() => {
            setModalOpen(null);
            setFeatureFarmId(null);
            setFeatureClientId(null);
            setFeatureFarmStatus(null);
            setFeatureFarmCategory(null);
            setFeatureFarmPlan(null);
            setFeatureFarmUnlockDate(null);
          }} 
          onFeatureSelect={(featureKey) => {
            setModalOpen(null);
            setFeatureModalOpen(featureKey);
          }}
          farmStatus={featureFarmStatus}
          farmCategory={featureFarmCategory}
        />
      )}

      {/* Specific Feature Modals */}
      {featureModalOpen === 'farmMap' && <FarmMap onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} />}
      {featureModalOpen === 'weather' && <Weather onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} />}
      {featureModalOpen === 'cropCalendar' && <CropCalendar onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} />}
      {featureModalOpen === 'pestAndDisease' && <PestAndDisease onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} />}
      {featureModalOpen === 'soilMoisture' && <SoilMoisture onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} />}
      {featureModalOpen === 'cropHealth' && <CropHealth onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} farmCategory={featureFarmCategory} />}
      {featureModalOpen === 'lswi' && <LSWI onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} />}
      {featureModalOpen === 'irrigation' && <Irrigation onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} />}
      {featureModalOpen === 'soilReport' && <SoilReport onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); setFeatureFarmPlan(null); setFeatureFarmUnlockDate(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} farmPlan={featureFarmPlan} farmUnlockDate={featureFarmUnlockDate} />}
      {featureModalOpen === 'imageAdvisory' && <ImageAdvisory onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} />}
      {featureModalOpen === 'ndci' && <NDCI onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} />}
      {featureModalOpen === 'ndti' && <NDTI onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} />}
      {featureModalOpen === 'timeSeries' && <TimeSeries onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} farmId={featureFarmId} clientId={featureClientId} />}
      {featureModalOpen === 'guideline' && <Guideline onClose={() => { setFeatureModalOpen(null); setFeatureFarmId(null); setFeatureClientId(null); }} onBack={() => { setFeatureModalOpen(null); setModalOpen('feature-dashboard'); }} />}
    </div>
  );
}
