import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { Search, Filter, Plus, Edit, Trash2, Eye, Phone, Mail, Calendar, MapPin, TrendingUp, Users, DollarSign, Receipt, Activity, ChevronDown, ChevronRight, ChevronLeft, X, Check, Clock, AlertCircle, FileText, Upload, Building2, User, GripVertical, Tag, Briefcase, Globe, Map, CreditCard, MessageSquare, FileEdit, UserCheck, Building, List, ThumbsUp, ThumbsDown, CheckCircle, Download, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import toast from 'react-hot-toast';
import SalesPipelineKanbanBoard from './kanban/SalesPipelineKanbanBoard';

import AccountMultiSelect from './filter/AccountMultiSelect';
import satyuktLogo from '../assets/satyukt.webp';
import axios from 'axios';
import AccountTaskStatusIcon, { updateAccountTaskCache } from './AccountTaskStatusIcon';
import { hasOperationViewAccess, isRestrictedToOwnLeads, filterContactOwnerOptions, canModifyLead } from '../utils/accessControl';

const GREEN_TEAM_POST_ASSIGNMENT_URL = import.meta.env.VITE_GREEN_TEAM_POST_ASSIGNMENT_URL;

// Satyukt Full Page Loading Component (Matching User Mockup)
const SatyuktLoader = ({ message, subtitle }) => (
  <div className="satyukt-full-loader-wrapper">
    <div className="satyukt-logo-spinner-outer">
      <div className="satyukt-logo-spinner-ring" />
      <div className="satyukt-logo-spinner-core">
        <img src={satyuktLogo} alt="Satyukt" className="satyukt-logo-img" />
      </div>
    </div>
    <h2 className="satyukt-loader-headline">
      {message || 'Loading accounts from Satyukt CRM...'}
    </h2>
    <p className="satyukt-loader-subtext">
      {subtitle || 'Fetching your latest accounts. This may take a few seconds.'}
    </p>
    <div className="satyukt-loader-progress-track">
      <div className="satyukt-loader-progress-fill" />
    </div>
    <div className="satyukt-loader-caution">
      <span className="satyukt-dot-green">•</span> Please don't close or refresh this page
    </div>
  </div>
);

// Satyukt Empty State Component (Matching User Mockup)
const SatyuktEmptyState = ({ title, subtitle, onRefresh }) => (
  <div className="satyukt-empty-state-wrapper">
    <div className="satyukt-empty-icon-box">
      <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="20" width="48" height="34" rx="6" fill="#22c55e" fillOpacity="0.15" />
        <path d="M12 24C12 21.7909 13.7909 20 16 20H26L30 24H52C54.2091 24 56 25.7909 56 28V48C56 50.2091 54.2091 52 52 52H12V24Z" fill="#16a34a" />
        <path d="M18 16H30L34 20H46C48.2091 20 50 21.7909 50 24V26H14V20C14 17.7909 15.7909 16 18 16Z" fill="#86efac" />
        <circle cx="40" cy="40" r="9" fill="white" stroke="#0f172a" strokeWidth="3" />
        <line x1="46" y1="46" x2="54" y2="54" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
      </svg>
    </div>
    <h3 className="satyukt-empty-title">{title || 'No accounts to display'}</h3>
    <p className="satyukt-empty-subtext">{subtitle || 'Accounts from Satyukt CRM will appear here.'}</p>
    {onRefresh && (
      <button onClick={onRefresh} className="satyukt-empty-refresh-btn">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="23 4 23 10 17 10" />
          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
        </svg>
        Refresh
      </button>
    )}
  </div>
);



// Robust Date Parser to handle YYYY-MM-DD, DD-MM-YYYY, ISO strings, etc.
const parseDateRobust = (dateStr) => {
  if (!dateStr) return null;
  if (dateStr instanceof Date) return isNaN(dateStr.getTime()) ? null : dateStr;
  const str = String(dateStr).trim();
  if (!str || str === 'Invalid Date' || str === 'undefined' || str === 'null') return null;

  // 1. Try DD-MM-YYYY or DD/MM/YYYY with time or without
  const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/);
  if (dmyMatch) {
    const [, day, month, year, hours = '0', minutes = '0', seconds = '0'] = dmyMatch;
    const d = new Date(Number(year), Number(month) - 1, Number(day), Number(hours), Number(minutes), Number(seconds));
    if (!isNaN(d.getTime())) return d;
  }

  // 2. Try YYYY-MM-DD HH:mm:ss or YYYY-MM-DD HH:mm
  const ymdMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/);
  if (ymdMatch) {
    const [, year, month, day, hours = '0', minutes = '0', seconds = '0'] = ymdMatch;
    const d = new Date(Number(year), Number(month) - 1, Number(day), Number(hours), Number(minutes), Number(seconds));
    if (!isNaN(d.getTime())) return d;
  }

  // 3. Try standard JS Date parsing
  let d = new Date(str.includes(' ') && !str.includes('T') ? str.replace(' ', 'T') : str);
  if (!isNaN(d.getTime())) return d;

  d = new Date(str);
  if (!isNaN(d.getTime())) return d;

  return null;
};

const formatDateSafe = (dateStr, options = { day: 'numeric', month: 'short', year: 'numeric' }, formatType = 'date') => {
  if (!dateStr) return '-';
  const d = parseDateRobust(dateStr);
  if (!d) return (dateStr === 'Invalid Date' ? '-' : dateStr) || '-';
  try {
    return formatType === 'datetime' ? d.toLocaleString('en-IN', options) : d.toLocaleDateString('en-IN', options);
  } catch (err) {
    return dateStr || '-';
  }
};

// Convert date to Indian Standard Time (IST) format: YYYY-MM-DD HH:mm:ss
const toIndianStandardTime = (date) => {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '';

  // Convert to IST (UTC+5:30)
  const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
  const istDate = new Date(d.getTime() + istOffset + (d.getTimezoneOffset() * 60 * 1000));

  const year = istDate.getFullYear();
  const month = String(istDate.getMonth() + 1).padStart(2, '0');
  const day = String(istDate.getDate()).padStart(2, '0');
  const hours = String(istDate.getHours()).padStart(2, '0');
  const minutes = String(istDate.getMinutes()).padStart(2, '0');
  const seconds = String(istDate.getSeconds()).padStart(2, '0');

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

// Top-level Standalone EditableAccountField component to keep DOM input alive across parent state updates (prevents cursor jumping)
const StandaloneEditableAccountField = React.memo(({ label, value, fieldName, type = 'text', required = false, isEditing, editValue, startEditing, saveEdit, cancelEdit }) => {
  const containerRef = React.useRef(null);
  const inputRef = React.useRef(null);
  const isRequired = required || fieldName === 'accountName' || fieldName === 'phoneNumber' || fieldName === 'account_name' || fieldName === 'phone';

  React.useEffect(() => {
    if (isEditing) {
      const handleClickOutside = (event) => {
        if (containerRef.current && !containerRef.current.contains(event.target)) {
          cancelEdit();
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isEditing, cancelEdit]);

  React.useEffect(() => {
    if (isEditing && inputRef.current && document.activeElement !== inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const handleSave = () => {
    const val = inputRef.current ? inputRef.current.value : editValue;
    saveEdit(val);
  };

  return (
    <div ref={containerRef} data-editable-field>
      <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>
        {label} {isRequired && <span style={{ color: '#ef4444', fontWeight: 'bold' }}>*</span>}
      </label>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {isEditing ? (
          <>
            {type === 'textarea' ? (
              <textarea
                ref={inputRef}
                defaultValue={editValue || ''}
                rows={4}
                style={{
                  flex: 1, padding: '6px 8px',
                  border: '1px solid var(--green-600)', borderRadius: 'var(--r)',
                  fontSize: '12px', background: 'var(--surface)', color: 'var(--text)',
                  fontFamily: 'inherit'
                }}
              />
            ) : (
              <input
                ref={inputRef}
                type={type}
                defaultValue={editValue || ''}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave();
                  if (e.key === 'Escape') cancelEdit();
                }}
                style={{
                  flex: 1, padding: '6px 8px',
                  border: '1px solid var(--green-600)', borderRadius: 'var(--r)',
                  fontSize: '12px', background: 'var(--surface)', color: 'var(--text)'
                }}
              />
            )}
            <button onClick={handleSave} style={{ padding: '4px 8px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', fontSize: '10px', cursor: 'pointer' }}><Check size={14} style={{ color: '#ffffff' }} /></button>
            <button onClick={cancelEdit} style={{ padding: '4px 8px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', fontSize: '10px', cursor: 'pointer' }}>✕</button>
          </>
        ) : (
          <div
            style={{
              flex: 1, color: value ? 'var(--text)' : 'var(--text-3)',
              fontStyle: value ? 'normal' : 'italic', minHeight: '20px',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '4px', borderRadius: 'var(--r)', cursor: 'pointer',
              transition: 'background-color 0.2s ease'
            }}
            onClick={() => startEditing(fieldName, value)}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
          >
            <span>{value || 'Not specified'}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              style={{ opacity: 0, transition: 'opacity 0.2s ease' }}
              onMouseEnter={(e) => { e.target.style.opacity = '1'; }}
              onMouseLeave={(e) => { e.target.style.opacity = '0'; }}
            >
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
              <path d="m15 5 4 4" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
});

// Top-level Standalone EditableDealField component to keep DOM input alive across parent state updates (prevents cursor jumping)
const StandaloneEditableDealField = React.memo(({
  label,
  required,
  value,
  fieldName,
  type = 'text',
  options = [],
  isEditing,
  editDealValue,
  setEditDealValue,
  saveDealEdit,
  cancelDealEdit,
  startDealEditing,
  showCustomInput,
  customValue,
  setCustomValue,
  setShowCustomInput,
  predefinedDealTypes,
  setPredefinedDealTypes,
  predefinedDealStages,
  setPredefinedDealStages,
  predefinedContactOwners,
  setPredefinedContactOwners,
  user
}) => {
  const containerRef = React.useRef(null);
  const inputRef = React.useRef(null);
  const customInputRef = React.useRef(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  React.useEffect(() => {
    if (isEditing) {
      const handleClickOutside = (event) => {
        if (containerRef.current && !containerRef.current.contains(event.target)) {
          cancelDealEdit();
          setDropdownOpen(false);
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isEditing, cancelDealEdit]);

  React.useEffect(() => {
    if (isEditing && inputRef.current && document.activeElement !== inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const handleSave = () => {
    let val = inputRef.current ? inputRef.current.value : editDealValue;
    if (type === 'datetime-local' && val && typeof val === 'string' && val.includes('T')) {
      val = val.replace('T', ' ') + (val.split(':').length === 2 ? ':00' : '');
    }
    saveDealEdit(val);
  };

  return (
    <div ref={containerRef} data-editable-field>
      {label && (
        <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>
          {label}
          {(required || ['Deal Name', 'Closing Date', 'Deal Stage', 'Stage', 'Deal Type', 'Probability'].includes(label)) && (
            <span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span>
          )}
        </label>
      )}
      <div style={{ display: 'flex', alignItems: type === 'textarea' ? 'flex-start' : 'center', gap: '8px' }}>
        {isEditing ? (
          <>
            {type === 'select' ? (
              <div style={{ position: 'relative', flex: 1 }}>
                <div data-dropdown="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '6px 8px', background: 'var(--surface)', border: '1px solid var(--green-600)', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '12px', color: 'var(--text)' }}
                  onClick={() => setDropdownOpen(!dropdownOpen)}>
                  <span>{editDealValue || 'Select...'}</span><ChevronDown size={14} />
                </div>
                {dropdownOpen && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 10, marginTop: '4px', maxHeight: '200px', overflowY: 'auto' }}>
                    {options.map(opt => (
                      <button key={opt} onClick={() => { setEditDealValue(opt); setDropdownOpen(false); }}
                        style={{ width: '100%', padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '12px', color: 'var(--text)', borderBottom: '1px solid var(--border-soft)' }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                      >{opt}</button>
                    ))}
                    {(fieldName === 'deal_type' || fieldName === 'deal_stage' || fieldName === 'contact_owner') && (user?.role?.toLowerCase().trim() === 'operation' || user?.role?.toLowerCase().trim() === 'operations') && (
                      <button onClick={() => { if (setShowCustomInput) setShowCustomInput(true); setDropdownOpen(false); }}
                        style={{ width: '100%', padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '12px', fontWeight: '500', color: 'var(--green-600)' }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--green-100)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                      >+ Custom</button>
                    )}
                  </div>
                )}
                {showCustomInput && (
                  <div style={{ marginTop: '8px', padding: '8px', background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--r)' }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <input ref={customInputRef} type="text" defaultValue={customValue} placeholder={`Enter custom ${fieldName.replace('_', ' ')}...`}
                        style={{ flex: 1, padding: '6px 8px', border: '1px solid var(--green-300)', borderRadius: 'var(--r)', fontSize: '12px', background: 'var(--surface)', color: 'var(--text)' }} autoFocus />
                      <button onClick={() => {
                        const val = customInputRef.current ? customInputRef.current.value.trim() : (customValue || '').trim();
                        if (val) {
                          setEditDealValue(val);
                          if (fieldName === 'deal_type' && setPredefinedDealTypes) setPredefinedDealTypes([...predefinedDealTypes, val]);
                          if (fieldName === 'deal_stage' && setPredefinedDealStages) setPredefinedDealStages([...predefinedDealStages, val]);
                          if (fieldName === 'contact_owner' && setPredefinedContactOwners) setPredefinedContactOwners([...predefinedContactOwners, val]);
                          if (setCustomValue) setCustomValue('');
                          if (setShowCustomInput) setShowCustomInput(false);
                        }
                      }}
                        style={{ padding: '6px 12px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', fontSize: '11px', cursor: 'pointer', fontWeight: '500' }}>Apply</button>
                      <button onClick={() => { if (setCustomValue) setCustomValue(''); if (setShowCustomInput) setShowCustomInput(false); }}
                        style={{ padding: '6px 12px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', fontSize: '11px', cursor: 'pointer' }}>Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            ) : (type === 'date' || type === 'datetime-local') ? (
              <input
                ref={inputRef}
                type={type}
                defaultValue={(() => {
                  if (!editDealValue) return '';
                  if (type === 'datetime-local') {
                    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(editDealValue)) return editDealValue.slice(0, 16);
                    if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(editDealValue)) {
                      return editDealValue.trim().replace(/\s+/, 'T').slice(0, 16);
                    }
                    if (/^\d{4}-\d{2}-\d{2}$/.test(editDealValue)) {
                      return `${editDealValue}T00:00`;
                    }
                    const d = new Date(editDealValue);
                    if (!isNaN(d.getTime())) {
                      const yyyy = d.getFullYear();
                      const mm = String(d.getMonth() + 1).padStart(2, '0');
                      const dd = String(d.getDate()).padStart(2, '0');
                      const hh = String(d.getHours()).padStart(2, '0');
                      const min = String(d.getMinutes()).padStart(2, '0');
                      return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
                    }
                    return '';
                  } else {
                    if (/^\d{4}-\d{2}-\d{2}/.test(editDealValue)) return editDealValue.slice(0, 10);
                    const d = new Date(editDealValue);
                    if (!isNaN(d.getTime())) {
                      const yyyy = d.getFullYear();
                      const mm = String(d.getMonth() + 1).padStart(2, '0');
                      const dd = String(d.getDate()).padStart(2, '0');
                      return `${yyyy}-${mm}-${dd}`;
                    }
                    return '';
                  }
                })()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave();
                  if (e.key === 'Escape') cancelDealEdit();
                }}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  border: '1px solid var(--green-600)',
                  borderRadius: 'var(--r)',
                  fontSize: '12px',
                  outline: 'none',
                  background: 'var(--surface)',
                  color: 'var(--text)'
                }}
              />
            ) : type === 'number' ? (
              <input
                ref={inputRef}
                type="number"
                defaultValue={editDealValue || ''}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave();
                  if (e.key === 'Escape') cancelDealEdit();
                }}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  border: '1px solid var(--green-600)',
                  borderRadius: 'var(--r)',
                  fontSize: '12px',
                  outline: 'none',
                  background: 'var(--surface)',
                  color: 'var(--text)'
                }}
              />
            ) : type === 'textarea' ? (
              <textarea
                ref={inputRef}
                defaultValue={editDealValue || ''}
                rows={4}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  border: '1px solid var(--green-600)',
                  borderRadius: 'var(--r)',
                  fontSize: '12px',
                  outline: 'none',
                  resize: 'vertical',
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  fontFamily: 'inherit'
                }}
              />
            ) : (
              <input
                ref={inputRef}
                type={type}
                defaultValue={editDealValue || ''}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave();
                  if (e.key === 'Escape') cancelDealEdit();
                }}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  border: '1px solid var(--green-600)',
                  borderRadius: 'var(--r)',
                  fontSize: '12px',
                  outline: 'none',
                  background: 'var(--surface)',
                  color: 'var(--text)'
                }}
              />
            )}
            <button
              onClick={handleSave}
              style={{
                padding: '4px 8px',
                background: 'var(--green-600)',
                color: 'white',
                border: 'none',
                borderRadius: 'var(--r)',
                fontSize: '10px',
                cursor: 'pointer'
              }}
            >
              <Check size={14} style={{ color: "#ffffff" }} />
            </button>
            <button
              onClick={cancelDealEdit}
              style={{
                padding: '4px 8px',
                background: 'var(--gray-200)',
                color: 'var(--text)',
                border: 'none',
                borderRadius: 'var(--r)',
                fontSize: '10px',
                cursor: 'pointer'
              }}
            >
              ✕
            </button>
          </>
        ) : (
          <div
            onClick={() => startDealEditing(fieldName, value)}
            style={{
              flex: 1,
              padding: '8px 12px',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r)',
              color: value ? 'var(--text)' : 'var(--text-3)',
              fontSize: '12px',
              fontStyle: value ? 'normal' : 'italic',
              minHeight: '20px',
              display: 'flex',
              alignItems: type === 'textarea' ? 'flex-start' : 'center',
              whiteSpace: type === 'textarea' ? 'pre-wrap' : 'normal',
              wordWrap: type === 'textarea' ? 'break-word' : 'normal',
              cursor: 'pointer'
            }}
          >
            {value || '-'}
          </div>
        )}
      </div>
    </div>
  );
});

// Helper to normalize user parameter for backend API
// Returns 'Operation' for accounts users to see same data as operations in sales pipeline
const getApiUserName = (u) => {
  if (typeof u === 'string') return u.trim();
  let name = u?.username || u?.user_name || u?.name || '';
  let role = u?.role || u?.user_role || u?.type || '';

  // Check if user is accounts role
  const isAccountsUser = role && typeof role === 'string' && role.toLowerCase().trim() === 'accounts';

  // If accounts user, return 'Operation' to see same data as operations
  if (isAccountsUser) {
    return 'Operation';
  }

  if (!name) {
    try {
      const stored = localStorage.getItem('sat2farm_auth');
      if (stored) {
        const parsed = JSON.parse(stored);
        name = parsed?.username || parsed?.user_name || parsed?.name || '';
        role = parsed?.role || parsed?.user_role || parsed?.type || '';
        // Check again from stored auth
        const storedIsAccountsUser = role && typeof role === 'string' && role.toLowerCase().trim() === 'accounts';
        if (storedIsAccountsUser) {
          return 'Operation';
        }
      }
    } catch (e) {
      // ignore
    }
  }
  if (!name) {
    name = localStorage.getItem('username') || '';
  }
  return typeof name === 'string' ? name.trim() : String(name || '').trim();
};

// Helper to get actual logged-in username (for audit trail, approvals, etc.)
// Returns the real username without any role-based overrides
const getActualUserName = (u) => {
  if (typeof u === 'string') return u.trim();
  let name = u?.username || u?.user_name || u?.name || '';

  if (!name) {
    try {
      const stored = localStorage.getItem('sat2farm_auth');
      if (stored) {
        const parsed = JSON.parse(stored);
        name = parsed?.username || parsed?.user_name || parsed?.name || '';
      }
    } catch (e) {
      // ignore
    }
  }
  if (!name) {
    name = localStorage.getItem('username') || '';
  }
  return typeof name === 'string' ? name.trim() : String(name || '').trim();
};

export default function Opportunities({ onPageChange, user: propUser }) {
  const { user: authUser } = useAuth();
  const user = propUser || authUser;
  const currentUserName = getApiUserName(user);
  const userRole = (user?.role || user?.user_role || user?.type || '').toLowerCase().trim();
  const isOperationRole = userRole === 'operation' || userRole === 'operations' || userRole === 'ops';
  const isAccountsUser = userRole === 'accounts';
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [totalOpportunities, setTotalOpportunities] = useState(0);

  // Predefined states initialized early for top-level memoization access
  const [predefinedTags, setPredefinedTags] = useState(() => {
    const saved = localStorage.getItem('opportunities_predefinedTags');
    return saved ? JSON.parse(saved) : ['Sat2Farm Recurring', 'Sat2Farm Non Recurring', 'Sat2Farm Exclusivity', 'Sat4Agri', 'Sat4Risk', 'Project', 'WhiteLabelling', 'API Client', 'Positive Response'];
  });

  const [predefinedLeadSources, setPredefinedLeadSources] = useState(() => {
    const saved = localStorage.getItem('opportunities_predefinedLeadSources');
    return saved ? JSON.parse(saved) : ['FB Campaign', 'Website Inbound', 'Sales Inbound', 'Mail Inbound', 'External Referral', 'Cold Call', 'Event', 'LinkedIn Campaign'];
  });

  const [predefinedIndustries, setPredefinedIndustries] = useState(() => {
    const saved = localStorage.getItem('opportunities_predefinedIndustries');
    return saved ? JSON.parse(saved) : ['Farmer', 'FPO', 'NGO', 'Government', 'Enterprise', 'Agri Input', 'Agri Output', 'Agro Technology', 'growth'];
  });

  const [predefinedAccountTypes, setPredefinedAccountTypes] = useState(() => {
    const saved = localStorage.getItem('opportunities_predefinedAccountTypes');
    return saved ? JSON.parse(saved) : ['Sat2Farm Non Recurring', 'Sat2Farm Recurring', 'Sat2Farm Exclusivity', 'Sat4Agri', 'Sat4Risk', 'Project', 'WhiteLabelling', 'API Client', 'Enterprise Client'];
  });

  const [predefinedContactOwners, setPredefinedContactOwners] = useState(() => {
    const apiDefaults = ['Akhil Kumar M', 'Alisha', 'Amith', 'Aymen', 'Chaturya', 'Fathima', 'Harshitha', 'Krishna', 'Lipsa', 'Mustaqeem', 'Operation', 'Pragya', 'Priyanshu', 'Purnima', 'Rohini', 'Rohith S', 'Sat', 'Shurti', 'Shyamli', 'Supriyo', 'Vijay K B'];
    const saved = localStorage.getItem('opportunities_predefinedContactOwners');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) { }
    }
    return apiDefaults;
  });

  const [salesUsers, setSalesUsers] = useState([]);

  const [predefinedDealTypes, setPredefinedDealTypes] = useState(() => {
    const saved = localStorage.getItem('opportunities_predefinedDealTypes');
    return saved ? JSON.parse(saved) : ['Trial', 'Starter', 'Growth', 'Enterprises'];
  });

  const [predefinedDealStages, setPredefinedDealStages] = useState([
    'Opportunity',
    'Proposal',
    'Negotiation',
    'Closed Won',
    'Closed Lost',
    'Invoiced',
    'Paid'
  ]);

  const [predefinedCountries, setPredefinedCountries] = useState(() => {
    try {
      const saved = localStorage.getItem('opportunities_predefinedCountries');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  const [predefinedStates, setPredefinedStates] = useState(() => {
    try {
      const saved = localStorage.getItem('opportunities_predefinedStates');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  const [predefinedCities, setPredefinedCities] = useState(() => {
    try {
      const saved = localStorage.getItem('opportunities_predefinedCities');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Save to localStorage when predefined values change
  useEffect(() => {
    localStorage.setItem('opportunities_predefinedTags', JSON.stringify(predefinedTags));
  }, [predefinedTags]);

  useEffect(() => {
    localStorage.setItem('opportunities_predefinedLeadSources', JSON.stringify(predefinedLeadSources));
  }, [predefinedLeadSources]);

  useEffect(() => {
    localStorage.setItem('opportunities_predefinedIndustries', JSON.stringify(predefinedIndustries));
  }, [predefinedIndustries]);

  useEffect(() => {
    localStorage.setItem('opportunities_predefinedAccountTypes', JSON.stringify(predefinedAccountTypes));
  }, [predefinedAccountTypes]);

  useEffect(() => {
    localStorage.setItem('opportunities_predefinedContactOwners', JSON.stringify(predefinedContactOwners));
  }, [predefinedContactOwners]);

  useEffect(() => {
    localStorage.setItem('opportunities_predefinedDealTypes', JSON.stringify(predefinedDealTypes));
  }, [predefinedDealTypes]);

  useEffect(() => {
    localStorage.setItem('opportunities_predefinedDealStages', JSON.stringify(predefinedDealStages));
  }, [predefinedDealStages]);

  useEffect(() => {
    if (predefinedCountries.length > 0) {
      localStorage.setItem('opportunities_predefinedCountries', JSON.stringify(predefinedCountries));
    }
  }, [predefinedCountries]);

  useEffect(() => {
    if (predefinedStates.length > 0) {
      localStorage.setItem('opportunities_predefinedStates', JSON.stringify(predefinedStates));
    }
  }, [predefinedStates]);

  useEffect(() => {
    if (predefinedCities.length > 0) {
      localStorage.setItem('opportunities_predefinedCities', JSON.stringify(predefinedCities));
    }
  }, [predefinedCities]);

  // Fetch sales users for co-owner dropdown
  useEffect(() => {
    const fetchSalesUsers = async () => {
      const salesUsersApiUrl = import.meta.env.VITE_SALES_USERS_API_URL;
      if (!salesUsersApiUrl) return;

      try {
        const response = await fetch(`${salesUsersApiUrl}?user=Operation`);
        if (response.ok) {
          const data = await response.json();
          if (data && Array.isArray(data)) {
            setSalesUsers(data);
          }
        }
      } catch (error) {
        console.error('Error fetching sales users:', error);
      }
    };

    fetchSalesUsers();
  }, []);

  // Fetch location dropdown options (country, state, city) dynamically from API on mount / user change
  useEffect(() => {
    let active = true;

    const fetchLocationOptions = async () => {
      const locationApiUrl = import.meta.env.VITE_LOCATIONS_API_URL;
      if (!locationApiUrl || !currentUserName) return;
      const locCategories = [
        { loc_value: 'country', setter: setPredefinedCountries, cacheKey: 'opportunities_predefinedCountries' },
        { loc_value: 'state', setter: setPredefinedStates, cacheKey: 'opportunities_predefinedStates' },
        { loc_value: 'city', setter: setPredefinedCities, cacheKey: 'opportunities_predefinedCities' }
      ];

      await Promise.all(
        locCategories.map(async (cat) => {
          try {
            const res = await fetch(`${locationApiUrl}?user=${encodeURIComponent(currentUserName)}&type=account&loc_value=${cat.loc_value}`);
            if (res.ok) {
              const result = await res.json();
              const list = result?.data?.[cat.loc_value] || (Array.isArray(result?.data) ? result.data : []);
              if (active && Array.isArray(list) && list.length > 0) {
                const cleaned = [...new Set(list.map(x => String(x || '').trim()).filter(x => x && x.toLowerCase() !== 'null' && x.toLowerCase() !== 'undefined'))].sort((a, b) => a.localeCompare(b));
                cat.setter(cleaned);
                try {
                  localStorage.setItem(cat.cacheKey, JSON.stringify(cleaned));
                } catch (e) { }
              }
            }
          } catch (err) {
            console.warn(`Error fetching location options for account ${cat.loc_value}:`, err);
          }
        })
      );
    };

    fetchLocationOptions();

    return () => { active = false; };
  }, [currentUserName]);

  // Fetch dropdown options dynamically from backend API on mount
  useEffect(() => {
    let active = true;

    const fetchAllDropdownOptions = async () => {
      const apiUrl = import.meta.env.VITE_DROPDOWN_OPTIONS_API_URL;

      const categories = [
        { name: 'industry', setter: setPredefinedIndustries },
        { name: 'lead_source', setter: setPredefinedLeadSources },
        { name: 'contact_owner', setter: setPredefinedContactOwners },
        { name: 'tags', setter: setPredefinedTags },
        { name: 'account_type', setter: setPredefinedAccountTypes }
      ];

      for (const cat of categories) {
        try {
          const res = await fetch(`${apiUrl}?category=${encodeURIComponent(cat.name)}`);
          if (res.ok) {
            const result = await res.json();
            if (active && result && result.status && Array.isArray(result.data) && result.data.length > 0) {
              cat.setter(result.data);
            }
          }
        } catch (err) {
          console.warn(`Error fetching dropdown options for ${cat.name}:`, err);
        }
      }
    };

    fetchAllDropdownOptions();

    return () => { active = false; };
  }, []);

  // Save custom dropdown option to backend API (POST)
  const saveCustomDropdownOption = async (category, optionName) => {
    const apiUrl = import.meta.env.VITE_DROPDOWN_OPTIONS_API_URL;
    if (!apiUrl || !category || !optionName?.trim()) return;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          category: category,
          option_name: optionName.trim()
        })
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.warn(`Dropdown option POST returned status ${response.status}:`, errorData?.message || response.statusText);
      }
    } catch (err) {
      console.warn(`Error saving custom dropdown option for ${category}:`, err);
    }
  };

  // Fetch opportunities from API

  const fetchOpportunities = async () => {
    try {
      setLoading(true);
      const currentUserName = getApiUserName(user);

      // Check if user has operation view access and is applying contact_owner filter
      // Check selectedProperties (opportunities filters) not selectedSalesProperties (deals filters)
      const hasContactOwnerFilter = (typeof contactOwnerFilter !== 'undefined' && contactOwnerFilter) ||
        (isFilterApplied && typeof selectedProperties !== 'undefined' && selectedProperties.some(p => p.property === 'contact_owner' && p.value));
      const effectiveUserName = (hasOperationViewAccess(currentUserName) && hasContactOwnerFilter) ? 'operation' : currentUserName;

      const apiUrl = import.meta.env.VITE_ACCOUNTS_API_URL;
      if (!apiUrl) {

        setOpportunities(getMockOpportunities());
        setError(null);
        setLoading(false);
        return;
      }

      const currentLimit = itemsPerPage || 10;
      const currentOffset = ((currentPage || 1) - 1) * currentLimit;
      let response = await fetch(`${apiUrl}?user=${encodeURIComponent(effectiveUserName)}&offset=${currentOffset}&limit=${currentLimit}`);

      if (response.status === 500 || !response.ok) {
        const fallbackRes = await fetch(`${apiUrl}?user=${encodeURIComponent(currentUserName)}`);
        if (fallbackRes.ok) {
          response = fallbackRes;
        }
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      let oppsList = data;
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        oppsList = data.data || data.results || data.accounts || data.opportunities || data.items || [];
        if (data.total !== undefined) {
          setTotalOpportunities(data.total);
        }
      } else if (Array.isArray(data)) {
        oppsList = data;
        setTotalOpportunities(data.length);
      }

      const transformedOpportunities = oppsList.map(opp => {
        const createdTime = opp.created_time || opp.createdTime || opp.created_at || '';
        const modifiedTime = opp.modified_time || opp.modifiedTime || opp.modified_at || (createdTime || '');
        const lastActivity = opp.last_activity || opp.lastActivity || opp.last_activity_time || opp.updated_at || (createdTime || '');

        return {
          id: opp.id,
          contactName: opp.full_name || 'Unknown',
          phoneNumber: opp.phone || '',
          alternateNumber: opp.alternate_number || '',
          email: opp.email || '',
          companyName: opp.company_name || '',
          contactOwner: opp.owner || 'Unassigned',
          city: opp.city || '',
          state: opp.state || '',
          country: opp.country || 'IN',
          leadStatus: opp.status || 'New',
          tags: opp.tags || '',
          leadSource: opp.lead_source || '',
          description: opp.description || '',
          createdTime: createdTime,
          industry: opp.industry || '',
          createdBy: opp.created_by || 'System',
          modifiedBy: opp.modified_by || 'System',
          lastActivity: lastActivity,
          accountName: opp.account_name || '',
          accountNumber: opp.account_number || '',
          dealPresent: opp.deal_present || 0,
          website: opp.website || '',
          accountType: opp.account_type || '',
          coOwner: opp.co_owner || '',
          coOwnerStatus: opp.co_owner_status || '',
          modifiedTime: modifiedTime,
          taskStatus: opp.task_status || opp.task_state || opp.latest_task_status || opp.task_name || opp.task || opp.status_task || (opp.task_completed ? 'Completed' : opp.has_pending_task ? 'Pending' : ''),
          taskName: opp.task_name || opp.task_title || opp.latest_task_name || '',
          _raw: opp
        };
      });

      setOpportunities(transformedOpportunities);
      setError(null);
    } catch (err) {
      console.error('Error fetching opportunities:', err);
      const mockOpps = getMockOpportunities();
      setOpportunities(mockOpps);
      setError(null);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchDealTotals();
    fetchAllKanbanDeals();
  }, []);

  // Unfiltered deal totals ref
  const defaultDealTotalsRef = React.useRef({ with_deals: 0, without_deals: 0 });

  // Fetch deal totals from API
  const fetchDealTotals = async (force = false) => {
    if (!force) {
      try {
        if (sessionStorage.getItem('opp_isFilterApplied') === 'true') return;
      } catch (e) { }
    }

    const currentUserName = getApiUserName(user);
    const apiUrl = import.meta.env.VITE_FILTER_ACCOUNTS_API_URL;

    if (!apiUrl) return;

    try {
      // 1. Fetch unfiltered counts with a single request
      const filterRes = await fetch(`${apiUrl}?user=${encodeURIComponent(currentUserName)}&limit=1`);
      if (filterRes.ok) {
        const filterData = await filterRes.json();
        if (typeof filterData.with_deals_total === 'number' && typeof filterData.without_deals_total === 'number') {
          defaultDealTotalsRef.current = {
            with_deals: filterData.with_deals_total,
            without_deals: filterData.without_deals_total
          };
          setApiDealTotals({
            with_deals: filterData.with_deals_total,
            without_deals: filterData.without_deals_total
          });
          return;
        }
      }

      // 2. Fallback to separate endpoints
      const withDealsResponse = await fetch(`${apiUrl}?user=${encodeURIComponent(currentUserName)}&account_with_deal=true`);
      let withCount;
      if (withDealsResponse.ok) {
        const withDealsData = await withDealsResponse.json();
        withCount = Array.isArray(withDealsData)
          ? withDealsData.length
          : (withDealsData.total !== undefined ? withDealsData.total : (withDealsData.count !== undefined ? withDealsData.count : undefined));
      }

      const withoutDealsResponse = await fetch(`${apiUrl}?user=${encodeURIComponent(currentUserName)}&account_without_deal=true`);
      let withoutCount;
      if (withoutDealsResponse.ok) {
        const withoutDealsData = await withoutDealsResponse.json();
        withoutCount = Array.isArray(withoutDealsData)
          ? withoutDealsData.length
          : (withoutDealsData.total !== undefined ? withoutDealsData.total : (withoutDealsData.count !== undefined ? withoutDealsData.count : undefined));
      }

      if (withCount !== undefined && withoutCount !== undefined) {
        defaultDealTotalsRef.current = { with_deals: withCount, without_deals: withoutCount };
        setApiDealTotals({ with_deals: withCount, without_deals: withoutCount });
      }
    } catch (err) {
      console.error('Error fetching deal totals:', err);
    }
  };

  const getMockOpportunities = () => [];

  // â”€â”€ Modal & editing state (mirrors LeadPipeline) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [customStatus, setCustomStatus] = useState('');
  const [showCustomStatusInput, setShowCustomStatusInput] = useState(false);

  const [ownerDropdownOpen, setOwnerDropdownOpen] = useState(false);
  const [customOwner, setCustomOwner] = useState('');
  const [showCustomOwnerInput, setShowCustomOwnerInput] = useState(false);

  const [coOwnerDropdownOpen, setCoOwnerDropdownOpen] = useState(false);

  const [editingField, setEditingField] = useState(null);
  const [editValue, setEditValue] = useState('');

  const [tagsDropdownOpen, setTagsDropdownOpen] = useState(false);
  const [customTags, setCustomTags] = useState('');
  const [showCustomTagsInput, setShowCustomTagsInput] = useState(false);

  const [leadSourceDropdownOpen, setLeadSourceDropdownOpen] = useState(false);
  const [customLeadSource, setCustomLeadSource] = useState('');
  const [showCustomLeadSourceInput, setShowCustomLeadSourceInput] = useState(false);

  const [industryDropdownOpen, setIndustryDropdownOpen] = useState(false);
  const [customIndustry, setCustomIndustry] = useState('');
  const [showCustomIndustryInput, setShowCustomIndustryInput] = useState(false);

  const [accountTypeDropdownOpen, setAccountTypeDropdownOpen] = useState(false);
  const [customAccountType, setCustomAccountType] = useState('');
  const [showCustomAccountTypeInput, setShowCustomAccountTypeInput] = useState(false);

  const [isDownloadingCSV, setIsDownloadingCSV] = useState(false);
  const [kanbanUpdateTimestamp, setKanbanUpdateTimestamp] = useState(Date.now());

  // â”€â”€ Edit dialog state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editDialogField, setEditDialogField] = useState('');
  const [editDialogValue, setEditDialogValue] = useState('');
  const [editDialogRowId, setEditDialogRowId] = useState(null);
  const [editDialogDropdownOpen, setEditDialogDropdownOpen] = useState(false);
  const [showEditDialogCustomInput, setShowEditDialogCustomInput] = useState(false);
  const [editDialogCustomValue, setEditDialogCustomValue] = useState('');

  // â”€â”€ Get predefined options for field â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const getFieldOptions = (fieldName) => {
    const optionMap = {
      'leadStatus': Object.keys(statusConfig),
      'industry': predefinedIndustries,
      'accountType': predefinedAccountTypes,
      'contactOwner': getContactOwnerOptions(),
      'leadSource': predefinedLeadSources,
      'tags': predefinedTags
    };
    return optionMap[fieldName] || null;
  };

  const isFieldWithDropdown = (fieldName) => {
    return getFieldOptions(fieldName) !== null;
  };

  // â”€â”€ Edit dialog handlers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const openEditDialog = (rowId, fieldName, currentValue) => {
    setEditDialogRowId(rowId);
    setEditDialogField(fieldName);
    setEditDialogValue(currentValue);
    setEditDialogDropdownOpen(false);
    setShowEditDialogCustomInput(false);
    setEditDialogCustomValue('');
    setShowEditDialog(true);
  };

  const closeEditDialog = () => {
    setShowEditDialog(false);
    setEditDialogField('');
    setEditDialogValue('');
    setEditDialogRowId(null);
    setEditDialogDropdownOpen(false);
    setShowEditDialogCustomInput(false);
    setEditDialogCustomValue('');
  };

  const handleEditDialogSave = async () => {
    const valueToSave = showEditDialogCustomInput ? editDialogCustomValue : editDialogValue;
    if (!valueToSave.trim() || !editDialogRowId || !editDialogField) {
      toast.error('Please enter a value');
      return;
    }

    await handleFieldUpdate(editDialogRowId, editDialogField, valueToSave.trim());

    // Update predefined options if custom value was added
    if (showEditDialogCustomInput && valueToSave.trim()) {
      if (editDialogField === 'industry') {
        setPredefinedIndustries([...predefinedIndustries, valueToSave.trim()]);
        saveCustomDropdownOption('industry', valueToSave.trim());
      } else if (editDialogField === 'accountType') {
        setPredefinedAccountTypes([...predefinedAccountTypes, valueToSave.trim()]);
        saveCustomDropdownOption('account_type', valueToSave.trim());
      } else if (editDialogField === 'contactOwner') {
        setPredefinedContactOwners([...predefinedContactOwners, valueToSave.trim()]);
        saveCustomDropdownOption('contact_owner', valueToSave.trim());
      } else if (editDialogField === 'leadSource') {
        setPredefinedLeadSources([...predefinedLeadSources, valueToSave.trim()]);
        saveCustomDropdownOption('lead_source', valueToSave.trim());
      } else if (editDialogField === 'tags') {
        setPredefinedTags([...predefinedTags, valueToSave.trim()]);
        saveCustomDropdownOption('tags', valueToSave.trim());
      }
    }

    closeEditDialog();
  };

  const handleEditDialogOptionSelect = (value) => {
    setEditDialogValue(value);
    setEditDialogDropdownOpen(false);
  };

  const handleEditDialogCustomInput = () => {
    setEditDialogCustomValue(editDialogValue);
    setShowEditDialogCustomInput(true);
    setEditDialogDropdownOpen(false);
  };

  // â”€â”€ Close all dropdowns when one is opened â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const closeAllDropdowns = () => {
    setStatusDropdownOpen(false);
    setOwnerDropdownOpen(false);
    setCoOwnerDropdownOpen(false);
    setTagsDropdownOpen(false);
    setLeadSourceDropdownOpen(false);
    setIndustryDropdownOpen(false);
    setAccountTypeDropdownOpen(false);
  };

  // Handle click outside to close dropdowns
  React.useEffect(() => {
    const handleClickOutside = (event) => {
      const isDropdownClick = event.target.closest('[data-dropdown="true"]');
      if (!isDropdownClick) {
        closeAllDropdowns();
      }

      const clickedContainer = event.target.closest('.filter-property-dropdown-container');
      const clickedSalesIndex = clickedContainer && clickedContainer.dataset.salesIndex !== undefined
        ? parseInt(clickedContainer.dataset.salesIndex, 10)
        : -1;
      const clickedAccountsIndex = clickedContainer && clickedContainer.dataset.accountsIndex !== undefined
        ? parseInt(clickedContainer.dataset.accountsIndex, 10)
        : -1;

      setSelectedSalesProperties(prevProps => {
        if (prevProps.some((p, i) => p && p.dropdownOpen && i !== clickedSalesIndex)) {
          return prevProps.map((p, i) => i === clickedSalesIndex ? p : { ...p, dropdownOpen: false });
        }
        return prevProps;
      });

      setSelectedProperties(prevProps => {
        if (prevProps.some((p, i) => p && p.dropdownOpen && i !== clickedAccountsIndex)) {
          return prevProps.map((p, i) => i === clickedAccountsIndex ? p : { ...p, dropdownOpen: false });
        }
        return prevProps;
      });
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // â”€â”€ Table / filter state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [searchTerm, setSearchTerm] = useState('');
  const [isServerSearched, setIsServerSearched] = useState(false);
  const [searchInput, setSearchInput] = useState(''); // what user types • does NOT trigger API
  const [dealsSearchInput, setDealsSearchInput] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedRows, setSelectedRows] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(100);
  const [isLast50Mode, setIsLast50Mode] = useState(false);
  const [filterSidebarOpen, setFilterSidebarOpen] = useState(false);
  const lastFetchedUrlRef = React.useRef('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [isApplyingSalesFilters, setIsApplyingSalesFilters] = useState(false);
  const [salesFiltersSuccess, setSalesFiltersSuccess] = useState(false);
  const [isApplyingAccountsFilters, setIsApplyingAccountsFilters] = useState(false);
  const [accountsFiltersSuccess, setAccountsFiltersSuccess] = useState(false);
  const [newThisWeekFilter, setNewThisWeekFilter] = useState(false);
  const [showMoreDropdown, setShowMoreDropdown] = useState(false);
  const [showUpdateFieldsModal, setShowUpdateFieldsModal] = useState(false);
  const [selectedProperties, setSelectedProperties] = useState(() => {
    try {
      const saved = sessionStorage.getItem('opp_selectedProperties');
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });
  const [currentProperty, setCurrentProperty] = useState('');
  const [isFilterApplied, setIsFilterApplied] = useState(() => {
    try {
      return sessionStorage.getItem('opp_isFilterApplied') === 'true';
    } catch (e) { return false; }
  });
  const [currentFilterCriteria, setCurrentFilterCriteria] = useState(() => {
    try {
      return sessionStorage.getItem('opp_currentFilterCriteria') || '';
    } catch (e) { return ''; }
  });

  // Save filter state to sessionStorage
  useEffect(() => {
    try {
      if (isFilterApplied) {
        sessionStorage.setItem('opp_selectedProperties', JSON.stringify(selectedProperties));
        sessionStorage.setItem('opp_isFilterApplied', 'true');
        sessionStorage.setItem('opp_currentFilterCriteria', currentFilterCriteria);
      } else {
        sessionStorage.removeItem('opp_selectedProperties');
        sessionStorage.removeItem('opp_isFilterApplied');
        sessionStorage.removeItem('opp_currentFilterCriteria');
      }
    } catch (e) { }
  }, [selectedProperties, isFilterApplied, currentFilterCriteria]);

  const [allAccountsData, setAllAccountsData] = useState([]);

  const [isFetchingFilterOptions, setIsFetchingFilterOptions] = useState(true);
  const [filterFetchProgress, setFilterFetchProgress] = useState(0);

  // Payment Approval Sidebar State
  const [paymentApprovalSidebarOpen, setPaymentApprovalSidebarOpen] = useState(false);
  const [pendingPaymentApprovals, setPendingPaymentApprovals] = useState([]);
  const [loadingPaymentApprovals, setLoadingPaymentApprovals] = useState(false);
  const [pendingInvoiceApprovals, setPendingInvoiceApprovals] = useState([]);
  const [loadingInvoiceApprovals, setLoadingInvoiceApprovals] = useState(false);
  const [approvalActiveTab, setApprovalActiveTab] = useState('payment');

  // Fetch pending payment approvals on mount for operation and accounts users
  useEffect(() => {
    if (isOperationRole || isAccountsUser) {
      fetchPendingPaymentApprovals();
      fetchPendingInvoiceApprovals();
    }
  }, [isOperationRole, isAccountsUser, kanbanUpdateTimestamp]);

  // Fetch pending approvals when sidebar opens
  useEffect(() => {
    if (paymentApprovalSidebarOpen && (isOperationRole || isAccountsUser)) {
      fetchPendingPaymentApprovals();
      fetchPendingInvoiceApprovals();
    }
  }, [paymentApprovalSidebarOpen, isOperationRole, isAccountsUser]);

  // Auto-refresh pending approvals every 30 seconds when sidebar is open
  useEffect(() => {
    if (!paymentApprovalSidebarOpen || (!isOperationRole && !isAccountsUser)) return;

    const interval = setInterval(() => {
      fetchPendingPaymentApprovals();
      fetchPendingInvoiceApprovals();
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [paymentApprovalSidebarOpen, isOperationRole, isAccountsUser]);

  // Fetch pending payment received approvals
  const fetchPendingPaymentApprovals = async () => {
    if (!isOperationRole && !isAccountsUser) return;

    try {
      setLoadingPaymentApprovals(true);
      const approvalUrl = import.meta.env.VITE_PAYMENT_RECEIVED_APPROVAL_API_URL;

      if (!approvalUrl) {
        console.error('Payment Received Approval API URL not configured');
        setPendingPaymentApprovals([]);
        return;
      }

      const currentUserName = getApiUserName(user);
      const response = await fetch(`${approvalUrl}?status=pending&user=${encodeURIComponent(currentUserName)}`);

      if (!response.ok) {
        console.warn('Payment approval API returned error:', response.status);
        setPendingPaymentApprovals([]);
        return;
      }

      const result = await response.json();
      // Handle nested data structure: { data: { data: [...] } }
      const dealsList = Array.isArray(result) ? result :
        (Array.isArray(result.data) ? result.data :
          (result.data && Array.isArray(result.data.data) ? result.data.data :
            (Array.isArray(result.results) ? result.results :
              (Array.isArray(result.deals) ? result.deals :
                (Array.isArray(result.approvals) ? result.approvals : [])))));

      const transformedDeals = dealsList.map(deal => {
        // Use previous_stage if available (from kanban move), otherwise use actual deal_stage
        // Show null if deal was created directly with Paid/Invoiced stage (deal_stage is null and no previous_stage)
        const hasPreviousStage = deal.previous_stage && deal.previous_stage !== '';
        const hasPaymentTime = deal.payment_received_time && deal.payment_received_time !== '';
        const dealStageIsNull = !deal.deal_stage || deal.deal_stage === '';
        // Show null if: deal_stage is null (created directly with Paid/Invoiced), has payment date, and no previous_stage
        const shouldShowNullCurrentStage = dealStageIsNull && hasPaymentTime && !hasPreviousStage;

        return {
          ...deal,
          account_name: deal.account_name || '',
          account_number: deal.account_number || '',
          created_time: deal.created_time || '',
          created_by: deal.created_by || '',
          payment_received_time: deal.payment_received_time || '',
          invoice_received_time: deal.invoice_received_time || '',
          current_stage: hasPreviousStage ? deal.previous_stage : (shouldShowNullCurrentStage ? null : (deal.current_stage || deal.deal_stage || 'Invoiced')),
          requested_stage: deal.requested_stage || 'Paid'
        };
      });

      setPendingPaymentApprovals(transformedDeals);
    } catch (err) {
      console.error('Error fetching pending payment approvals:', err);
      setPendingPaymentApprovals([]);
    } finally {
      setLoadingPaymentApprovals(false);
    }
  };

  // Fetch pending invoice approvals
  const fetchPendingInvoiceApprovals = async () => {
    if (!isOperationRole && !isAccountsUser) return;

    try {
      setLoadingInvoiceApprovals(true);
      const approvalUrl = import.meta.env.VITE_INVOICE_RECEIVED_APPROVAL_API_URL;

      if (!approvalUrl) {
        console.error('Invoice Received Approval API URL not configured');
        setPendingInvoiceApprovals([]);
        return;
      }

      // For invoice approvals, don't filter by user to show all pending invoices
      const response = await fetch(`${approvalUrl}?status=pending`);

      if (!response.ok) {
        console.warn('Invoice approval API returned error:', response.status);
        setPendingInvoiceApprovals([]);
        return;
      }

      const result = await response.json();
      // Handle nested data structure: { data: { data: [...] } }
      const dealsList = Array.isArray(result) ? result :
        (Array.isArray(result.data) ? result.data :
          (result.data && Array.isArray(result.data.data) ? result.data.data :
            (Array.isArray(result.results) ? result.results :
              (Array.isArray(result.deals) ? result.deals :
                (Array.isArray(result.approvals) ? result.approvals : [])))));

      const transformedDeals = dealsList.map(deal => {
        const hasPreviousStage = deal.previous_stage && deal.previous_stage !== '';
        const hasInvoiceDate = deal.invoice_received_time && deal.invoice_received_time !== '';
        const currentDealStage = deal.deal_stage || deal.current_stage || '';

        return {
          ...deal,
          account_name: deal.account_name || '',
          account_number: deal.account_number || '',
          current_stage: hasPreviousStage ? deal.previous_stage : currentDealStage,
          requested_stage: deal.requested_stage || 'Invoiced'
        };
      });

      setPendingInvoiceApprovals(transformedDeals);

      // Auto-switch to invoice tab if there are pending invoice approvals
      if (transformedDeals.length > 0 && approvalActiveTab === 'payment') {
        setApprovalActiveTab('invoice');
      }
    } catch (err) {
      console.error('Error fetching pending invoice approvals:', err);
      setPendingInvoiceApprovals([]);
    } finally {
      setLoadingInvoiceApprovals(false);
    }
  };

  // Approve payment received (move to Paid stage)
  const handleApprovePayment = async (dealId) => {
    try {
      toast.loading('Approving payment received...', { id: 'approve-payment-toast' });

      const currentUserName = getActualUserName(user);
      const apiUrl = import.meta.env.VITE_UPDATE_DEAL_API_URL;
      if (!apiUrl) {
        toast.dismiss('approve-payment-toast');
        toast.error('Update Deal API URL not configured');
        return;
      }

      // Clear previous_stage when approving
      const clearPreviousStageUrl = `${apiUrl}?deal_id=${encodeURIComponent(dealId)}&previous_stage=null&user=${encodeURIComponent(currentUserName)}`;
      const clearPreviousStageResponse = await fetch(clearPreviousStageUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          deal_id: dealId,
          id: dealId,
          previous_stage: null,
          user: currentUserName,
        }),
      });

      if (!clearPreviousStageResponse.ok) {
        console.warn('Failed to clear previous_stage:', clearPreviousStageResponse.status);
      }

      // Move deal to Paid stage
      const stageUrl = `${apiUrl}?deal_id=${encodeURIComponent(dealId)}&deal_stage=Paid&user=${encodeURIComponent(currentUserName)}`;

      const stageResponse = await fetch(stageUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          deal_id: dealId,
          id: dealId,
          deal_stage: 'Paid',
          user: currentUserName,
        }),
      });

      if (!stageResponse.ok) {
        throw new Error(`HTTP error! status: ${stageResponse.status}`);
      }

      const stageResult = await stageResponse.json();
      console.log('Stage update response:', stageResult);

      toast.dismiss('approve-payment-toast');
      if (stageResult.success || stageResult.message) {
        toast.success('Payment approved and deal moved to Paid stage');
        fetchPendingPaymentApprovals();
        fetchPendingInvoiceApprovals();
        fetchAllKanbanDeals();
      } else {
        toast.error('Failed to approve payment');
      }
    } catch (err) {
      console.error('Error approving payment:', err);
      toast.dismiss('approve-payment-toast');
      toast.error('Failed to approve payment');
    }
  };

  // Decline payment received (keep deal in previous stage and nullify payment date)
  const handleDeclinePayment = async (dealId, previousStage) => {
    try {
      toast.loading('Declining payment received...', { id: 'decline-payment-toast' });

      const currentUserName = getActualUserName(user);
      const paymentTimeUrl = import.meta.env.VITE_PAYMENT_RECEIVED_TIME_API_URL;

      // First, set payment_received_time to null
      if (paymentTimeUrl) {
        const paymentRequestBody = {
          deal_id: dealId,
          payment_received_time: null,
          changed_by: currentUserName
        };

        console.log('Nullifying payment-date API:', paymentRequestBody);

        const paymentResponse = await fetch(`${paymentTimeUrl}?deal_id=${encodeURIComponent(dealId)}&changed_by=${encodeURIComponent(currentUserName)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(paymentRequestBody),
        });

        if (paymentResponse.ok) {
          const paymentResult = await paymentResponse.json();
          console.log('Payment date nullified API response:', paymentResult);
          if (paymentResult.error) {
            console.error('API returned error:', paymentResult.error);
          }
        } else {
          const errorText = await paymentResponse.text();
          console.error('Failed to nullify payment date:', paymentResponse.status, errorText);
        }
      } else {
        console.error('Payment Date API URL not configured');
      }

      // Then, move deal back to previous stage
      const apiUrl = import.meta.env.VITE_UPDATE_DEAL_API_URL;
      if (!apiUrl) {
        toast.dismiss('decline-payment-toast');
        toast.error('Update Deal API URL not configured');
        return;
      }

      const targetStage = previousStage || 'Invoiced';
      const stageUrl = `${apiUrl}?deal_id=${encodeURIComponent(dealId)}&deal_stage=${encodeURIComponent(targetStage)}&user=${encodeURIComponent(currentUserName)}`;

      const stageResponse = await fetch(stageUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          deal_id: dealId,
          id: dealId,
          deal_stage: targetStage,
          user: currentUserName,
        }),
      });

      if (!stageResponse.ok) {
        throw new Error(`HTTP error! status: ${stageResponse.status}`);
      }

      const stageResult = await stageResponse.json();
      console.log('Stage update response:', stageResult);

      toast.dismiss('decline-payment-toast');
      if (stageResult.success || stageResult.message) {
        toast.success(`Payment declined, date nullified, and deal moved back to ${targetStage} stage`);
        fetchPendingPaymentApprovals();
        fetchPendingInvoiceApprovals();
        fetchAllKanbanDeals();
      } else {
        toast.error('Failed to decline payment');
      }
    } catch (err) {
      console.error('Error declining payment:', err);
      toast.dismiss('decline-payment-toast');
      toast.error('Failed to decline payment');
    }
  };

  // Approve invoice (move to Invoiced stage)
  const handleApproveInvoice = async (dealId) => {
    try {
      toast.loading('Approving invoice...', { id: 'approve-invoice-toast' });

      const currentUserName = getActualUserName(user);
      const apiUrl = import.meta.env.VITE_UPDATE_DEAL_API_URL;
      if (!apiUrl) {
        toast.dismiss('approve-invoice-toast');
        toast.error('Update Deal API URL not configured');
        return;
      }

      // Clear previous_stage when approving
      const clearPreviousStageUrl = `${apiUrl}?deal_id=${encodeURIComponent(dealId)}&previous_stage=null&user=${encodeURIComponent(currentUserName)}`;
      const clearPreviousStageResponse = await fetch(clearPreviousStageUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          deal_id: dealId,
          id: dealId,
          previous_stage: null,
          user: currentUserName,
        }),
      });

      if (!clearPreviousStageResponse.ok) {
        console.warn('Failed to clear previous_stage:', clearPreviousStageResponse.status);
      }

      // Move deal to Invoiced stage
      const stageUrl = `${apiUrl}?deal_id=${encodeURIComponent(dealId)}&deal_stage=Invoiced&user=${encodeURIComponent(currentUserName)}`;

      const stageResponse = await fetch(stageUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          deal_id: dealId,
          deal_stage: 'Invoiced',
          user: currentUserName,
        }),
      });

      if (!stageResponse.ok) {
        throw new Error(`HTTP error! status: ${stageResponse.status}`);
      }

      const stageResult = await stageResponse.json();
      console.log('Stage update response:', stageResult);

      toast.dismiss('approve-invoice-toast');
      if (stageResult.success || stageResult.message) {
        toast.success('Invoice approved and deal moved to Invoiced stage');
        fetchPendingPaymentApprovals();
        fetchPendingInvoiceApprovals();
        fetchAllKanbanDeals();
      } else {
        toast.error('Failed to approve invoice');
      }
    } catch (err) {
      console.error('Error approving invoice:', err);
      toast.dismiss('approve-invoice-toast');
      toast.error('Failed to approve invoice');
    }
  };

  // Decline invoice (keep deal in previous stage and nullify invoice date)
  const handleDeclineInvoice = async (dealId, previousStage) => {
    try {
      toast.loading('Declining invoice...', { id: 'decline-invoice-toast' });

      const currentUserName = getActualUserName(user);
      const invoiceTimeUrl = import.meta.env.VITE_INVOICE_RECEIVED_TIME_API_URL;

      // First, set invoice_received_time to null
      if (invoiceTimeUrl) {
        const invoiceRequestBody = {
          deal_id: dealId,
          invoice_received_time: null,
          changed_by: currentUserName
        };

        console.log('Nullifying invoice-date API:', invoiceRequestBody);

        const invoiceResponse = await fetch(`${invoiceTimeUrl}?deal_id=${encodeURIComponent(dealId)}&changed_by=${encodeURIComponent(currentUserName)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(invoiceRequestBody),
        });

        if (invoiceResponse.ok) {
          const invoiceResult = await invoiceResponse.json();
          console.log('Invoice date nullified API response:', invoiceResult);
          if (invoiceResult.error) {
            console.error('API returned error:', invoiceResult.error);
          }
        } else {
          const errorText = await invoiceResponse.text();
          console.error('Failed to nullify invoice date:', invoiceResponse.status, errorText);
        }
      } else {
        console.error('Invoice Date API URL not configured');
      }

      // Then, move deal back to previous stage
      const apiUrl = import.meta.env.VITE_UPDATE_DEAL_API_URL;
      if (!apiUrl) {
        toast.dismiss('decline-invoice-toast');
        toast.error('Update Deal API URL not configured');
        return;
      }

      const targetStage = previousStage || 'Proposal';
      const stageUrl = `${apiUrl}?deal_id=${encodeURIComponent(dealId)}&deal_stage=${encodeURIComponent(targetStage)}&user=${encodeURIComponent(currentUserName)}`;

      const stageResponse = await fetch(stageUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          deal_id: dealId,
          deal_stage: targetStage,
          user: currentUserName,
        }),
      });

      if (!stageResponse.ok) {
        throw new Error(`HTTP error! status: ${stageResponse.status}`);
      }

      const stageResult = await stageResponse.json();
      console.log('Stage update response:', stageResult);

      toast.dismiss('decline-invoice-toast');
      if (stageResult.success || stageResult.message) {
        toast.success(`Invoice declined, date nullified, and deal moved back to ${targetStage} stage`);
        fetchPendingPaymentApprovals();
        fetchPendingInvoiceApprovals();
        fetchAllKanbanDeals();
      } else {
        toast.error('Failed to decline invoice');
      }
    } catch (err) {
      console.error('Error declining invoice:', err);
      toast.dismiss('decline-invoice-toast');
      toast.error('Failed to decline invoice');
    }
  };

  // Optimized: parallel batch fetching "” all remaining batches fire simultaneously
  // after first response reveals total count. Reduces N<X size={12} />RTT to ~2<X size={12} />RTT.
  useEffect(() => {
    let active = true;

    const fetchAllAccountsForFilters = async () => {
      if (active) {
        setIsFetchingFilterOptions(false);
        setFilterFetchProgress(100);
      }
    };

    fetchAllAccountsForFilters();

    return () => {
      active = false;
    };
  }, []);

  // Memoized unique values map "” recomputes only when allAccountsData changes, not on every render
  const uniqueValuesMap = useMemo(() => {
    const propertyMap = {
      'contact_owner': ['contactOwner', 'owner', 'contact_owner', 'owner_name'],
      'owner': ['contactOwner', 'owner', 'contact_owner', 'owner_name'],
      'tag': ['tags', 'tag'],
      'tags': ['tags', 'tag'],
      'mailing_country': ['country', 'mailing_country'],
      'mailing_state': ['state', 'mailing_state'],
      'mailing_city': ['city', 'mailing_city'],
      'mailing_street': ['companyName', 'company_name', 'street'],
      'created_by': ['createdBy', 'created_by', 'created_user', 'creator', 'created_by_name'],
      'modified_by': ['modifiedBy', 'modified_by', 'modified_user', 'modifier', 'modified_by_name'],
      'contact_name': ['contactName', 'contact_name', 'full_name', 'name'],
      'industry': ['industry'],
      'account_type': ['accountType', 'account_type']
    };

    const defaultsMap = {
      'contact_owner': predefinedContactOwners,
      'owner': predefinedContactOwners,
      'tag': predefinedTags,
      'tags': predefinedTags,
      'industry': predefinedIndustries,
      'account_type': predefinedAccountTypes,
      'mailing_country': predefinedCountries,
      'country': predefinedCountries,
      'mailing_state': predefinedStates,
      'state': predefinedStates,
      'mailing_city': predefinedCities,
      'city': predefinedCities
    };

    const apiDropdownProps = ['contact_owner', 'owner', 'tag', 'tags', 'industry', 'account_type', 'mailing_country', 'country', 'mailing_state', 'state', 'mailing_city', 'city'];

    const sourceData = (allAccountsData && allAccountsData.length > 0) ? allAccountsData : opportunities;
    const result = {};

    for (const [property, possibleFields] of Object.entries(propertyMap)) {
      const defaults = (defaultsMap[property] || []).filter(v => v && String(v).trim() && String(v).toLowerCase() !== 'null' && String(v).toLowerCase() !== 'undefined');

      if (apiDropdownProps.includes(property) && defaults && defaults.length > 0) {
        result[property] = [...new Set(defaults)].sort((a, b) => a.localeCompare(b));
        continue;
      }

      if (property === 'tag' || property === 'tags') {
        const allTags = sourceData.flatMap(item => {
          const tagStr = item.tags || (item._raw && (item._raw.tags || item._raw.tag)) || '';
          return (tagStr && typeof tagStr === 'string' && tagStr.trim())
            ? tagStr.split(',').map(t => t.trim()).filter(t => t && t.toLowerCase() !== 'null' && t.toLowerCase() !== 'undefined')
            : [];
        });
        result[property] = [...new Set([...defaults, ...allTags])];
        continue;
      }

      const extracted = sourceData.flatMap(item => {
        const vals = [];
        for (const field of possibleFields) {
          if (item[field]) vals.push(item[field]);
          if (item._raw && item._raw[field]) vals.push(item._raw[field]);
        }
        return vals;
      }).filter(val => val && String(val).trim() !== '' && String(val).toLowerCase() !== 'null' && String(val).toLowerCase() !== 'undefined');

      result[property] = [...new Set([...defaults, ...extracted])];
    }
    return result;
  }, [allAccountsData, opportunities, predefinedDealStages, predefinedContactOwners, predefinedTags, predefinedLeadSources, predefinedIndustries, predefinedAccountTypes, predefinedCountries, predefinedStates, predefinedCities]);

  // Get unique values for a property "” reads from memoized cache
  const getUniqueValues = (property) => uniqueValuesMap[property] || [];

  const getModifiedByOptions = () => {
    return predefinedContactOwners || [];
  };

  const getCreatedByOptions = () => {
    return predefinedContactOwners || [];
  };

  const getContactOwnerOptions = () => {
    const options = predefinedContactOwners || [];
    const currentUserName = getApiUserName(user);
    return filterContactOwnerOptions(options, currentUserName);
  };

  // Helper to construct query parameter keys with _is, _is_not, or _contains suffixes
  const getFilterQueryParamKey = (property, operator = 'is') => {
    const fieldMap = {
      'contact_owner': 'owner',
      'owner': 'owner',
      'tag': 'tags',
      'tags': 'tags',
      'mailing_city': 'city',
      'city': 'city',
      'mailing_state': 'state',
      'state': 'state',
      'mailing_country': 'country',
      'country': 'country',
      'description': 'description',
      'created_by': 'created_by',
      'modified_by': 'modified_by',
      'account_type': 'account_type',
      'industry': 'industry'
    };
    const baseKey = fieldMap[property] || property;
    const opLower = String(operator || '').toLowerCase().trim();
    if (opLower === 'contains' || opLower.includes('contain')) {
      return `${baseKey}_contains`;
    }
    const isNot = opLower.includes('not') || opLower.includes("isn't") || opLower.includes('isnt') || opLower === 'is_not';
    const prefix = isNot ? 'is_not_' : 'is_';
    return `${prefix}${baseKey}`;
  };



  const handleCombinedFilters = async (filters) => {

    setIsApplyingAccountsFilters(true);
    setAccountsFiltersSuccess(false);
    setLoading(true);

    try {
      setCurrentPage(1);
      let url = `${import.meta.env.VITE_FILTER_ACCOUNTS_API_URL}?`;
      const urlParams = [];

      // Add base parameters
      const currentUserName = getApiUserName(user);
      urlParams.push(`user=${encodeURIComponent(currentUserName)}`);
      const currentLimit = itemsPerPage || 10;
      urlParams.push(`limit=${currentLimit}`);
      urlParams.push(`offset=0`);

      // Build URL parameters for all filters
      filters.forEach(filter => {
        if (filter.property === 'task') {
          if (filter.value === 'without_task' || filter.value === 'without task') {
            urlParams.push('account_without_task=true');
          } else {
            urlParams.push('account_with_task=true');
          }
        } else if (filter.property === 'created_time' || filter.property === 'createdTime') {
          const val = filter.value || filter.date;
          const from = filter.fromDate || filter.value;
          const to = filter.toDate || filter.value2;
          if (filter.dateOperator === 'on' && val) {
            urlParams.push(`created_time_on=${encodeURIComponent(val)}`);
          } else if (filter.dateOperator === 'before' && val) {
            urlParams.push(`created_time_before=${encodeURIComponent(val)}`);
          } else if (filter.dateOperator === 'after' && val) {
            urlParams.push(`created_time_after=${encodeURIComponent(val)}`);
          } else if ((filter.dateOperator === 'between' || filter.dateOperator === 'custom') && from && to) {
            urlParams.push(`created_time_between=${encodeURIComponent(from)},${encodeURIComponent(to)}`);
          } else if (filter.dateOperator === 'in_the_last') {
            const unitMap = { day: 'days', week: 'weeks', month: 'months' };
            const count = filter.count ? parseInt(filter.count) : 1;
            urlParams.push(`date_type=in_last`);
            urlParams.push(`last_count=${count}`);
            urlParams.push(`last_unit=${unitMap[filter.period] || 'days'}`);
          }
        } else if (filter.property === 'modified_time' || filter.property === 'modifiedTime') {
          const val = filter.value || filter.date;
          const from = filter.fromDate || filter.value;
          const to = filter.toDate || filter.value2;
          if (filter.dateOperator === 'on' && val) {
            urlParams.push(`modified_time_on=${encodeURIComponent(val)}`);
          } else if (filter.dateOperator === 'before' && val) {
            urlParams.push(`modified_time_before=${encodeURIComponent(val)}`);
          } else if (filter.dateOperator === 'after' && val) {
            urlParams.push(`modified_time_after=${encodeURIComponent(val)}`);
          } else if ((filter.dateOperator === 'between' || filter.dateOperator === 'custom') && from && to) {
            urlParams.push(`modified_time_between=${encodeURIComponent(from)},${encodeURIComponent(to)}`);
          } else if (filter.dateOperator === 'in_the_last') {
            const unitMap = { day: 'days', week: 'weeks', month: 'months' };
            const count = filter.count ? parseInt(filter.count) : 1;
            urlParams.push(`date_type=in_last`);
            urlParams.push(`last_count=${count}`);
            urlParams.push(`last_unit=${unitMap[filter.period] || 'days'}`);
          }
        } else if (filter.property && filter.value) {
          const paramName = getFilterQueryParamKey(filter.property, filter.operator);
          urlParams.push(`${paramName}=${encodeURIComponent(filter.value)}`);
        }
      });

      url += urlParams.join('&');



      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });




      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
      }

      const result = await response.json();


      let oppsData = Array.isArray(result) ? result : (result.data || result.results || result.accounts || result.records || result.items || []);
      // Fallback: find the first array property in the response
      if ((!Array.isArray(oppsData) || oppsData.length === 0) && result && typeof result === 'object' && !Array.isArray(result)) {
        for (const key in result) {
          if (Array.isArray(result[key]) && result[key].length > 0) {
            oppsData = result[key];
            break;
          }
        }
      }
      const totalRecords = (result && typeof result.total === 'number') ? result.total : (Array.isArray(oppsData) ? oppsData.length : 0);



      setTotalOpportunities(totalRecords || oppsData.length);
      setCurrentPage(1);

      if (typeof result?.with_deals_total === 'number' || typeof result?.without_deals_total === 'number') {
        setApiDealTotals({
          with_deals: typeof result.with_deals_total === 'number' ? result.with_deals_total : 0,
          without_deals: typeof result.without_deals_total === 'number' ? result.without_deals_total : 0
        });
      }

      if (Array.isArray(oppsData)) {
        lastFetchedUrlRef.current = url;


        // Set filter applied state and criteria
        setIsFilterApplied(true);
        setAccountsFiltersSuccess(true);
        setTimeout(() => {
          setAccountsFiltersSuccess(false);
          setFilterSidebarOpen(false);
        }, 500);
        const criteriaText = filters.map(f => {
          if (f.property === 'task') {
            return f.value === 'without_task' || f.value === 'without task' ? 'Task: Without Task' : 'Task: With Task';
          }
          if (f.property === 'created_time' || f.property === 'createdTime') {
            const from = f.fromDate || f.value;
            const to = f.toDate || f.value2;
            if (f.dateOperator === 'between' && from && to) {
              return `Created Time between ${from} and ${to}`;
            }
            return `Created Time ${f.dateOperator || 'on'} ${f.value || ''}`;
          }
          if (f.property === 'modified_time' || f.property === 'modifiedTime') {
            const from = f.fromDate || f.value;
            const to = f.toDate || f.value2;
            if (f.dateOperator === 'between' && from && to) {
              return `Modified Time between ${from} and ${to}`;
            }
            return `Modified Time ${f.dateOperator || 'on'} ${f.value || ''}`;
          }
          const propLabel = f.property.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
          const op = f.operator || 'is';
          const operatorText = op === 'contains' ? 'contains' : (op === 'is not' || op === 'is_not') ? "isn't" : 'is';
          return `${propLabel} ${operatorText} ${f.value}`;
        }).join(', ');
        setCurrentFilterCriteria(criteriaText);

        // Transform the filtered opportunities data
        const transformedOpportunities = oppsData.map(opp => {
          const createdTime = opp.created_time || opp.createdTime || opp.created_at || '';
          const modifiedTime = opp.modified_time || opp.modifiedTime || opp.modified_at || (createdTime || '');
          const lastActivity = opp.last_activity || opp.lastActivity || opp.last_activity_time || opp.updated_at || (createdTime || '');

          return {
            id: opp.id,
            contactName: opp.full_name || 'Unknown',
            phoneNumber: opp.phone || '',
            alternateNumber: opp.alternate_number || '',
            email: opp.email || '',
            companyName: opp.company_name || '',
            contactOwner: opp.owner || 'Unassigned',
            city: opp.city || '',
            state: opp.state || '',
            country: opp.country || 'IN',
            leadStatus: opp.status || 'New',
            tags: opp.tags || '',
            leadSource: opp.lead_source || '',
            description: opp.description || '',
            createdTime: createdTime,
            industry: opp.industry || '',
            createdBy: opp.created_by || 'System',
            modifiedBy: opp.modified_by || 'System',
            lastActivity: lastActivity,
            accountName: opp.account_name || '',
            accountNumber: opp.account_number || '',
            dealPresent: opp.deal_present || 0,
            website: opp.website || '',
            accountType: opp.account_type || '',
            coOwner: opp.co_owner || '',
            coOwnerStatus: opp.co_owner_status || '',
            modifiedTime: modifiedTime
          };
        });

        setOpportunities(transformedOpportunities);
      } else {
        console.error('Unexpected API response format:', result);
        throw new Error('Unexpected API response format');
      }
    } catch (err) {
      console.error('Error applying combined filters:', err);
      alert(`Error applying filters: ${err.message || 'Unknown error occurred'}`);
    } finally {
      setLoading(false);
      setIsApplyingAccountsFilters(false);
    }
  };

  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCreatingDeal, setIsCreatingDeal] = useState(false);
  const [isUpdatingDeal, setIsUpdatingDeal] = useState(false);
  const [isDeletingDealState, setIsDeletingDealState] = useState(false);
  const [selectedFieldToUpdate, setSelectedFieldToUpdate] = useState('');
  const [updateFieldValue, setUpdateFieldValue] = useState('');
  const [updateNewFieldValue, setUpdateNewFieldValue] = useState('');

  // â”€â”€ Tab state for modal right panel â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [activeModalTab, setActiveModalTab] = useState('timeline');
  const [showCreateDealModal, setShowCreateDealModal] = useState(false);
  const [showDealInfoModal, setShowDealInfoModal] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [showEditTaskModal, setShowEditTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [editTaskField, setEditTaskField] = useState(null);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editNoteInput, setEditNoteInput] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'kanban'

  // Set initial view mode based on user role
  useEffect(() => {
    if (isAccountsUser) {
      setViewMode('kanban');
    }
  }, [isAccountsUser]);
  const [collapsedStages, setCollapsedStages] = useState({}); // Track collapsed stages
  const [columnWidths, setColumnWidths] = useState({}); // Track column widths for resize
  const [timelineData, setTimelineData] = useState([]); // Timeline data
  const [timelineLoading, setTimelineLoading] = useState(false); // Timeline loading state
  const [taskName, setTaskName] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskDueTime, setTaskDueTime] = useState('23:59');
  const [taskOwner, setTaskOwner] = useState('');
  const [dealName, setDealName] = useState('');
  const [dealClosingDate, setDealClosingDate] = useState('');
  const [dealStage, setDealStage] = useState('');
  const [dealAmount, setDealAmount] = useState('');
  const [dealProbability, setDealProbability] = useState('');
  const [dealDescription, setDealDescription] = useState('');
  const [dealType, setDealType] = useState('');
  const [dealsData, setDealsData] = useState([]);
  const [dealsLoading, setDealsLoading] = useState(false);
  const [dealCounts, setDealCounts] = useState({});
  const [editingDealField, setEditingDealField] = useState(null);
  const [editDealValue, setEditDealValue] = useState('');
  const [showDeleteDealModal, setShowDeleteDealModal] = useState(false);
  const [dealToDelete, setDealToDelete] = useState(null);
  const [showPaidDealForm, setShowPaidDealForm] = useState(false);
  const [paidDealFormData, setPaidDealFormData] = useState({
    type: '',
    adminNumber: '',
    farmerNumber: '',
    totalAcres: '',
    plan: '',
    adminName: '',
    farmerName: '',
    description: '',
    partnerName: '',
    partnerNumber: '',
    registerNumber: '',
    mailId: '',
    applicationName: '',
    website: '',
    plan1MonthAcres: '',
    plan6MonthsAcres: '',
    plan12MonthsAcres: ''
  });
  const [showCustomDealTypeInput, setShowCustomDealTypeInput] = useState(false);
  const [showCustomDealStageInput, setShowCustomDealStageInput] = useState(false);
  const [showCustomDealOwnerInput, setShowCustomDealOwnerInput] = useState(false);
  const [customDealType, setCustomDealType] = useState('');
  const [customDealStage, setCustomDealStage] = useState('');
  const [customDealOwner, setCustomDealOwner] = useState('');
  const [taskStatus, setTaskStatus] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [activities, setActivities] = useState([]);
  const [addingNote, setAddingNote] = useState(false);
  const [addingTask, setAddingTask] = useState(false);
  const [kanbanDeals, setKanbanDeals] = useState({}); // Store deals by stage for Kanban
  const [stageTotals, setStageTotals] = useState({}); // Store total deals count per stage from API
  const [stageValues, setStageValues] = useState({}); // Store total deals value per stage from API
  const [loadingMoreStages, setLoadingMoreStages] = useState({}); // Track infinite scroll loading per stage
  const [pipelineViewMode, setPipelineViewMode] = useState('kanban'); // Track sales pipeline view mode (kanban vs list)
  const [isDealsLoading, setIsDealsLoading] = useState(true);

  // Invoice Details Dialog State
  const [showInvoiceDialog, setShowInvoiceDialog] = useState(false);
  const [invoiceDialogDealId, setInvoiceDialogDealId] = useState(null);
  const [invoiceDialogOldStage, setInvoiceDialogOldStage] = useState(null);
  const [invoiceReceivedTime, setInvoiceReceivedTime] = useState('');
  const [invoiceTaxAmount, setInvoiceTaxAmount] = useState('');
  const [currentTaxAmount, setCurrentTaxAmount] = useState('');
  const [editInvoiceAmount, setEditInvoiceAmount] = useState(false);
  const [invoiceAmount, setInvoiceAmount] = useState('');
  const [currentInvoiceAmount, setCurrentInvoiceAmount] = useState('');
  const [isSubmittingInvoice, setIsSubmittingInvoice] = useState(false);

  // Payment Details Dialog State
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentDialogDealId, setPaymentDialogDealId] = useState(null);
  const [paymentDialogOldStage, setPaymentDialogOldStage] = useState(null);
  const [paymentReceivedTime, setPaymentReceivedTime] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  // â”€â”€ Sales Pipeline Filter State â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [salesFilterSidebarOpen, setSalesFilterSidebarOpen] = useState(false);
  const [selectedSalesProperties, setSelectedSalesProperties] = useState([]);
  const [currentSalesProperty, setCurrentSalesProperty] = useState('');
  const [salesFiltersApplied, setSalesFiltersApplied] = useState(false);

  // â”€â”€ Summary Deal Filter State â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [dealFilter, setDealFilter] = useState('all'); // 'all', 'with_deals', 'without_deals'
  const [apiDealTotals, setApiDealTotals] = useState({ with_deals: 0, without_deals: 0 });

  // â”€â”€ Sales Pipeline List View Pagination State â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [salesPipelineItemsPerPage, setSalesPipelineItemsPerPage] = useState(100);
  const [salesPipelineCurrentPage, setSalesPipelineCurrentPage] = useState(1);
  const [dealSortConfig, setDealSortConfig] = useState({ key: null, direction: null }); // { key: 'deal_close_date' | 'created_time' | 'modified_time', direction: 'asc' | 'desc' }

  const handleDealSort = (columnKey) => {
    setDealSortConfig(prev => {
      if (prev.key === columnKey) {
        if (prev.direction === 'asc') {
          return { key: columnKey, direction: 'desc' };
        } else if (prev.direction === 'desc') {
          return { key: null, direction: null };
        }
      }
      return { key: columnKey, direction: 'asc' };
    });
    setSalesPipelineCurrentPage(1);
  };

  const isSearching = Boolean(searchTerm && searchTerm.trim() !== '');

  // Handle deal filter click
  const handleDealFilterClick = async (filter) => {
    setDealFilter(prev => (prev === filter ? 'all' : filter));
    setCurrentPage(1);
  };

  // Fetch filtered opportunities based on deal filter & search criteria across all server data
  useEffect(() => {
    if (viewMode !== 'table') return;

    const fetchFilteredOpportunities = async () => {
      const currentLimit = itemsPerPage || 10;
      const currentOffset = ((currentPage || 1) - 1) * currentLimit;
      const currentUserName = getApiUserName(user);

      // Check if user has operation view access and is applying contact_owner filter
      const hasContactOwnerFilter = (isFilterApplied && selectedProperties && selectedProperties.some(p => p.property === 'contact_owner' && p.value));
      const effectiveUserName = (hasOperationViewAccess(currentUserName) && hasContactOwnerFilter) ? 'operation' : currentUserName;

      const isSearching = (searchTerm && searchTerm.trim() !== '');
      const fetchLimit = currentLimit;
      const fetchOffset = currentOffset;

      const hasActiveFilter = (dealFilter && dealFilter !== 'all') ||
        isSearching ||
        newThisWeekFilter ||
        (isFilterApplied && selectedProperties && selectedProperties.length > 0) ||
        isFilterApplied;

      const filterApiUrl = import.meta.env.VITE_FILTER_ACCOUNTS_API_URL;
      const accountsApiUrl = import.meta.env.VITE_ACCOUNTS_API_URL;
      const searchApiUrl = import.meta.env.VITE_UNIVERSAL_SEARCH_ACCOUNT_API_URL || import.meta.env.VITE_SEARCH_API_URL;

      try {
        setLoading(true);
        let response;
        let serverSearched = false;

        // 1. If searching, call dedicated search endpoint: /search?user=...&type=account&query=...
        if (isSearching && searchApiUrl) {
          try {
            lastFetchedUrlRef.current = ''; // Clear URL cache to prevent stale data after search is cleared
            const searchUrl = `${searchApiUrl}?user=${encodeURIComponent(effectiveUserName)}&type=account&query=${encodeURIComponent(searchTerm.trim())}&offset=${fetchOffset}&limit=${fetchLimit}`;
            response = await fetch(searchUrl);
            if (response && response.ok) {
              serverSearched = true;
            }
          } catch (searchErr) {
            console.warn('Dedicated account search API failed:', searchErr);
          }
        }

        // 2. If not searching or search failed, call filter API if filters active
        if ((!response || !response.ok) && hasActiveFilter && filterApiUrl) {
          const params = new URLSearchParams({
            user: effectiveUserName,
            offset: fetchOffset.toString(),
            limit: fetchLimit.toString()
          });

          if (isSearching) {
            params.append('query', searchTerm.trim());
          }

          if (dealFilter === 'with_deals') {
            params.append('account_with_deal', 'true');
          } else if (dealFilter === 'without_deals') {
            params.append('account_without_deal', 'true');
          } else if (dealFilter && dealFilter !== 'all') {
            params.append('deal_filter', dealFilter);
          }
          if (newThisWeekFilter) {
            params.append('date_type', 'in_last');
            params.append('last_count', '7');
            params.append('last_unit', 'days');
          }
          if (isFilterApplied && selectedProperties && selectedProperties.length > 0) {
            selectedProperties.forEach(p => {
              if (p.property === 'task') {
                if (p.value === 'without_task' || p.value === 'without task') {
                  params.append('account_without_task', 'true');
                } else {
                  params.append('account_with_task', 'true');
                }
              } else if (p.property === 'created_time' || p.property === 'createdTime') {
                const val = p.value || p.date;
                const from = p.fromDate || p.value;
                const to = p.toDate || p.value2;
                if ((p.dateOperator === 'between' || p.dateOperator === 'custom') && from && to) {
                  params.append('created_time_between', `${from},${to}`);
                } else if (p.dateOperator === 'on' && val) {
                  params.append('created_time_on', val);
                } else if (p.dateOperator === 'before' && val) {
                  params.append('created_time_before', val);
                } else if (p.dateOperator === 'after' && val) {
                  params.append('created_time_after', val);
                } else if (p.dateOperator === 'in_the_last' || p.dateOperator === 'in_last') {
                  const unitMap = { day: 'days', week: 'weeks', month: 'months' };
                  const count = p.count ? parseInt(p.count) : 1;
                  params.append('date_type', 'in_last');
                  params.append('last_count', count.toString());
                  params.append('last_unit', unitMap[p.period] || 'days');
                }
              } else if (p.property === 'modified_time' || p.property === 'modifiedTime') {
                const val = p.value || p.date;
                const from = p.fromDate || p.value;
                const to = p.toDate || p.value2;
                if ((p.dateOperator === 'between' || p.dateOperator === 'custom') && from && to) {
                  params.append('modified_time_between', `${from},${to}`);
                } else if (p.dateOperator === 'on' && val) {
                  params.append('modified_time_on', val);
                } else if (p.dateOperator === 'before' && val) {
                  params.append('modified_time_before', val);
                } else if (p.dateOperator === 'after' && val) {
                  params.append('modified_time_after', val);
                } else if (p.dateOperator === 'in_the_last' || p.dateOperator === 'in_last') {
                  const unitMap = { day: 'days', week: 'weeks', month: 'months' };
                  const count = p.count ? parseInt(p.count) : 1;
                  params.append('date_type', 'in_last');
                  params.append('last_count', count.toString());
                  params.append('last_unit', unitMap[p.period] || 'days');
                }
              } else if (p.property && p.value) {
                const paramKey = getFilterQueryParamKey(p.property, p.operator || 'is');
                params.append(paramKey, p.value);
              }
            });
          }

          const requestUrl = `${filterApiUrl}?${params.toString()}`;
          if (lastFetchedUrlRef.current === requestUrl && opportunities.length > 0) {
            setLoading(false);
            return;
          }
          lastFetchedUrlRef.current = requestUrl;
          response = await fetch(requestUrl);
          if (response && response.ok && isSearching) {
            serverSearched = true;
          }
        }

        // 3. Fallback to main accounts API
        if (!response || !response.ok) {
          if (accountsApiUrl) {
            const params = new URLSearchParams({
              user: effectiveUserName,
              offset: fetchOffset.toString(),
              limit: fetchLimit.toString()
            });
            const accountReqUrl = `${accountsApiUrl}?${params.toString()}`;
            if (!hasActiveFilter && lastFetchedUrlRef.current === accountReqUrl && opportunities.length > 0) {
              setLoading(false);
              return;
            }
            if (!hasActiveFilter) {
              lastFetchedUrlRef.current = accountReqUrl;
            }
            response = await fetch(accountReqUrl);
            if (!response || response.status === 500 || !response.ok) {
              const fallbackRes = await fetch(`${accountsApiUrl}?user=${encodeURIComponent(effectiveUserName)}`);
              if (fallbackRes.ok) {
                response = fallbackRes;
              }
            }
          }
        }

        let data = [];
        if (response && response.ok) {
          const responseData = await response.json();
          data = Array.isArray(responseData) ? responseData : (responseData.data || responseData.results || responseData.accounts || responseData.records || responseData.items || []);

          // If data is still not an array, try to find the first array property in the response
          if (!Array.isArray(data) || data.length === 0) {
            if (responseData && typeof responseData === 'object' && !Array.isArray(responseData)) {
              for (const key in responseData) {
                if (Array.isArray(responseData[key]) && responseData[key].length > 0) {
                  data = responseData[key];
                  break;
                }
              }
            }
          }

          if (responseData && typeof responseData.total === 'number') {
            setTotalOpportunities(responseData.total);
            if (isFilterApplied) {
              toast.success(`Filter applied: ${responseData.total} records found`, { id: 'opp-filter-toast' });
            }
            if (typeof responseData?.with_deals_total === 'number' || typeof responseData?.without_deals_total === 'number') {
              setApiDealTotals({
                with_deals: typeof responseData.with_deals_total === 'number' ? responseData.with_deals_total : 0,
                without_deals: typeof responseData.without_deals_total === 'number' ? responseData.without_deals_total : 0
              });
              if (!hasActiveFilter) {
                defaultDealTotalsRef.current = {
                  with_deals: typeof responseData.with_deals_total === 'number' ? responseData.with_deals_total : 0,
                  without_deals: typeof responseData.without_deals_total === 'number' ? responseData.without_deals_total : 0
                };
              }
            } else if (!hasActiveFilter && (defaultDealTotalsRef.current.with_deals > 0 || defaultDealTotalsRef.current.without_deals > 0)) {
              setApiDealTotals(defaultDealTotalsRef.current);
            } else if (!hasActiveFilter) {
              fetchDealTotals(true);
            } else if (dealFilter !== 'all') {
              setApiDealTotals(prev => ({
                ...prev,
                [dealFilter]: responseData.total
              }));
            }
          } else if (Array.isArray(responseData)) {
            setTotalOpportunities(responseData.length);
            if (isFilterApplied) {
              toast.success(`Filter applied: ${responseData.length} records found`, { id: 'opp-filter-toast' });
            }
            if (typeof responseData?.with_deals_total === 'number' || typeof responseData?.without_deals_total === 'number') {
              setApiDealTotals({
                with_deals: typeof responseData.with_deals_total === 'number' ? responseData.with_deals_total : 0,
                without_deals: typeof responseData.without_deals_total === 'number' ? responseData.without_deals_total : 0
              });
            } else if (!hasActiveFilter && (defaultDealTotalsRef.current.with_deals > 0 || defaultDealTotalsRef.current.without_deals > 0)) {
              setApiDealTotals(defaultDealTotalsRef.current);
            }
          } else {
            // Fallback: set total from extracted data array length (covers search API responses without total field)
            setTotalOpportunities(Array.isArray(data) ? data.length : 0);
          }
        }

        const transformedOpportunities = data.map(opp => {
          const createdTime = opp.created_time || opp.created_at || opp.createdTime || '';
          const modifiedTime = opp.modified_time || opp.modifiedTime || opp.modified_at || (createdTime || '');
          const lastActivity = opp.last_activity || opp.updated_at || opp.lastActivity || opp.last_activity_time || (createdTime || '');

          return {
            id: opp.id,
            contactName: opp.full_name || opp.contact_name || opp.name || 'Unknown',
            phoneNumber: opp.phone || opp.phone_number || '',
            alternateNumber: opp.alternate_number || opp.alternateNumber || opp.mobile || '',
            email: opp.email || '',
            companyName: opp.company_name || opp.companyName || opp.company || '',
            contactOwner: opp.owner || opp.contact_owner || opp.owner_name || 'Unassigned',
            city: opp.city || opp.mailing_city || '',
            state: opp.state || opp.mailing_state || '',
            country: opp.country || opp.mailing_country || 'IN',
            leadStatus: opp.status || opp.lead_status || opp.leadStatus || 'New',
            tags: opp.tags || opp.tag || '',
            leadSource: opp.lead_source || opp.leadSource || opp.source || '',
            description: opp.description || '',
            createdTime: createdTime,
            industry: opp.industry || '',
            createdBy: opp.created_by || opp.createdBy || opp.created_user || opp.creator || opp.created_by_name || 'System',
            modifiedBy: opp.modified_by || opp.modifiedBy || opp.modified_user || opp.modifier || opp.modified_by_name || 'System',
            lastActivity: lastActivity,
            accountName: opp.account_name || opp.accountName || '',
            accountNumber: opp.account_number || opp.accountNumber || '',
            dealPresent: opp.deal_present || 0,
            website: opp.website || '',
            accountType: opp.account_type || '',
            coOwner: opp.co_owner || '',
            coOwnerStatus: opp.co_owner_status || '',
            modifiedTime: modifiedTime
          };
        });
        setOpportunities(transformedOpportunities);
        setIsServerSearched(serverSearched);
      } catch (err) {
        console.error('Error fetching opportunities:', err);
        setIsServerSearched(false);
      } finally {
        setLoading(false);
      }
    };

    fetchFilteredOpportunities();
  }, [viewMode, dealFilter, currentPage, itemsPerPage, searchTerm, newThisWeekFilter, isFilterApplied, refreshKey]);

  // â”€â”€ Filter Logic â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const applyFilters = (deals) => {
    let filtered = [...deals];

    selectedSalesProperties.forEach(prop => {
      if (prop.property === 'deal_owner' && prop.value) {
        const values = prop.value.split(',').filter(v => v);
        if (prop.operator === 'is') {
          filtered = filtered.filter(deal => values.includes(deal.deal_owner));
        } else if (prop.operator === 'is_not' || prop.operator === "isn't") {
          filtered = filtered.filter(deal => !values.includes(deal.deal_owner));
        }
      }

      if (prop.property === 'deal_name' && prop.value) {
        const searchValue = prop.value.toLowerCase();
        if (prop.operator === 'contains') {
          filtered = filtered.filter(deal => deal.deal_name?.toLowerCase().includes(searchValue));
        } else if (prop.operator === 'equals') {
          filtered = filtered.filter(deal => deal.deal_name?.toLowerCase() === searchValue);
        } else if (prop.operator === 'starts_with') {
          filtered = filtered.filter(deal => deal.deal_name?.toLowerCase().startsWith(searchValue));
        }
      }

      if (prop.property === 'amount' && prop.value) {
        const dealAmount = parseFloat(prop.value) || 0;
        if (prop.operator === 'equals') {
          filtered = filtered.filter(deal => parseFloat(deal.deal_amount) === dealAmount);
        } else if (prop.operator === 'greater_than') {
          filtered = filtered.filter(deal => parseFloat(deal.deal_amount) > dealAmount);
        } else if (prop.operator === 'less_than') {
          filtered = filtered.filter(deal => parseFloat(deal.deal_amount) < dealAmount);
        } else if (prop.operator === 'between' && prop.value2) {
          const dealAmount2 = parseFloat(prop.value2) || 0;
          const min = Math.min(dealAmount, dealAmount2);
          const max = Math.max(dealAmount, dealAmount2);
          filtered = filtered.filter(deal => {
            const amount = parseFloat(deal.deal_amount) || 0;
            return amount >= min && amount <= max;
          });
        }
      }

      if (prop.property === 'closing_date') {
        if (prop.dateOperator === 'on' && prop.value) {
          const filterDate = parseDateRobust(prop.value);
          filtered = filtered.filter(deal => {
            const dateVal = deal.deal_close_date || deal.dealCloseDate || deal.closing_date || deal.closingDate;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && filterDate && dealDate.toDateString() === filterDate.toDateString();
          });
        } else if (prop.dateOperator === 'before' && prop.value) {
          const filterDate = parseDateRobust(prop.value);
          filtered = filtered.filter(deal => {
            const dateVal = deal.deal_close_date || deal.dealCloseDate || deal.closing_date || deal.closingDate;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && filterDate && dealDate < filterDate;
          });
        } else if (prop.dateOperator === 'after' && prop.value) {
          const filterDate = parseDateRobust(prop.value);
          filtered = filtered.filter(deal => {
            const dateVal = deal.deal_close_date || deal.dealCloseDate || deal.closing_date || deal.closingDate;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && filterDate && dealDate > filterDate;
          });
        } else if (prop.dateOperator === 'between' && (prop.fromDate || prop.value) && (prop.toDate || prop.value2)) {
          const from = prop.fromDate || prop.value;
          const to = prop.toDate || prop.value2;
          const minDate = parseDateRobust(from);
          const maxDate = parseDateRobust(to);
          if (maxDate) maxDate.setHours(23, 59, 59, 999);
          filtered = filtered.filter(deal => {
            const dateVal = deal.deal_close_date || deal.dealCloseDate || deal.closing_date || deal.closingDate;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && minDate && maxDate && dealDate >= minDate && dealDate <= maxDate;
          });
        } else if (prop.dateOperator === 'in_the_last' && prop.period) {
          const now = new Date();
          let startDate;
          if (prop.period === 'day') {
            startDate = new Date(now.setDate(now.getDate() - 1));
          } else if (prop.period === 'week') {
            startDate = new Date(now.setDate(now.getDate() - 7));
          } else if (prop.period === 'month') {
            startDate = new Date(now.setMonth(now.getMonth() - 1));
          }
          filtered = filtered.filter(deal => {
            const dateVal = deal.deal_close_date || deal.dealCloseDate || deal.closing_date || deal.closingDate;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && startDate && dealDate >= startDate;
          });
        }
      }

      if (prop.property === 'deal_type' && prop.value) {
        const values = prop.value.split(',').filter(v => v);
        if (prop.operator === 'is') {
          filtered = filtered.filter(deal => values.includes(deal.deal_type));
        } else if (prop.operator === 'is_not') {
          filtered = filtered.filter(deal => !values.includes(deal.deal_type));
        }
      }

      if (prop.property === 'deal_stage' && prop.value) {
        const values = prop.value.split(',').filter(v => v);
        if (prop.operator === 'is') {
          filtered = filtered.filter(deal => values.includes(deal.deal_stage));
        } else if (prop.operator === 'is_not') {
          filtered = filtered.filter(deal => !values.includes(deal.deal_stage));
        }
      }

      if (prop.property === 'created_by' && prop.value) {
        const values = prop.value.split(',').filter(v => v);
        if (prop.operator === 'is') {
          filtered = filtered.filter(deal => values.includes(deal.created_by));
        } else if (prop.operator === 'is_not' || prop.operator === "isn't") {
          filtered = filtered.filter(deal => !values.includes(deal.created_by));
        }
      }

      if (prop.property === 'created_time') {
        if (prop.dateOperator === 'on' && prop.value) {
          const filterDate = parseDateRobust(prop.value);
          filtered = filtered.filter(deal => {
            const dateVal = deal.created_time || deal.createdTime || deal.created_at || deal.createdAt;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && filterDate && dealDate.toDateString() === filterDate.toDateString();
          });
        } else if (prop.dateOperator === 'before' && prop.value) {
          const filterDate = parseDateRobust(prop.value);
          filtered = filtered.filter(deal => {
            const dateVal = deal.created_time || deal.createdTime || deal.created_at || deal.createdAt;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && filterDate && dealDate < filterDate;
          });
        } else if (prop.dateOperator === 'after' && prop.value) {
          const filterDate = parseDateRobust(prop.value);
          filtered = filtered.filter(deal => {
            const dateVal = deal.created_time || deal.createdTime || deal.created_at || deal.createdAt;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && filterDate && dealDate > filterDate;
          });
        } else if (prop.dateOperator === 'between' && (prop.fromDate || prop.value) && (prop.toDate || prop.value2)) {
          const from = prop.fromDate || prop.value;
          const to = prop.toDate || prop.value2;
          const minDate = parseDateRobust(from);
          const maxDate = parseDateRobust(to);
          if (maxDate) maxDate.setHours(23, 59, 59, 999);
          filtered = filtered.filter(deal => {
            const dateVal = deal.created_time || deal.createdTime || deal.created_at || deal.createdAt;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && minDate && maxDate && dealDate >= minDate && dealDate <= maxDate;
          });
        } else if (prop.dateOperator === 'in_the_last' && prop.period) {
          const now = new Date();
          let startDate;
          if (prop.period === 'day') {
            startDate = new Date(now.setDate(now.getDate() - 1));
          } else if (prop.period === 'week') {
            startDate = new Date(now.setDate(now.getDate() - 7));
          } else if (prop.period === 'month') {
            startDate = new Date(now.setMonth(now.getMonth() - 1));
          }
          filtered = filtered.filter(deal => {
            const dateVal = deal.created_time || deal.createdTime || deal.created_at || deal.createdAt;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && startDate && dealDate >= startDate;
          });
        }
      }

      if (prop.property === 'modified_by' && prop.value) {
        const values = prop.value.split(',').filter(v => v);
        if (prop.operator === 'is') {
          filtered = filtered.filter(deal => values.includes(deal.modified_by));
        } else if (prop.operator === 'is_not' || prop.operator === "isn't") {
          filtered = filtered.filter(deal => !values.includes(deal.modified_by));
        }
      }

      if (prop.property === 'modified_time') {
        if (prop.dateOperator === 'on' && prop.value) {
          const filterDate = parseDateRobust(prop.value);
          filtered = filtered.filter(deal => {
            const dateVal = deal.modified_time || deal.modifiedTime || deal.modified_at || deal.modifiedAt;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && filterDate && dealDate.toDateString() === filterDate.toDateString();
          });
        } else if (prop.dateOperator === 'before' && prop.value) {
          const filterDate = parseDateRobust(prop.value);
          filtered = filtered.filter(deal => {
            const dateVal = deal.modified_time || deal.modifiedTime || deal.modified_at || deal.modifiedAt;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && filterDate && dealDate < filterDate;
          });
        } else if (prop.dateOperator === 'after' && prop.value) {
          const filterDate = parseDateRobust(prop.value);
          filtered = filtered.filter(deal => {
            const dateVal = deal.modified_time || deal.modifiedTime || deal.modified_at || deal.modifiedAt;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && filterDate && dealDate > filterDate;
          });
        } else if (prop.dateOperator === 'between' && (prop.fromDate || prop.value) && (prop.toDate || prop.value2)) {
          const from = prop.fromDate || prop.value;
          const to = prop.toDate || prop.value2;
          const minDate = parseDateRobust(from);
          const maxDate = parseDateRobust(to);
          if (maxDate) maxDate.setHours(23, 59, 59, 999);
          filtered = filtered.filter(deal => {
            const dateVal = deal.modified_time || deal.modifiedTime || deal.modified_at || deal.modifiedAt;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && minDate && maxDate && dealDate >= minDate && dealDate <= maxDate;
          });
        } else if (prop.dateOperator === 'in_the_last' && prop.period) {
          const now = new Date();
          let startDate;
          if (prop.period === 'day') {
            startDate = new Date(now.setDate(now.getDate() - 1));
          } else if (prop.period === 'week') {
            startDate = new Date(now.setDate(now.getDate() - 7));
          } else if (prop.period === 'month') {
            startDate = new Date(now.setMonth(now.getMonth() - 1));
          }
          filtered = filtered.filter(deal => {
            const dateVal = deal.modified_time || deal.modifiedTime || deal.modified_at || deal.modifiedAt;
            if (!dateVal) return false;
            const dealDate = parseDateRobust(dateVal);
            return dealDate && startDate && dealDate >= startDate;
          });
        }
      }
    });

    return filtered;
  };

  // Compute filtered kanban deals
  const filteredKanbanDeals = useMemo(() => {
    const stages = ['Opportunity', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost', 'Invoiced', 'Paid'];
    const filteredByStage = {};

    stages.forEach(stage => {
      const stageDeals = Array.isArray(kanbanDeals[stage])
        ? kanbanDeals[stage]
        : [];

      // API already returned filtered deals
      filteredByStage[stage] = stageDeals;
    });

    return filteredByStage;
  }, [kanbanDeals, selectedSalesProperties, salesFiltersApplied, isSearching, searchTerm, kanbanUpdateTimestamp]);

  // Compute sorted list of deals for List View
  const sortedKanbanDealsList = useMemo(() => {
    const list = Object.values(filteredKanbanDeals).flat();
    if (!dealSortConfig.key || !dealSortConfig.direction) {
      return list;
    }

    const getTimeValue = (val) => {
      if (!val || val === '-') return 0;
      const parsed = new Date(val).getTime();
      return isNaN(parsed) ? 0 : parsed;
    };

    return [...list].sort((a, b) => {
      const aTime = getTimeValue(a[dealSortConfig.key]);
      const bTime = getTimeValue(b[dealSortConfig.key]);

      if (dealSortConfig.direction === 'asc') {
        if (aTime === 0 && bTime !== 0) return 1;
        if (bTime === 0 && aTime !== 0) return -1;
        return aTime - bTime;
      } else {
        if (aTime === 0 && bTime !== 0) return 1;
        if (bTime === 0 && aTime !== 0) return -1;
        return bTime - aTime;
      }
    });
  }, [filteredKanbanDeals, dealSortConfig]);

  // Dynamic summary metrics fetched directly from backend APIs:
  // - Open, Won, Closed (Lost) fetched from VITE_DEALS_SUMMARY_API_URL (deals/summary)
  // - Total count fetched from VITE_DEALS_API_URL (deals)
  const [dealSummaryMetrics, setDealSummaryMetrics] = useState({
    total: 0,
    open: 0,
    won: 0,
    closed: 0
  });

  useEffect(() => {
    let active = true;

    const fetchDealsSummaryAndTotal = async () => {
      const currentUser = getApiUserName(user);
      const dealsSummaryApiUrl = import.meta.env.VITE_DEALS_SUMMARY_API_URL;
      const dealsApiUrl = import.meta.env.VITE_DEALS_API_URL;

      try {
        const [summaryRes, dealsRes] = await Promise.all([
          fetch(`${dealsSummaryApiUrl}?user=${encodeURIComponent(currentUser)}`).catch(() => null),
          fetch(`${dealsApiUrl}?user=${encodeURIComponent(currentUser)}&offset=0&limit=1`).catch(() => null)
        ]);

        let summaryData = null;
        let dealsData = null;

        if (summaryRes && summaryRes.ok) {
          summaryData = await summaryRes.json();
        }
        if (dealsRes && dealsRes.ok) {
          dealsData = await dealsRes.json();
        }

        if (!active) return;

        const openCount = summaryData?.open ?? 0;
        const wonCount = summaryData?.won ?? 0;
        const closedCount = summaryData?.closed ?? 0;
        const totalCount = dealsData?.total ?? dealsData?.count ?? dealsData?.total_count ?? (openCount + wonCount + closedCount);

        setDealSummaryMetrics({
          total: totalCount,
          open: openCount,
          won: wonCount,
          closed: closedCount
        });
      } catch (err) {
        console.error('Error fetching deals summary metrics:', err);
      }
    };

    fetchDealsSummaryAndTotal();

    return () => {
      active = false;
    };
  }, [user?.name, user?.phone_number, kanbanUpdateTimestamp]);

  // Calculate deal metrics for summary
  const dealMetrics = useMemo(() => {
    // If filters are applied, compute metrics from the filtered local list
    if (salesFiltersApplied || searchTerm || newThisWeekFilter) {
      const allDeals = Object.values(filteredKanbanDeals).flat();
      const openDeals = allDeals.filter(deal =>
        ['Opportunity', 'Proposal', 'Negotiation'].includes(deal.deal_stage)
      );
      const positiveDeals = allDeals.filter(deal =>
        ['Closed Won', 'Invoiced', 'Paid'].includes(deal.deal_stage)
      );
      const negativeDeals = allDeals.filter(deal =>
        deal.deal_stage === 'Closed Lost'
      );

      return {
        total: allDeals.length,
        open: openDeals.length,
        positive: positiveDeals.length,
        negative: negativeDeals.length
      };
    }

    // Otherwise use exact counts fetched directly from backend APIs (deals/summary & deals total)
    return {
      total: dealSummaryMetrics.total,
      open: dealSummaryMetrics.open,
      positive: dealSummaryMetrics.won,
      negative: dealSummaryMetrics.closed
    };
  }, [filteredKanbanDeals, salesFiltersApplied, searchTerm, newThisWeekFilter, dealSummaryMetrics]);



  // Reset Sales Pipeline Filters
  const resetSalesFilters = () => {
    setSelectedSalesProperties([]);
    setCurrentSalesProperty('');
    setSalesFiltersApplied(false);
    fetchAllKanbanDeals(); // Reload all deals when filters are reset
  };

  // Apply Sales Pipeline Filters via API
  // Apply Sales Pipeline Filters via API
  const applySalesFilters = async () => {
    if (isApplyingSalesFilters) return;
    setIsApplyingSalesFilters(true);
    setIsDealsLoading(true);
    setSalesFiltersSuccess(false);
    try {
      const apiUrl = import.meta.env.VITE_FILTER_DEALS_API_URL;
      if (!apiUrl) {

        toast.error('Filter API URL not configured');
        return;
      }

      const currentUser = getApiUserName(user);
      // Only use operation username when deal_owner filter is specifically applied with a value
      const hasDealOwnerFilter = selectedSalesProperties && selectedSalesProperties.some(p => p.property === 'deal_owner' && p.value && p.value.trim() !== '');
      const effectiveUserName = (hasOperationViewAccess(currentUser) && hasDealOwnerFilter) ? 'operation' : currentUser;
      
      let url = `${apiUrl}?user=${encodeURIComponent(effectiveUserName)}`;
      const urlParams = [];

      if (searchTerm && searchTerm.trim()) {
        urlParams.push(`query=${encodeURIComponent(searchTerm.trim())}`);
      }

      // Maps each date-property to its backend date_field name
      const dateFieldMap = {
        closing_date: 'deal_close_date',
        created_time: 'created_time',
        modified_time: 'modified_time',
        payment_received_time: 'payment_received_time'
      };

      selectedSalesProperties.forEach(filter => {
        // â”€â”€ Deal Owner: deal_owner_is / deal_owner_is_not â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        if (filter.property === 'deal_owner' && filter.value) {
          const param = (filter.operator === "isn't" || filter.operator === 'is not') ? 'deal_owner_is_not' : 'deal_owner_is';
          filter.value.split(',').filter(v => v.trim()).forEach(value => {
            urlParams.push(`${param}=${encodeURIComponent(value.trim())}`);
          });
        }

        // â”€â”€ Deal Name: deal_name_operator=contains/equals/starts_with â”€â”€â”€â”€â”€â”€
        else if (filter.property === 'deal_name' && (filter.value || filter.searchTerm)) {
          const operator = filter.operator || 'contains';
          urlParams.push(`deal_name_operator=${operator}`);
          urlParams.push(`deal_name=${encodeURIComponent(filter.value || filter.searchTerm)}`);
        }

        // â”€â”€ Amount: equals / greater_than / less_than / between â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        else if (filter.property === 'amount' && (filter.value || filter.operator === 'between')) {
          if (filter.operator === 'between') {
            urlParams.push(`amount_operator=between`);
            urlParams.push(`from_amount=${encodeURIComponent(filter.value || '0')}`);
            urlParams.push(`to_amount=${encodeURIComponent(filter.value2 || '')}`);
          } else {
            const operator = filter.operator || 'equals';
            urlParams.push(`amount_operator=${operator}`);
            urlParams.push(`amount=${encodeURIComponent(filter.value)}`);
          }
        }

        // â”€â”€ Deal Type: deal_type_is / deal_type_is_not â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        else if (filter.property === 'deal_type' && filter.value) {
          const param = filter.operator === 'is not' ? 'deal_type_is_not' : 'deal_type_is';
          filter.value.split(',').filter(v => v.trim()).forEach(value => {
            urlParams.push(`${param}=${encodeURIComponent(value.trim())}`);
          });
        }

        // â”€â”€ Deal Stage: deal_stage_is / deal_stage_is_not â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        else if (filter.property === 'deal_stage' && filter.value) {
          const param = filter.operator === 'is not' ? 'deal_stage_is_not' : 'deal_stage_is';
          filter.value.split(',').filter(v => v.trim()).forEach(value => {
            urlParams.push(`${param}=${encodeURIComponent(value.trim())}`);
          });
        }

        // â”€â”€ Created By: created_by_is / created_by_is_not â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        else if (filter.property === 'created_by' && filter.value) {
          const param = (filter.operator === "isn't" || filter.operator === 'is not') ? 'created_by_is_not' : 'created_by_is';
          filter.value.split(',').filter(v => v.trim()).forEach(value => {
            urlParams.push(`${param}=${encodeURIComponent(value.trim())}`);
          });
        }

        // â”€â”€ Modified By: modified_by_is / modified_by_is_not â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        else if (filter.property === 'modified_by' && filter.value) {
          const param = (filter.operator === "isn't" || filter.operator === 'is not') ? 'modified_by_is_not' : 'modified_by_is';
          filter.value.split(',').filter(v => v.trim()).forEach(value => {
            urlParams.push(`${param}=${encodeURIComponent(value.trim())}`);
          });
        }

        // â”€â”€ Date filters: closing_date / created_time / modified_time â”€â”€â”€â”€â”€
        else if (['closing_date', 'created_time', 'modified_time'].includes(filter.property)) {
          const dateField = dateFieldMap[filter.property];

          if (filter.dateOperator === 'on' && filter.value) {
            urlParams.push(`date_field=${dateField}`);
            urlParams.push(`date_type=on`);
            urlParams.push(`date=${encodeURIComponent(filter.value)}`);
          } else if (filter.dateOperator === 'before' && filter.value) {
            urlParams.push(`date_field=${dateField}`);
            urlParams.push(`date_type=before`);
            urlParams.push(`date=${encodeURIComponent(filter.value)}`);
          } else if (filter.dateOperator === 'after' && filter.value) {
            urlParams.push(`date_field=${dateField}`);
            urlParams.push(`date_type=after`);
            urlParams.push(`date=${encodeURIComponent(filter.value)}`);
          } else if (filter.dateOperator === 'between' && (filter.fromDate || filter.value) && (filter.toDate || filter.value2)) {
            const from = filter.fromDate || filter.value;
            const to = filter.toDate || filter.value2;
            urlParams.push(`date_field=${dateField}`);
            urlParams.push(`date_type=between`);
            urlParams.push(`from=${encodeURIComponent(from)}`);
            urlParams.push(`to=${encodeURIComponent(to)}`);
            urlParams.push(`from_date=${encodeURIComponent(from)}`);
            urlParams.push(`to_date=${encodeURIComponent(to)}`);
            urlParams.push(`${dateField}_between=${encodeURIComponent(from)},${encodeURIComponent(to)}`);
          } else if (filter.dateOperator === 'in_the_last' && filter.period) {
            const unitMap = { day: 'days', week: 'weeks', month: 'months' };
            const countMap = { day: 1, week: 7, month: 30 };
            // Use custom count if provided, otherwise use default countMap
            const count = filter.count ? parseInt(filter.count) : countMap[filter.period] || 1;
            urlParams.push(`date_field=${dateField}`);
            urlParams.push(`date_type=in_last`);
            urlParams.push(`last_count=${count}`);
            urlParams.push(`last_unit=${unitMap[filter.period] || 'days'}`);
          }
        }

        // ── Invoice Received Time & Payment Received Time ──
        else if (filter.property === 'invoice_received_time' || filter.property === 'payment_received_time') {
          const prefix = filter.property === 'invoice_received_time' ? 'invoice' : 'payment';
          const op = filter.dateOperator || 'on';

          if (op === 'on' && filter.value) {
            urlParams.push(`${prefix}_date_type=On`);
            urlParams.push(`${prefix}_date=${encodeURIComponent(filter.value)}`);
          } else if (op === 'before' && filter.value) {
            urlParams.push(`${prefix}_date_type=Before`);
            urlParams.push(`${prefix}_date=${encodeURIComponent(filter.value)}`);
          } else if (op === 'after' && filter.value) {
            urlParams.push(`${prefix}_date_type=After`);
            urlParams.push(`${prefix}_date=${encodeURIComponent(filter.value)}`);
          } else if (op === 'between' && (filter.fromDate || filter.value) && (filter.toDate || filter.value2)) {
            const from = filter.fromDate || filter.value;
            const to = filter.toDate || filter.value2;
            urlParams.push(`${prefix}_date_type=Between`);
            urlParams.push(`${prefix}_from=${encodeURIComponent(from)}`);
            urlParams.push(`${prefix}_to=${encodeURIComponent(to)}`);
          } else if (op === 'in_last_30_days') {
            urlParams.push(`${prefix}_date_type=In_Last`);
            urlParams.push(`${prefix}_last_count=30`);
            urlParams.push(`${prefix}_last_unit=days`);
          } else if (op === 'in_last_2_weeks') {
            urlParams.push(`${prefix}_date_type=In_Last`);
            urlParams.push(`${prefix}_last_count=2`);
            urlParams.push(`${prefix}_last_unit=weeks`);
          } else if (op === 'in_last_6_months') {
            urlParams.push(`${prefix}_date_type=In_Last`);
            urlParams.push(`${prefix}_last_count=6`);
            urlParams.push(`${prefix}_last_unit=months`);
          } else if (op === 'in_the_last' && filter.period) {
            const unitMap = { day: 'days', week: 'weeks', month: 'months' };
            const countMap = { day: 1, week: 7, month: 30 };
            const count = filter.count ? parseInt(filter.count) : (countMap[filter.period] || 1);
            urlParams.push(`${prefix}_date_type=In_Last`);
            urlParams.push(`${prefix}_last_count=${count}`);
            urlParams.push(`${prefix}_last_unit=${unitMap[filter.period] || 'days'}`);
          }
        }
      });

      let response;
      const dealsSearchApiUrl = import.meta.env.VITE_DEALS_SEARCH_API_URL;

      if (searchTerm && searchTerm.trim()) {
        try {
          const searchUrl = `${dealsSearchApiUrl}?user=${encodeURIComponent(currentUser)}&query=${encodeURIComponent(searchTerm.trim())}`;
          response = await fetch(searchUrl);
        } catch (searchErr) {
          console.warn('Dedicated deal search API failed:', searchErr);
        }
      }

      if (!response || !response.ok) {
        if (urlParams.length > 0) {
          url += '&' + urlParams.join('&');
        }



        response = await fetch(url, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          }
        });
      }



      if (!response.ok) {
        const errorText = await response.text();
        console.error('Filter error response:', errorText);
        throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
      }

      const result = await response.json();

      // Extract deals array from various possible response formats
      let extractedData = null;
      if (Array.isArray(result)) {
        extractedData = result;
      } else if (result && typeof result === 'object') {
        extractedData = result.data || result.results || result.records || result.items || result.deals || null;
        // Fallback: find first array property in response
        if (!Array.isArray(extractedData) || extractedData.length === 0) {
          for (const key in result) {
            if (Array.isArray(result[key]) && result[key].length > 0) {
              extractedData = result[key];
              break;
            }
          }
        }
      }

      if (Array.isArray(extractedData)) {
        let allData = [...extractedData];
        const totalRecords = result.total || allData.length;

        // If backend returned paginated results with has_more/next_offset, fetch remaining batches!
        let currentNextOffset = result.next_offset || (result.has_more ? allData.length : null);
        while ((result.has_more || (currentNextOffset && allData.length < totalRecords)) && currentNextOffset) {
          try {
            const nextUrl = `${url}&offset=${currentNextOffset}&limit=1000`;

            const nextResponse = await fetch(nextUrl, {
              method: 'GET',
              headers: { 'Content-Type': 'application/json' }
            });
            if (!nextResponse.ok) break;
            const nextResult = await nextResponse.json();
            const nextItems = Array.isArray(nextResult.data) ? nextResult.data : [];
            if (nextItems.length === 0) break;
            allData = [...allData, ...nextItems];
            if (nextResult.has_more && nextResult.next_offset && nextResult.next_offset !== currentNextOffset) {
              currentNextOffset = nextResult.next_offset;
            } else if (nextItems.length > 0 && allData.length < totalRecords) {
              currentNextOffset += nextItems.length;
            } else {
              break;
            }
          } catch (loopErr) {
            console.warn('Error fetching additional filter pages:', loopErr);
            break;
          }
        }

        // Group filtered deals by stage (safely preserving ALL records)
        const dealsByStage = {
          'Opportunity': [],
          'Proposal': [],
          'Negotiation': [],
          'Closed Won': [],
          'Closed Lost': [],
          'Invoiced': [],
          'Paid': []
        };

        const knownStagesMap = {
          'opportunity': 'Opportunity',
          'proposal': 'Proposal',
          'negotiation': 'Negotiation',
          'closed won': 'Closed Won',
          'closed lost': 'Closed Lost',
          'invoiced': 'Invoiced',
          'paid': 'Paid'
        };

        allData.forEach(deal => {
          const normalizedStage = deal.deal_stage ? String(deal.deal_stage).trim().toLowerCase() : '';
          const mappedStage = knownStagesMap[normalizedStage] || 'Opportunity';
          dealsByStage[mappedStage].push(deal);
        });

        setKanbanDeals(dealsByStage);
        if (selectedSalesProperties.length > 0) {
          setSalesFiltersApplied(true);
          setSalesFiltersSuccess(true);
          toast.success(`Filter applied successfully! Found ${allData.length} records.`);
          setTimeout(() => {
            setSalesFiltersSuccess(false);
            setSalesFilterSidebarOpen(false);
          }, 500);
        } else {
          setSalesFiltersApplied(false);
        }
      } else {
        console.error('API returned unexpected format:', result);
        toast.error('Failed to apply filter: Unexpected response format');
      }
    } catch (err) {
      console.error('Error applying sales filters:', err);
      toast.error(`Error applying filter: ${err.message || 'Unknown error occurred'}`);
    } finally {
      setIsApplyingSalesFilters(false);
      setIsDealsLoading(false);
    }
  };

  // â”€â”€ Static option lists (same as LeadPipeline) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const statusConfig = {
    'Yet to Contact': { color: '#3b82f6', label: 'Yet to Contact' },
    'Attempted to Contact': { color: '#f59e0b', label: 'Attempted to Contact' },
    'Contacted': { color: '#8b5cf6', label: 'Contacted' },
    'Starter': { color: '#14b8a6', label: 'Starter' },
    'Growth': { color: '#0ea5e9', label: 'Growth' },
    'Enterprise': { color: '#6366f1', label: 'Enterprise' },
    'Follow-up 1': { color: '#10b981', label: 'Follow-up 1' },
    'Follow-up 2': { color: '#06b6d4', label: 'Follow-up 2' },
    'In Discussion': { color: '#8b5cf6', label: 'In Discussion' },
    'Interested': { color: '#10b981', label: 'Interested' },
    'Junk': { color: '#ef4444', label: 'Junk' }
  };



  const [greenTeamAssignedDealIds, setGreenTeamAssignedDealIds] = useState([]);
  const [greenTeamAssignments, setGreenTeamAssignments] = useState([]);
  const [showGreenTeamAssignmentDetails, setShowGreenTeamAssignmentDetails] = useState(false);
  const [greenTeamAssignmentDetails, setGreenTeamAssignmentDetails] = useState(null);
  const [loadingGreenTeamDetails, setLoadingGreenTeamDetails] = useState(false);
  const [isEditingGreenTeamDetails, setIsEditingGreenTeamDetails] = useState(false);
  const [editingGreenTeamDetails, setEditingGreenTeamDetails] = useState({});
  const [savingGreenTeamDetails, setSavingGreenTeamDetails] = useState(false);

  // Fetch Green Team assignments to check which deal IDs are already assigned
  const fetchGreenTeamAssignedDealIds = async () => {
    try {
      const GREEN_TEAM_GET_ASSIGNMENTS_URL = import.meta.env.VITE_GREEN_TEAM_GET_ASSIGNMENTS_URL;
      if (!GREEN_TEAM_GET_ASSIGNMENTS_URL) {
        return;
      }

      const response = await axios.get(GREEN_TEAM_GET_ASSIGNMENTS_URL, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user?.jwt || user?.token || ''}`
        }
      });

      if (response.data && response.data.assignments && Array.isArray(response.data.assignments)) {
        const assignedDealIds = response.data.assignments.map(assignment => assignment.deal_id?.toString());
        setGreenTeamAssignedDealIds(assignedDealIds);
        setGreenTeamAssignments(response.data.assignments);
        console.log('Green Team assigned deal IDs:', assignedDealIds);
      }
    } catch (error) {
      console.error('Error fetching Green Team assignments:', error);
    }
  };

  // Helper function to check if a deal is assigned to Green Team and get its current stage
  const isDealAssignedToGreenTeam = (deal) => {
    const dealId = deal.deal_id?.toString() || deal.id?.toString();
    return greenTeamAssignedDealIds.includes(dealId);
  };

  // Helper function to get the current stage for a deal assigned to Green Team
  const getDealCurrentStage = (deal) => {
    const dealId = deal.deal_id?.toString() || deal.id?.toString();
    // Check if we have the assignment details already loaded
    if (greenTeamAssignmentDetails && greenTeamAssignmentDetails.deal_id?.toString() === dealId) {
      return greenTeamAssignmentDetails.current_stage || greenTeamAssignmentDetails.stage || 'New Assignment';
    }
    // Try to get stage from the assignments data
    if (greenTeamAssignments && Array.isArray(greenTeamAssignments)) {
      const assignment = greenTeamAssignments.find(a => a.deal_id?.toString() === dealId);
      if (assignment) {
        return assignment.current_stage || assignment.stage || 'New Assignment';
      }
    }
    // Otherwise, return default
    return 'New Assignment';
  };

  // Fetch Green Team assignment details for a specific deal
  const fetchGreenTeamAssignmentDetails = async (dealId) => {
    try {
      setLoadingGreenTeamDetails(true);
      const GREEN_TEAM_GET_ASSIGNMENTS_URL = import.meta.env.VITE_GREEN_TEAM_GET_ASSIGNMENTS_URL;
      if (!GREEN_TEAM_GET_ASSIGNMENTS_URL) {
        setLoadingGreenTeamDetails(false);
        return;
      }

      const response = await axios.get(GREEN_TEAM_GET_ASSIGNMENTS_URL, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user?.jwt || user?.token || ''}`
        }
      });

      if (response.data && response.data.assignments && Array.isArray(response.data.assignments)) {
        const assignment = response.data.assignments.find(a => a.deal_id?.toString() === dealId.toString());
        if (assignment) {
          // Ensure these fields are preserved with fallbacks
          const assignmentWithFallbacks = {
            ...assignment,
            contact_name: assignment.contact_name || '-',
            amount: assignment.amount || '-',
            closing_date: assignment.closing_date || '-',
            current_stage: assignment.current_stage || assignment.stage || 'New Assignment'
          };
          setGreenTeamAssignmentDetails(assignmentWithFallbacks);
          setEditingGreenTeamDetails(assignmentWithFallbacks);
          setShowGreenTeamAssignmentDetails(true);
        } else {
          toast.error('Assignment details not found');
        }
      }
    } catch (error) {
      console.error('Error fetching Green Team assignment details:', error);
      toast.error('Failed to fetch assignment details');
    } finally {
      setLoadingGreenTeamDetails(false);
    }
  };

  // Helper function to get button text based on current stage
  const getGreenTeamButtonText = (currentStage) => {
    switch (currentStage) {
      case 'New Assignment':
        return 'Assigned to Green Team';
      case 'In Progress':
        return 'In Progress';
      case 'Review':
        return 'Review';
      case 'Completed':
        return 'Completed';
      default:
        return 'Assigned to Green Team';
    }
  };

  // Save Green Team assignment details
  const saveGreenTeamAssignmentDetails = async () => {
    try {
      setSavingGreenTeamDetails(true);
      if (!GREEN_TEAM_POST_ASSIGNMENT_URL) {
        toast.error('API URL not configured');
        return;
      }

      // Build the payload with only changed fields
      const payload = {
        deal_id: editingGreenTeamDetails.deal_id
      };

      // Add fields that have changed (excluding non-editable fields)
      const editableFields = ['type', 'admin_number', 'admin_name', 'farmer_number', 'farmer_name', 'total_acres', 'plan', 'description'];

      editableFields.forEach(field => {
        if (editingGreenTeamDetails[field] !== greenTeamAssignmentDetails[field]) {
          payload[field] = editingGreenTeamDetails[field];
        }
      });

      const response = await axios.post(GREEN_TEAM_POST_ASSIGNMENT_URL, payload, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user?.jwt || user?.token || ''}`
        }
      });

      if (response.data) {
        toast.success('Assignment details updated successfully');
        setGreenTeamAssignmentDetails(editingGreenTeamDetails);
        setIsEditingGreenTeamDetails(false);
        // Refresh the assignment list
        fetchGreenTeamAssignedDealIds();
      }
    } catch (error) {
      console.error('Error saving Green Team assignment details:', error);
      toast.error('Failed to update assignment details');
    } finally {
      setSavingGreenTeamDetails(false);
    }
  };

  // Handle field change in edit mode
  const handleGreenTeamFieldChange = (field, value) => {
    setEditingGreenTeamDetails(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Cancel editing
  const cancelGreenTeamEditing = () => {
    setEditingGreenTeamDetails(greenTeamAssignmentDetails);
    setIsEditingGreenTeamDetails(false);
  };

  // Fetch Green Team assignments when component mounts
  useEffect(() => {
    fetchGreenTeamAssignedDealIds();
  }, []);

  // â”€â”€ Helper: get all available owners combining predefined & dynamic loaded data â”€â”€
  const getAllAvailableOwners = () => {
    const options = predefinedContactOwners || [];
    const currentUserName = getApiUserName(user);
    return filterContactOwnerOptions(options, currentUserName);
  };

  // â”€â”€ Helper: unique contact owners â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const getUniqueContactOwners = () => {
    return getAllAvailableOwners();
  };





  // â”€â”€ Helper: get icon for timeline field â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const getTimelineIcon = (field) => {
    const iconMap = {
      'contactName': User,
      'phoneNumber': Phone,
      'email': Mail,
      'companyName': Building,
      'alternateNumber': Phone,
      'city': MapPin,
      'state': Map,
      'country': Globe,
      'leadStatus': Activity,
      'industry': Briefcase,
      'contactOwner': UserCheck,
      'leadSource': TrendingUp,
      'tags': Tag,
      'notes': MessageSquare,
      'description': FileText
    };
    const IconComponent = iconMap[field] || FileEdit;
    return IconComponent;
  };

  // Add note using API
  const handleAddNote = async () => {
    if (!noteInput.trim()) {
      toast.error('Please enter a note');
      return;
    }

    if (!selectedUser) {
      toast.error('No opportunity selected');
      return;
    }

    // Check if user can add note to this opportunity
    const currentUserName = getApiUserName(user);
    const targetOpp = opportunities.find(o => String(o.id) === String(selectedUser.id)) || selectedUser;
    const oppContactOwner = targetOpp.contactOwner || targetOpp.owner || targetOpp.contact_owner || targetOpp.owner_name || '';
    if (!canModifyLead(currentUserName, oppContactOwner)) {
      toast.error('You can only add notes to opportunities where you are the contact owner');
      return;
    }

    setAddingNote(true);
    const url = import.meta.env.VITE_LEAD_ACTIVITY_API_URL;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lead_id: String(selectedUser.id),
          activity_type: 'note',
          message: noteInput.trim(),
          user: currentUserName
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error adding note:', errorText);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success || result.message || result.id) {
        toast.success('Update added successfully');
        setNoteInput('');
        fetchTimeline(selectedUser.id);
        fetchActivities(selectedUser.id);
      } else {
        toast.error('Failed to add note');
      }
    } catch (err) {
      console.error('Error adding note:', err);
      toast.error('Failed to add note');
    } finally {
      setAddingNote(false);
    }
  };

  // Update note using API
  const handleUpdateNote = async (noteId, updatedMessage) => {
    if (!updatedMessage || !updatedMessage.trim()) {
      toast.error('Please enter a note');
      return;
    }

    // Check if user can update note on this opportunity
    const currentUserName = getApiUserName(user);
    if (selectedUser) {
      const targetOpp = opportunities.find(o => String(o.id) === String(selectedUser.id)) || selectedUser;
      const oppContactOwner = targetOpp.contactOwner || targetOpp.owner || targetOpp.contact_owner || targetOpp.owner_name || '';
      if (!canModifyLead(currentUserName, oppContactOwner)) {
        toast.error('You can only update notes on opportunities where you are the contact owner');
        return;
      }
    }

    const activityApiUrl = import.meta.env.VITE_LEAD_ACTIVITY_API_URL;

    try {
      const payload = {
        id: String(noteId),
        activity_type: 'note',
        message: updatedMessage.trim(),
        user: currentUserName
      };

      const response = await fetch(activityApiUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error updating note:', errorText);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success || result.message || result.id) {
        toast.success('Note updated successfully');
        if (selectedUser) {
          fetchTimeline(selectedUser.id);
          fetchActivities(selectedUser.id);
        }
      } else {
        toast.error('Failed to update note');
      }
    } catch (err) {
      console.error('Error updating note:', err);
      toast.error('Failed to update note');
    }
  };

  // Fetch deals by stage for Kanban dashboard
  const fetchDealsByStage = async (stage, stageOffset = 0, stageLimit = 50) => {
    try {
      const apiUrl = import.meta.env.VITE_FILTER_DEALS_API_URL || import.meta.env.VITE_DEALS_API_URL;
      if (!apiUrl) {

        return { deals: [], total: 0 };
      }

      const currentUser = getApiUserName(user);
      // Only use operation username when deal_owner filter is specifically applied with a value
      const hasDealOwnerFilter = selectedSalesProperties && selectedSalesProperties.some(p => p.property === 'deal_owner' && p.value && p.value.trim() !== '');
      const effectiveUserName = (hasOperationViewAccess(currentUser) && hasDealOwnerFilter) ? 'operation' : currentUser;
      
      const response = await fetch(`${apiUrl}?user=${encodeURIComponent(effectiveUserName)}&deal_stage=${encodeURIComponent(stage)}&offset=${stageOffset}&limit=${stageLimit}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();


      const dealsList = Array.isArray(result) ? result : (result.data || result.results || result.deals || []);
      const totalCount = result.total !== undefined ? result.total : (result.count !== undefined ? result.count : dealsList.length);
      const totalVal = result.total_value || result.total_amount || result.sum_amount || result.total_val || null;

      const deals = dealsList.map(deal => ({
        ...deal,
        account_name: deal.account_name || '',
        account_number: deal.account_number || '',
        created_time: deal.created_time || '',
        created_by: deal.created_by || '',
        payment_received_time: deal.payment_received_time || '',
        invoice_received_time: deal.invoice_received_time || ''
      }));

      return { deals, total: totalCount, totalValue: totalVal };
    } catch (err) {
      console.error(`Error fetching deals for stage ${stage}:`, err);
      return { deals: [], total: 0, totalValue: null };
    }
  };

  // Fetch all deals for all stages concurrently using Promise.all (initial batch offset=0, limit=50)
  const fetchAllKanbanDeals = async () => {
    setIsDealsLoading(true);
    const stages = ['Opportunity', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost', 'Invoiced', 'Paid'];

    try {
      const dealStageAmountApiUrl = import.meta.env.VITE_DEAL_STAGE_AMOUNT_API_URL;
      const currentUser = getApiUserName(user);
      console.log('Fetching kanban deals for user:', currentUser, 'User role:', user?.role);

      const [results, dealStageAmountRes] = await Promise.all([
        Promise.all(stages.map(stage => fetchDealsByStage(stage, 0, 50))),
        dealStageAmountApiUrl
          ? axios.get(`${dealStageAmountApiUrl}?user=${encodeURIComponent(currentUser)}`).catch(err => {
            console.error('Error fetching deal stage amounts:', err);
            return null;
          })
          : Promise.resolve(null)
      ]);

      const dealsByStage = {};
      const totalsByStage = {};
      const valuesByStage = {};
      const dealStageAmounts = dealStageAmountRes?.data || {};

      stages.forEach((stage, index) => {
        dealsByStage[stage] = results[index].deals;
        totalsByStage[stage] = results[index].total;

        let apiAmount = dealStageAmounts[stage];
        if (apiAmount === undefined || apiAmount === null) {
          const lowerStage = stage.toLowerCase();
          const matchedKey = Object.keys(dealStageAmounts).find(k => k.toLowerCase() === lowerStage);
          if (matchedKey) {
            apiAmount = dealStageAmounts[matchedKey];
          }
        }

        if (apiAmount !== undefined && apiAmount !== null) {
          valuesByStage[stage] = parseFloat(apiAmount) || 0;
        } else if (results[index].totalValue !== null && results[index].totalValue !== undefined) {
          valuesByStage[stage] = results[index].totalValue;
        }
      });

      setKanbanDeals(dealsByStage);
      setStageTotals(totalsByStage);
      setStageValues(valuesByStage);
    } catch (err) {
      console.error('Error fetching all kanban deals:', err);
    } finally {
      setIsDealsLoading(false);
    }
  };

  // Apply search/filters automatically for Deal Pipeline (Kanban) when state changes
  useEffect(() => {
    if (viewMode !== 'kanban') return;

    if (searchTerm || (salesFiltersApplied && selectedSalesProperties.length > 0) || newThisWeekFilter) {
      applySalesFilters();
    } else {
      setSalesFiltersApplied(false);
      // Force re-fetch when filters are cleared to ensure we get Aymen's data
      fetchAllKanbanDeals();
    }
  }, [viewMode, searchTerm, newThisWeekFilter, refreshKey, salesFiltersApplied, selectedSalesProperties]);

  // Infinite scroll: fetch next batch of 50 deals for a specific stage when user scrolls near column bottom
  const handleLoadMoreStageDeals = async (stage) => {
    // If any filter or search is applied, do not load or append more deals on scroll
    if (salesFiltersApplied || isSearching || (searchTerm && searchTerm.trim()) || (selectedSalesProperties && selectedSalesProperties.length > 0) || newThisWeekFilter) {
      return;
    }

    if (loadingMoreStages[stage]) return;

    const currentDeals = kanbanDeals[stage] || [];
    const totalForStage = stageTotals[stage] || 0;

    if (currentDeals.length >= totalForStage) return;

    try {
      setLoadingMoreStages(prev => ({ ...prev, [stage]: true }));

      const nextOffset = currentDeals.length;
      const { deals: newDeals } = await fetchDealsByStage(stage, nextOffset, 50);

      if (newDeals.length > 0) {
        setKanbanDeals(prev => {
          const existing = prev[stage] || [];
          const existingIds = new Set(existing.map(d => String(d.deal_id || d.id)));
          const uniqueNewDeals = newDeals.filter(d => !existingIds.has(String(d.deal_id || d.id)));
          return {
            ...prev,
            [stage]: [...existing, ...uniqueNewDeals]
          };
        });
      }
    } catch (err) {
      console.error(`Error loading more deals for stage ${stage}:`, err);
    } finally {
      setLoadingMoreStages(prev => ({ ...prev, [stage]: false }));
    }
  };

  // Helper to format date strings for input
  const formatDateForInput = (dateStr) => {
    if (!dateStr) return '';
    if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
      return dateStr.slice(0, 10);
    }
    try {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
    } catch (e) { }
    return dateStr;
  };

  const formatTimeForInput = (dateStr, timeStr) => {
    if (timeStr && /^\d{2}:\d{2}/.test(timeStr)) {
      return timeStr.slice(0, 5);
    }
    if (dateStr && dateStr.includes('T')) {
      const t = dateStr.split('T')[1];
      if (t) return t.slice(0, 5);
    }
    if (dateStr && dateStr.includes(' ')) {
      const parts = dateStr.split(' ');
      if (parts[1] && /^\d{2}:\d{2}/.test(parts[1])) {
        return parts[1].slice(0, 5);
      }
    }
    return '23:59';
  };

  // Add task using API
  const handleAddTask = async () => {
    if ((!editTaskField || editTaskField === 'task_name') && (!taskName || !taskName.trim())) {
      toast.error('Please select task type');
      return;
    }

    if ((!editTaskField || editTaskField === 'due_date') && (!taskDueDate || !taskDueDate.trim())) {
      toast.error('Please select due date');
      return;
    }

    if ((!editTaskField || editTaskField === 'status') && (!taskStatus || !taskStatus.trim() || taskStatus === 'Choose a Task status' || taskStatus === 'Choose a Task Stage')) {
      toast.error('Please select status');
      return;
    }

    if (!selectedUser) {
      toast.error('No opportunity selected');
      return;
    }

    // Check if user can add task to this opportunity
    const currentUserName = getApiUserName(user);
    const targetOpp = opportunities.find(o => String(o.id) === String(selectedUser.id)) || selectedUser;
    const oppContactOwner = targetOpp.contactOwner || targetOpp.owner || targetOpp.contact_owner || targetOpp.owner_name || '';
    if (!canModifyLead(currentUserName, oppContactOwner)) {
      toast.error('You can only add tasks to opportunities where you are the contact owner');
      return;
    }

    setAddingTask(true);
    const url = import.meta.env.VITE_LEAD_ACTIVITY_API_URL;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lead_id: String(selectedUser.id),
          activity_type: 'task',
          task_name: taskName,
          due_date: taskDueDate ? formatDateForInput(taskDueDate) : '',
          due_time: taskDueTime ? taskDueTime.slice(0, 5) : '23:59',
          status: taskStatus,
          task_owner: taskOwner || currentUserName,
          user: currentUserName
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error adding task:', errorText);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success || result.message || result.id) {
        toast.success('Task created successfully');
        if (selectedUser?.id && taskStatus) {
          updateAccountTaskCache(selectedUser.id, taskStatus, taskName);
          setOpportunities(prev => prev.map(o => o.id === selectedUser.id ? { ...o, taskStatus: taskStatus, taskName: taskName } : o));
          setSelectedUser(prev => prev ? { ...prev, taskStatus: taskStatus, taskName: taskName } : prev);
        }
        setTaskName('');
        setTaskDueDate('');
        setTaskDueTime('23:59');
        setTaskStatus('');
        setShowCreateTaskModal(false);
        fetchTimeline(selectedUser.id);
        fetchActivities(selectedUser.id);
      } else {
        toast.error('Failed to create task');
      }
    } catch (err) {
      console.error('Error adding task:', err);
      toast.error('Failed to create task');
    } finally {
      setAddingTask(false);
    }
  };

  // Edit task - populate form with task data
  const handleEditTask = (task, field = null) => {
    setEditingTask(task);
    setEditTaskField(field);
    setTaskName(task.task_name || '');
    setTaskDueDate(formatDateForInput(task.due_date));
    setTaskDueTime(formatTimeForInput(task.due_date, task.due_time));
    setTaskStatus(task.status || '');
    setShowEditTaskModal(true);
  };

  // Update task using API
  const handleUpdateTask = async () => {
    if (!taskName || !taskName.trim()) {
      toast.error('Please select task type');
      return;
    }

    if (!taskDueDate || !taskDueDate.trim()) {
      toast.error('Please select due date');
      return;
    }

    if (!taskStatus || !taskStatus.trim() || taskStatus === 'Choose a Task status' || taskStatus === 'Choose a Task Stage') {
      toast.error('Please select status');
      return;
    }

    if (!editingTask) {
      toast.error('No task selected for editing');
      return;
    }

    // Check if user can update task on this opportunity
    const currentUserName = getApiUserName(user);
    if (selectedUser) {
      const targetOpp = opportunities.find(o => String(o.id) === String(selectedUser.id)) || selectedUser;
      const oppContactOwner = targetOpp.contactOwner || targetOpp.owner || targetOpp.contact_owner || targetOpp.owner_name || '';
      if (!canModifyLead(currentUserName, oppContactOwner)) {
        toast.error('You can only update tasks on opportunities where you are the contact owner');
        return;
      }
    }

    setAddingTask(true);
    const url = import.meta.env.VITE_LEAD_ACTIVITY_API_URL;

    try {
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: String(editingTask.id),
          activity_type: 'task',
          task_name: taskName,
          due_date: taskDueDate ? formatDateForInput(taskDueDate) : '',
          due_time: taskDueTime ? taskDueTime.slice(0, 5) : '23:59',
          status: taskStatus,
          task_owner: editingTask.task_owner || editingTask.created_by || currentUserName,
          user: currentUserName
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error updating task:', errorText);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success || result.message || result.id) {
        toast.success('Task updated successfully');
        if (selectedUser?.id && taskStatus) {
          updateAccountTaskCache(selectedUser.id, taskStatus, taskName);
          setOpportunities(prev => prev.map(o => o.id === selectedUser.id ? { ...o, taskStatus: taskStatus, taskName: taskName } : o));
          setSelectedUser(prev => prev ? { ...prev, taskStatus: taskStatus, taskName: taskName } : prev);
        }
        setTaskName('');
        setTaskDueDate('');
        setTaskDueTime('23:59');
        setTaskStatus('');
        setShowEditTaskModal(false);
        setEditingTask(null);
        if (selectedUser) {
          fetchTimeline(selectedUser.id);
          fetchActivities(selectedUser.id);
        }
      } else {
        toast.error('Failed to update task');
      }
    } catch (err) {
      console.error('Error updating task:', err);
      toast.error('Failed to update task');
    } finally {
      setAddingTask(false);
    }
  };

  // Delete activity (note or task) using API
  const handleDeleteActivity = async (activityId) => {
    // Check if user can delete activity on this opportunity
    const currentUserName = getApiUserName(user);
    if (selectedUser) {
      const targetOpp = opportunities.find(o => String(o.id) === String(selectedUser.id)) || selectedUser;
      const oppContactOwner = targetOpp.contactOwner || targetOpp.owner || targetOpp.contact_owner || targetOpp.owner_name || '';
      if (!canModifyLead(currentUserName, oppContactOwner)) {
        toast.error('You can only delete activities on opportunities where you are the contact owner');
        return;
      }
    }

    if (!window.confirm('Are you sure you want to delete this activity?')) return;
    try {
      const url = `${import.meta.env.VITE_LEAD_ACTIVITY_API_URL}?id=${activityId}&user=${encodeURIComponent(currentUserName)}`;

      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error deleting activity:', errorText);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success || result.message || result.id) {
        toast.success(result.message || 'Activity deleted successfully');
        if (selectedUser) {
          fetchTimeline(selectedUser.id);
          fetchActivities(selectedUser.id);
        }
      } else {
        toast.error('Failed to delete activity');
      }
    } catch (err) {
      console.error('Error deleting activity:', err);
      toast.error('Failed to delete activity');
    }
  };

  const fetchActivities = async (leadId) => {
    if (!leadId) return;
    try {
      const activityApiUrl = import.meta.env.VITE_LEAD_ACTIVITY_API_URL;
      const currentUserName = getApiUserName(user);
      const url = `${activityApiUrl}?lead_id=${encodeURIComponent(leadId)}&user=${encodeURIComponent(currentUserName)}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        console.error('Error fetching activities:', response.status);
        return;
      }

      const result = await response.json();
      const activityList = Array.isArray(result) ? result : (result.activities || result.data || []);
      setActivities(activityList);

      const latestTask = activityList.find(a => (a.activity_type === 'task' || a.task_name) && a.status);
      if (latestTask) {
        updateAccountTaskCache(leadId, latestTask.status, latestTask.task_name);
      }
    } catch (err) {
      console.error('Error fetching activities:', err);
    }
  };



  // â”€â”€ Editing helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const startEditing = (fieldName, currentValue) => {
    setEditingField(fieldName);
    setEditValue(currentValue || '');
  };

  const saveEdit = (overrideVal) => {
    const valToSave = overrideVal !== undefined ? overrideVal : editValue;
    if (editingField && String(valToSave).trim() !== '') {
      handleFieldUpdate(selectedUser.id, editingField, String(valToSave).trim());
      setEditingField(null);
      setEditValue('');
    }
  };

  const cancelEdit = () => {
    setEditingField(null);
    setEditValue('');
  };

  // â”€â”€ Drag and drop handler for Kanban board (Pragmatic DnD) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleKanbanDealMove = async ({
    dealId,
    sourceColumnId,
    destinationColumnId,
    sourceIndex,
    destinationIndex,
  }) => {
    if (
      sourceColumnId === destinationColumnId &&
      sourceIndex === destinationIndex
    ) {
      return;
    }

    const columnToStageMap = {
      opportunity: 'Opportunity',
      proposal: 'Proposal',
      negotiation: 'Negotiation',
      'closed-won': 'Closed Won',
      'closed-lost': 'Closed Lost',
      invoiced: 'Invoiced',
      paid: 'Paid',
    };

    const newStage = columnToStageMap[destinationColumnId];
    const oldStage = columnToStageMap[sourceColumnId];

    if (!newStage) {
      toast.error('Invalid destination column');
      return;
    }

    // Prevent moving to Paid if payment date is already captured and deal is pending approval
    if (newStage === 'Paid') {
      // Find the deal in the current column
      const sourceDeals = kanbanDeals[oldStage] || [];
      const deal = sourceDeals.find(d => (d.deal_id || d.id).toString() === dealId.toString());

      if (deal && deal.payment_received_time && deal.payment_received_time !== '') {
        toast.error('Payment has already been recorded and is pending approval. Cannot move to Paid again.');
        fetchAllKanbanDeals();
        return;
      }
    }

    // When moving to Invoiced stage, show invoice details dialog
    if (newStage === 'Invoiced') {
      // Find the deal to get current amount and tax amount
      const sourceDeals = kanbanDeals[oldStage] || [];
      const deal = sourceDeals.find(d => (d.deal_id || d.id).toString() === dealId.toString());
      const currentAmount = deal?.deal_amount || '';
      const currentTax = deal?.tax_amount || '';

      // Prevent moving to Invoiced if invoice date is already captured and deal is pending approval
      if (deal && deal.invoice_received_time && deal.invoice_received_time !== '') {
        toast.error('Invoice has already been recorded and is pending approval. Cannot move to Invoiced again.');
        fetchAllKanbanDeals();
        return;
      }

      // Revert the visual change and show dialog
      fetchAllKanbanDeals();
      openInvoiceDialog(dealId, oldStage, currentAmount, currentTax);
      return;
    }

    // When moving to Paid stage, show payment details dialog
    if (newStage === 'Paid') {
      // Find the deal to check for invoice date and current stage
      const sourceDeals = kanbanDeals[oldStage] || [];
      const deal = sourceDeals.find(d => (d.deal_id || d.id).toString() === dealId.toString());

      // Check if deal is in Invoiced stage and has invoice date before allowing move to Paid
      if (!deal || oldStage !== 'Invoiced') {
        toast.error('Cannot move to Paid stage: Deal must be in Invoiced stage first.');
        fetchAllKanbanDeals();
        return;
      }

      if (!deal.invoice_received_time || deal.invoice_received_time === '') {
        toast.error('Cannot move to Paid stage: Invoice date is required. Please provide the invoice date while in Invoiced stage.');
        fetchAllKanbanDeals();
        return;
      }

      // Revert the visual change and show dialog
      fetchAllKanbanDeals();
      openPaymentDialog(dealId, oldStage);
      return;
    }

    const updatedKanbanDeals = { ...kanbanDeals };
    const sourceDeals = [...updatedKanbanDeals[oldStage]];
    const [movedDeal] = sourceDeals.splice(sourceIndex, 1);

    if (movedDeal) {
      movedDeal.deal_stage = newStage;
      const destDeals = [...updatedKanbanDeals[newStage]];
      destDeals.splice(destinationIndex, 0, movedDeal);
      updatedKanbanDeals[oldStage] = sourceDeals;
      updatedKanbanDeals[newStage] = destDeals;
      setKanbanDeals(updatedKanbanDeals);
      setKanbanUpdateTimestamp(Date.now());
    }

    if (sourceColumnId === destinationColumnId) {
      return;
    }

    toast.loading('Updating deal stage...');

    try {
      const currentUserName = getApiUserName(user);
      const apiUrl = import.meta.env.VITE_UPDATE_DEAL_API_URL;
      if (!apiUrl) {

        toast.dismiss();
        toast.error('Update Deal API URL not configured');
        fetchAllKanbanDeals();
        return;
      }

      console.log('Updating deal stage:', {
        deal_id: dealId,
        deal_stage: newStage,
        user: currentUserName
      });

      const stageUrl = `${apiUrl}?deal_id=${encodeURIComponent(dealId)}&deal_stage=${encodeURIComponent(newStage)}&user=${encodeURIComponent(currentUserName)}`;

      const requestBody = {
        deal_id: dealId,
        id: dealId,
        deal_stage: newStage,
        user: currentUserName,
      };

      const response = await fetch(stageUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      console.log('Stage update API response status:', response.status);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('Stage update API response data:', result);

      toast.dismiss();
      if (result.success || result.message) {
        toast.success('Deal stage updated successfully');
        fetchAllKanbanDeals();
      } else {
        toast.error('Failed to update deal stage');
        fetchAllKanbanDeals();
      }
    } catch (err) {
      console.error('Error updating deal stage:', err);
      toast.dismiss();
      toast.error('Failed to update deal stage');
      fetchAllKanbanDeals();
    }
  };

  const handleKanbanDealClick = (deal) => {
    setSelectedDeal({
      deal_id: deal.deal_id,
      deal_name: deal.deal_name,
      contact_name: deal.full_name || deal.account_name || deal.contact_name || '',
      amount: `₹${deal.deal_amount}`,
      closing_date: deal.deal_close_date
        ? new Date(deal.deal_close_date).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
        : '-',
      description: deal.description || '',
      deal_type: deal.deal_type || '',
      deal_stage: deal.deal_stage || '',
      contact_owner: deal.deal_owner || '',
      probability: deal.deal_probability !== undefined && deal.deal_probability !== null && deal.deal_probability !== '' ? `${deal.deal_probability}%` : '-',
      expected_revenue: deal.expected_revenue !== undefined && deal.expected_revenue !== null && deal.expected_revenue !== '' 
        ? `₹${parseFloat(deal.expected_revenue).toLocaleString()}` 
        : ((deal.deal_amount && deal.deal_probability !== undefined && deal.deal_probability !== null)
            ? `₹${Math.round(parseFloat(deal.deal_amount) * (parseFloat(deal.deal_probability) / 100)).toLocaleString()}`
            : '₹0'),
      account_name: deal.account_name || '',
      account_number: deal.account_number || '',
      created_time: deal.created_time || '',
      created_by: deal.created_by || '',
      payment_received_time: deal.payment_received_time || '',
      invoice_received_time: deal.invoice_received_time || '',
      tax_amount: deal.tax_amount || ''
    });
    setShowDealInfoModal(true);
  };

  // Invoice Dialog Handlers
  const openInvoiceDialog = (dealId, oldStage, currentAmount = '', currentTax = '') => {
    setInvoiceDialogDealId(dealId);
    setInvoiceDialogOldStage(oldStage);
    setCurrentInvoiceAmount(currentAmount);
    // Leave invoice received date empty for user to manually enter
    setInvoiceReceivedTime('');
    setInvoiceTaxAmount(currentTax && parseFloat(currentTax) > 0 ? String(parseFloat(currentTax)) : '');
    setCurrentTaxAmount(currentTax || '');
    setEditInvoiceAmount(false);
    setInvoiceAmount(currentAmount);
    setShowInvoiceDialog(true);
  };

  const closeInvoiceDialog = () => {
    setShowInvoiceDialog(false);
    setInvoiceDialogDealId(null);
    setInvoiceDialogOldStage(null);
    setInvoiceReceivedTime('');
    setInvoiceTaxAmount('');
    setCurrentTaxAmount('');
    setEditInvoiceAmount(false);
    setInvoiceAmount('');
    setCurrentInvoiceAmount('');
  };

  const handleInvoiceDialogSubmit = async () => {
    if (!invoiceReceivedTime) {
      toast.error('Please enter invoice received date');
      return;
    }

    if (invoiceTaxAmount === '' || invoiceTaxAmount === null || invoiceTaxAmount === undefined || String(invoiceTaxAmount).trim() === '') {
      toast.error('Please enter tax amount');
      return;
    }

    if (isNaN(Number(invoiceTaxAmount)) || Number(invoiceTaxAmount) < 0) {
      toast.error('Please enter a valid tax amount');
      return;
    }

    if (editInvoiceAmount && !invoiceAmount) {
      toast.error('Please enter invoice amount');
      return;
    }

    setIsSubmittingInvoice(true);

    try {
      const currentUserName = getApiUserName(user);
      const apiUrl = import.meta.env.VITE_UPDATE_DEAL_API_URL;

      if (!apiUrl) {
        toast.error('Update Deal API URL not configured');
        setIsSubmittingInvoice(false);
        return;
      }

      // Convert datetime-local to IST format (YYYY-MM-DD HH:mm:ss)
      const formatDateTime = (dateTimeStr) => {
        if (!dateTimeStr) return '';
        const date = new Date(dateTimeStr);
        const istOffset = 5.5 * 60 * 60 * 1000;
        const istDate = new Date(date.getTime() + istOffset + (date.getTimezoneOffset() * 60 * 1000));
        const year = istDate.getFullYear();
        const month = String(istDate.getMonth() + 1).padStart(2, '0');
        const day = String(istDate.getDate()).padStart(2, '0');
        const hours = String(istDate.getHours()).padStart(2, '0');
        const minutes = String(istDate.getMinutes()).padStart(2, '0');
        const seconds = String(istDate.getSeconds()).padStart(2, '0');
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
      };

      const formattedInvoiceReceivedTime = formatDateTime(invoiceReceivedTime);

      // Update previous_stage to track where the deal came from before approval (only if not null)
      if (invoiceDialogOldStage) {
        const previousStageUpdateUrl = `${apiUrl}?deal_id=${encodeURIComponent(invoiceDialogDealId)}&previous_stage=${encodeURIComponent(invoiceDialogOldStage)}&user=${encodeURIComponent(currentUserName)}`;
        const previousStageResponse = await fetch(previousStageUpdateUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            deal_id: invoiceDialogDealId,
            id: invoiceDialogDealId,
            previous_stage: invoiceDialogOldStage,
            user: currentUserName,
          }),
        });

        if (!previousStageResponse.ok) {
          console.warn('Failed to update previous_stage:', previousStageResponse.status);
        } else {
          const previousStageResult = await previousStageResponse.json();
          console.log('Previous stage update API response data:', previousStageResult);
        }
      }

      // Update invoice received date (deal stays in current stage until approved)
      const invoiceTimeUrl = import.meta.env.VITE_INVOICE_RECEIVED_TIME_API_URL;
      const invoiceRequestBody = {
        deal_id: invoiceDialogDealId,
        invoice_received_time: formattedInvoiceReceivedTime,
        previous_stage: invoiceDialogOldStage || null,
        changed_by: currentUserName
      };

      console.log('Calling invoice-date API:', invoiceRequestBody);

      if (invoiceTimeUrl) {
        const invoiceResponse = await fetch(`${invoiceTimeUrl}?deal_id=${encodeURIComponent(invoiceDialogDealId)}&changed_by=${encodeURIComponent(currentUserName)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(invoiceRequestBody),
        });

        if (invoiceResponse.ok) {
          const invoiceResult = await invoiceResponse.json();
          console.log('Invoice date API response:', invoiceResult);
        } else {
          console.error('Failed to update invoice date:', invoiceResponse.status);
        }
      }

      // Update tax amount (mandatory)
      // 1. Save tax_amount directly to the deal record
      const taxDealUpdateUrl = `${apiUrl}?deal_id=${encodeURIComponent(invoiceDialogDealId)}&tax_amount=${encodeURIComponent(invoiceTaxAmount)}&user=${encodeURIComponent(currentUserName)}`;
      try {
        const taxDealResponse = await fetch(taxDealUpdateUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            deal_id: invoiceDialogDealId,
            id: invoiceDialogDealId,
            tax_amount: invoiceTaxAmount,
            user: currentUserName,
          }),
        });
        if (taxDealResponse.ok) {
          console.log('Tax amount saved to deal successfully');
        } else {
          console.warn('Failed to save tax amount via update-deal:', taxDealResponse.status);
        }
      } catch (dealErr) {
        console.warn('Error saving tax amount to deal:', dealErr);
      }

      // 2. Also invoke the dedicated tax_amount endpoint
      const taxAmountApiUrl = import.meta.env.VITE_TAX_AMOUNT_API_URL;
      if (taxAmountApiUrl) {
        const taxUpdateUrl = `${taxAmountApiUrl}?deal_id=${encodeURIComponent(invoiceDialogDealId)}&tax_amount=${encodeURIComponent(invoiceTaxAmount)}&user=${encodeURIComponent(currentUserName)}`;
        const taxRequestBody = {
          deal_id: invoiceDialogDealId,
          tax_amount: Number(invoiceTaxAmount),
          user: currentUserName,
        };

        console.log('Calling tax_amount API:', taxUpdateUrl, taxRequestBody);

        try {
          const taxResponse = await fetch(taxUpdateUrl, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(taxRequestBody),
          });

          if (taxResponse.ok) {
            const taxResult = await taxResponse.json();
            console.log('Tax amount update response:', taxResult);
          } else {
            const errData = await taxResponse.json().catch(() => ({}));
            console.warn('Tax amount API notice:', taxResponse.status, errData);
          }
        } catch (taxErr) {
          console.warn('Tax amount API call notice:', taxErr);
        }
      }

      // If user wants to edit invoice amount, update it
      if (editInvoiceAmount && invoiceAmount) {
        const amountUpdateUrl = apiUrl;
        const amountRequestBody = {
          deal_id: invoiceDialogDealId,
          id: invoiceDialogDealId,
          deal_amount: invoiceAmount,
          user: currentUserName,
        };

        const amountResponse = await fetch(amountUpdateUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(amountRequestBody),
        });

        if (amountResponse.ok) {
          const amountResult = await amountResponse.json();
          console.log('Invoice amount update response:', amountResult);
        } else {
          console.error('Failed to update invoice amount:', amountResponse.status);
        }
      }

      toast.success('Invoice details submitted for approval');
      closeInvoiceDialog();
      fetchAllKanbanDeals();
    } catch (err) {
      console.error('Error submitting invoice details:', err);
      toast.error(err.message || 'Failed to submit invoice details');
    } finally {
      setIsSubmittingInvoice(false);
    }
  };

  // Payment Dialog Handlers
  const openPaymentDialog = (dealId, oldStage) => {
    setPaymentDialogDealId(dealId);
    setPaymentDialogOldStage(oldStage);
    // Leave payment received date empty for user to manually enter
    setPaymentReceivedTime('');
    setShowPaymentDialog(true);
  };

  const closePaymentDialog = () => {
    setShowPaymentDialog(false);
    setPaymentDialogDealId(null);
    setPaymentDialogOldStage(null);
    setPaymentReceivedTime('');
  };

  const handlePaymentDialogSubmit = async () => {
    if (!paymentReceivedTime) {
      toast.error('Please enter payment received date');
      return;
    }

    setIsSubmittingPayment(true);

    try {
      const currentUserName = getApiUserName(user);
      const apiUrl = import.meta.env.VITE_UPDATE_DEAL_API_URL;

      // Update previous_stage to track where the deal came from before approval (only if not null)
      if (paymentDialogOldStage) {
        const previousStageUpdateUrl = `${apiUrl}?deal_id=${encodeURIComponent(paymentDialogDealId)}&previous_stage=${encodeURIComponent(paymentDialogOldStage)}&user=${encodeURIComponent(currentUserName)}`;
        const previousStageResponse = await fetch(previousStageUpdateUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            deal_id: paymentDialogDealId,
            id: paymentDialogDealId,
            previous_stage: paymentDialogOldStage,
            user: currentUserName,
          }),
        });

        if (!previousStageResponse.ok) {
          console.warn('Failed to update previous_stage:', previousStageResponse.status);
        } else {
          const previousStageResult = await previousStageResponse.json();
          console.log('Previous stage update API response data:', previousStageResult);
        }
      }

      const paymentTimeUrl = import.meta.env.VITE_PAYMENT_RECEIVED_TIME_API_URL;

      if (!paymentTimeUrl) {
        toast.error('Payment Date API URL not configured');
        setIsSubmittingPayment(false);
        return;
      }

      // Convert datetime-local to IST format (YYYY-MM-DD HH:mm:ss)
      const formatDateTime = (dateTimeStr) => {
        if (!dateTimeStr) return '';
        const date = new Date(dateTimeStr);
        const istOffset = 5.5 * 60 * 60 * 1000;
        const istDate = new Date(date.getTime() + istOffset + (date.getTimezoneOffset() * 60 * 1000));
        const year = istDate.getFullYear();
        const month = String(istDate.getMonth() + 1).padStart(2, '0');
        const day = String(istDate.getDate()).padStart(2, '0');
        const hours = String(istDate.getHours()).padStart(2, '0');
        const minutes = String(istDate.getMinutes()).padStart(2, '0');
        const seconds = String(istDate.getSeconds()).padStart(2, '0');
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
      };

      const formattedPaymentTime = formatDateTime(paymentReceivedTime);

      const paymentRequestBody = {
        deal_id: paymentDialogDealId,
        payment_received_time: formattedPaymentTime,
        previous_stage: paymentDialogOldStage || null,
        changed_by: currentUserName
      };

      console.log('Calling payment-date API:', paymentRequestBody);

      const paymentResponse = await fetch(`${paymentTimeUrl}?deal_id=${encodeURIComponent(paymentDialogDealId)}&changed_by=${encodeURIComponent(currentUserName)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentRequestBody),
      });

      if (paymentResponse.ok) {
        const paymentResult = await paymentResponse.json();
        console.log('Payment date API response:', paymentResult);
        toast.success('Payment received date captured. Deal now pending approval.');
        closePaymentDialog();
        fetchPendingPaymentApprovals();
        fetchAllKanbanDeals();
      } else {
        console.error('Failed to update payment date:', paymentResponse.status);
        toast.error('Failed to capture payment received date');
      }
    } catch (err) {
      console.error('Error submitting payment details:', err);
      toast.error('Failed to submit payment details');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const handlePaidDealFormSubmit = async () => {
    // Validate required fields based on type
    if (paidDealFormData.type === 'Other Project') {
      if (!paidDealFormData.type || !paidDealFormData.totalAcres) {
        toast.error('Please fill in all required fields');
        return;
      }
    } else if (paidDealFormData.type === 'Partner') {
      if (!paidDealFormData.type || !paidDealFormData.partnerName || !paidDealFormData.partnerNumber) {
        toast.error('Please fill in all required fields');
        return;
      }
      // Validate that at least one plan field is filled
      if (!paidDealFormData.plan1MonthAcres && !paidDealFormData.plan6MonthsAcres && !paidDealFormData.plan12MonthsAcres) {
        toast.error('Please fill in at least one plan field (1 month, 6 months, or 12 months)');
        return;
      }
    } else if (paidDealFormData.type === 'Whilelable') {
      if (!paidDealFormData.type || !paidDealFormData.registerNumber || !paidDealFormData.mailId ||
        !paidDealFormData.applicationName) {
        toast.error('Please fill in all required fields');
        return;
      }
      // Validate that at least one plan field is filled
      if (!paidDealFormData.plan1MonthAcres && !paidDealFormData.plan6MonthsAcres && !paidDealFormData.plan12MonthsAcres) {
        toast.error('Please fill in at least one plan field (1 month, 6 months, or 12 months)');
        return;
      }
    } else if (paidDealFormData.type === 'Admin') {
      if (!paidDealFormData.type || !paidDealFormData.adminNumber || !paidDealFormData.farmerNumber) {
        toast.error('Please fill in all required fields');
        return;
      }
      // Validate that at least one plan field is filled
      if (!paidDealFormData.plan1MonthAcres && !paidDealFormData.plan6MonthsAcres && !paidDealFormData.plan12MonthsAcres) {
        toast.error('Please fill in at least one plan field (1 month, 6 months, or 12 months)');
        return;
      }
    } else if (paidDealFormData.type === 'Api') {
      if (!paidDealFormData.type || !paidDealFormData.adminName || !paidDealFormData.adminNumber || !paidDealFormData.farmerNumber) {
        toast.error('Please fill in all required fields');
        return;
      }
      // Validate that at least one plan field is filled
      if (!paidDealFormData.plan1MonthAcres && !paidDealFormData.plan6MonthsAcres && !paidDealFormData.plan12MonthsAcres) {
        toast.error('Please fill in at least one plan field (1 month, 6 months, or 12 months)');
        return;
      }
    } else {
      if (!paidDealFormData.type) {
        toast.error('Please select a type');
        return;
      }
    }

    try {
      toast.loading('Submitting to Green Team...');

      // Use API's created_at format for consistency with backend
      const currentAPITime = new Date().toISOString().replace('T', ' ').substring(0, 19);
      console.log('Current API time:', currentAPITime);

      // Clean amount - remove ₹ symbol and formatting
      const cleanAmount = selectedDeal.amount ? selectedDeal.amount.replace(/₹|,/g, '').trim() : '';

      // Clean closing date - if it's formatted, convert to standard format
      const cleanClosingDate = selectedDeal.closing_date && selectedDeal.closing_date !== '-'
        ? new Date(selectedDeal.closing_date).toISOString().split('T')[0]
        : '';

      // Prepare the submission data based on type
      let submissionData;

      if (paidDealFormData.type === 'Admin') {
        // For Create Admin Account, only send specific fields as per requirement
        submissionData = {
          deal_id: selectedDeal.deal_id,
          deal_name: selectedDeal.deal_name || null,
          contact_name: selectedDeal.contact_name || null,
          amount: cleanAmount || null,
          closing_date: cleanClosingDate || null,
          type: paidDealFormData.type || null,
          admin_name: paidDealFormData.adminName || null,
          admin_number: paidDealFormData.adminNumber || null,
          farmer_name: paidDealFormData.farmerName || null,
          farmer_number: paidDealFormData.farmerNumber || null,
          total_acres: paidDealFormData.totalAcres || null,
          plan: paidDealFormData.plan || null,
          description: paidDealFormData.description || null,
          submitted_by: getApiUserName(user),
          created_at: currentAPITime,
          current_stage: 'New Assignment',
          partner_name: '',
          partner_number: '',
          register_number: null,
          mail_id: null,
          application_name: null,
          website: null,
          plan_1_month_acres: paidDealFormData.plan1MonthAcres ? parseFloat(paidDealFormData.plan1MonthAcres) : null,
          plan_6_months_acres: paidDealFormData.plan6MonthsAcres ? parseFloat(paidDealFormData.plan6MonthsAcres) : null,
          plan_12_months_acres: paidDealFormData.plan12MonthsAcres ? parseFloat(paidDealFormData.plan12MonthsAcres) : null
        };
      } else if (paidDealFormData.type === 'Partner') {
        // For Create Partner Account, send partner-specific fields with deal information
        submissionData = {
          deal_id: selectedDeal.deal_id,
          deal_name: selectedDeal.deal_name || null,
          contact_name: selectedDeal.contact_name || null,
          amount: cleanAmount || null,
          closing_date: cleanClosingDate || null,
          type: paidDealFormData.type || 'Partner',
          admin_name: null,
          admin_number: null,
          farmer_name: null,
          farmer_number: null,
          total_acres: paidDealFormData.totalAcres || null,
          plan: paidDealFormData.plan || null,
          description: paidDealFormData.description || null,
          submitted_by: getApiUserName(user),
          created_at: currentAPITime,
          current_stage: 'New Assignment',
          partner_name: paidDealFormData.partnerName || null,
          partner_number: paidDealFormData.partnerNumber || null,
          register_number: null,
          mail_id: null,
          application_name: null,
          website: null,
          plan_1_month_acres: paidDealFormData.plan1MonthAcres ? parseFloat(paidDealFormData.plan1MonthAcres) : null,
          plan_6_months_acres: paidDealFormData.plan6MonthsAcres ? parseFloat(paidDealFormData.plan6MonthsAcres) : null,
          plan_12_months_acres: paidDealFormData.plan12MonthsAcres ? parseFloat(paidDealFormData.plan12MonthsAcres) : null
        };
      } else if (paidDealFormData.type === 'Whilelable') {
        // For Whilelable Client, send whilelable-specific fields with deal information
        submissionData = {
          deal_id: selectedDeal.deal_id,
          deal_name: selectedDeal.deal_name || null,
          contact_name: selectedDeal.contact_name || null,
          amount: cleanAmount || null,
          closing_date: cleanClosingDate || null,
          type: paidDealFormData.type || 'Whilelable',
          admin_name: null,
          admin_number: null,
          farmer_name: null,
          farmer_number: null,
          total_acres: paidDealFormData.totalAcres || null,
          plan: paidDealFormData.plan || null,
          description: paidDealFormData.description || null,
          submitted_by: getApiUserName(user),
          created_at: currentAPITime,
          current_stage: 'New Assignment',
          partner_name: null,
          partner_number: null,
          register_number: paidDealFormData.registerNumber || null,
          mail_id: paidDealFormData.mailId || null,
          application_name: paidDealFormData.applicationName || null,
          website: paidDealFormData.website || null,
          plan_1_month_acres: paidDealFormData.plan1MonthAcres ? parseFloat(paidDealFormData.plan1MonthAcres) : null,
          plan_6_months_acres: paidDealFormData.plan6MonthsAcres ? parseFloat(paidDealFormData.plan6MonthsAcres) : null,
          plan_12_months_acres: paidDealFormData.plan12MonthsAcres ? parseFloat(paidDealFormData.plan12MonthsAcres) : null
        };
      } else if (paidDealFormData.type === 'Api') {
        // For API Creation, send API-specific fields like Admin
        submissionData = {
          deal_id: selectedDeal.deal_id,
          deal_name: selectedDeal.deal_name || null,
          contact_name: selectedDeal.contact_name || null,
          amount: cleanAmount || null,
          closing_date: cleanClosingDate || null,
          type: paidDealFormData.type || null,
          admin_name: paidDealFormData.adminName || null,
          admin_number: paidDealFormData.adminNumber || null,
          farmer_name: paidDealFormData.farmerName || null,
          farmer_number: paidDealFormData.farmerNumber || null,
          total_acres: paidDealFormData.totalAcres || null,
          plan: paidDealFormData.plan || null,
          description: paidDealFormData.description || null,
          submitted_by: getApiUserName(user),
          created_at: currentAPITime,
          current_stage: 'New Assignment',
          partner_name: null,
          partner_number: null,
          register_number: null,
          mail_id: null,
          application_name: null,
          website: null,
          plan_1_month_acres: paidDealFormData.plan1MonthAcres ? parseFloat(paidDealFormData.plan1MonthAcres) : null,
          plan_6_months_acres: paidDealFormData.plan6MonthsAcres ? parseFloat(paidDealFormData.plan6MonthsAcres) : null,
          plan_12_months_acres: paidDealFormData.plan12MonthsAcres ? parseFloat(paidDealFormData.plan12MonthsAcres) : null
        };
      } else {
        // For other types, send all fields
        submissionData = {
          deal_id: selectedDeal.deal_id,
          deal_name: selectedDeal.deal_name || null,
          contact_name: selectedDeal.contact_name || null,
          amount: cleanAmount || null,
          closing_date: cleanClosingDate || null,
          type: paidDealFormData.type || 'Other Project',
          admin_name: paidDealFormData.adminName || null,
          admin_number: paidDealFormData.adminNumber || null,
          farmer_name: paidDealFormData.farmerName || null,
          farmer_number: paidDealFormData.farmerNumber || null,
          total_acres: paidDealFormData.totalAcres || null,
          plan: paidDealFormData.plan || null,
          description: paidDealFormData.description || null,
          submitted_by: getApiUserName(user),
          created_at: currentAPITime,
          current_stage: 'New Assignment',
          partner_name: null,
          partner_number: null,
          register_number: null,
          mail_id: null,
          application_name: null,
          website: null,
          plan_1_month_acres: paidDealFormData.plan1MonthAcres ? parseFloat(paidDealFormData.plan1MonthAcres) : null,
          plan_6_months_acres: paidDealFormData.plan6MonthsAcres ? parseFloat(paidDealFormData.plan6MonthsAcres) : null,
          plan_12_months_acres: paidDealFormData.plan12MonthsAcres ? parseFloat(paidDealFormData.plan12MonthsAcres) : null
        };
      }

      // Console logging for deal information and form details
      console.log('=== GREEN TEAM ASSIGNMENT SUBMISSION ===');
      console.log('Deal Information:', {
        deal_id: selectedDeal.deal_id,
        deal_name: selectedDeal.deal_name,
        contact_name: selectedDeal.contact_name,
        amount: selectedDeal.amount,
        cleanAmount: cleanAmount,
        closing_date: selectedDeal.closing_date,
        cleanClosingDate: cleanClosingDate,
        deal_type: selectedDeal.deal_type,
        deal_stage: selectedDeal.deal_stage,
        contact_owner: selectedDeal.contact_owner,
        account_name: selectedDeal.account_name,
        account_number: selectedDeal.account_number,
        created_time: selectedDeal.created_time,
        created_by: selectedDeal.created_by
      });
      console.log('Form Details:', {
        type: paidDealFormData.type,
        admin_number: paidDealFormData.adminNumber,
        farmer_number: paidDealFormData.farmerNumber,
        total_acres: paidDealFormData.totalAcres,
        plan: paidDealFormData.plan,
        admin_name: paidDealFormData.adminName,
        farmer_name: paidDealFormData.farmerName,
        partner_name: paidDealFormData.partnerName,
        partner_number: paidDealFormData.partnerNumber,
        register_number: paidDealFormData.registerNumber,
        mail_id: paidDealFormData.mailId,
        application_name: paidDealFormData.applicationName,
        website: paidDealFormData.website,
        plan_1_month_acres: paidDealFormData.plan1MonthAcres,
        plan_6_months_acres: paidDealFormData.plan6MonthsAcres,
        plan_12_months_acres: paidDealFormData.plan12MonthsAcres
      });
      console.log('Final Submission Data:', submissionData);
      console.log('Submitted by:', getApiUserName(user));
      console.log('=== END GREEN TEAM ASSIGNMENT SUBMISSION ===');

      // Submit to API
      if (!GREEN_TEAM_POST_ASSIGNMENT_URL) {
        toast.dismiss();
        toast.error('API URL not configured');
        return;
      }

      const response = await axios.post(GREEN_TEAM_POST_ASSIGNMENT_URL, submissionData, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user?.jwt || user?.token || ''}`
        }
      }).catch(error => {
        console.error('API Error Details:', error.response?.data);
        console.error('API Error Status:', error.response?.status);
        console.error('API Error Headers:', error.response?.headers);
        throw error;
      });

      if (response.data) {
        toast.dismiss();
        toast.success('Successfully assigned to Green Team');

        // Refresh Green Team assigned deal IDs
        await fetchGreenTeamAssignedDealIds();

        // Reset form and close modal
        setShowPaidDealForm(false);
        setPaidDealFormData({
          type: '',
          adminNumber: '',
          farmerNumber: '',
          totalAcres: '',
          plan: '',
          adminName: '',
          farmerName: '',
          description: '',
          partnerName: '',
          partnerNumber: '',
          registerNumber: '',
          mailId: '',
          applicationName: '',
          website: '',
          plan1MonthAcres: '',
          plan6MonthsAcres: '',
          plan12MonthsAcres: ''
        });
      }

    } catch (error) {
      console.error('Error submitting to Green Team:', error);
      toast.dismiss();
      toast.error('Failed to assign to Green Team');
    }
  };

  // â”€â”€ Fetch timeline data for a lead â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const fetchTimeline = async (leadId) => {
    setTimelineLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_LEAD_TIMELINE_API_URL}?lead_id=${leadId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch timeline');
      }
      const data = await response.json();
      setTimelineData(data);
    } catch (error) {
      console.error('Error fetching timeline:', error);
      toast.error('Failed to fetch timeline');
      setTimelineData([]);
    } finally {
      setTimelineLoading(false);
    }
  };

  // Editable field component (delegates to top-level StandaloneEditableAccountField to prevent cursor jumping)
  const EditableField = ({ label, value, fieldName, type = 'text', required = false }) => (
    <StandaloneEditableAccountField
      key={fieldName}
      label={label}
      value={value}
      fieldName={fieldName}
      type={type}
      required={required}
      isEditing={editingField === fieldName}
      editValue={editValue}
      startEditing={startEditing}
      saveEdit={saveEdit}
      cancelEdit={cancelEdit}
    />
  );

  // â”€â”€ API handlers (same as LeadPipeline) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const fetchDeals = async (accountId) => {
    try {
      setDealsLoading(true);
      const apiUrl = import.meta.env.VITE_DEALS_API_URL;

      if (!apiUrl) {

        setDealsData([]);
        setDealCounts(prev => ({ ...prev, [accountId]: 0 }));
        return;
      }

      const currentUser = getApiUserName(user);
      const response = await fetch(`${apiUrl}?account_id=${accountId}&user=${encodeURIComponent(currentUser)}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();



      const deals = (result.data || []).map(deal => ({
        ...deal,
        account_name: deal.account_name || '',
        account_number: deal.account_number || '',
        created_time: deal.created_time || '',
        created_by: deal.created_by || ''
      }));
      setDealsData(deals);
      setDealCounts(prev => ({ ...prev, [accountId]: deals.length }));
    } catch (err) {
      console.error('Error fetching deals:', err);
      setDealsData([]);
      setDealCounts(prev => ({ ...prev, [accountId]: 0 }));
    } finally {
      setDealsLoading(false);
    }
  };

  const fetchAllDealCounts = async (opportunities) => {
    const apiUrl = import.meta.env.VITE_DEALS_API_URL;
    if (!apiUrl) {

      return;
    }

    const currentUser = getApiUserName(user);
    const counts = {};
    const promises = opportunities.map(async (opp) => {
      try {
        const response = await fetch(`${apiUrl}?account_id=${opp.id}&user=${encodeURIComponent(currentUser)}`);
        if (response.ok) {
          const result = await response.json();
          counts[opp.id] = (result.data || []).length;
        } else {
          counts[opp.id] = 0;
        }
      } catch (err) {
        console.error(`Error fetching deal count for account ${opp.id}:`, err);
        counts[opp.id] = 0;
      }
    });

    await Promise.all(promises);
    setDealCounts(counts);
  };

  const startDealEditing = (fieldName, currentValue) => {
    // Accounts users cannot edit anything
    if (isAccountsUser) {
      toast.error('Accounts users have read-only access');
      return;
    }
    if (user?.role?.toLowerCase().trim() === 'sales' && (fieldName === 'deal_close_date' || fieldName === 'deal_probability')) {
      return;
    }
    if (user?.role?.toLowerCase().trim() === 'sales' && fieldName === 'deal_amount' && (selectedDeal?.invoice_received_time || selectedDeal?.payment_received_time)) {
      return;
    }
    if (fieldName === 'created_time' && !isOperationRole) {
      return;
    }
    if ((fieldName === 'payment_received_time' || fieldName === 'invoice_received_time') && !isOperationRole) {
      return;
    }
    setEditingDealField(fieldName);
    setEditDealValue(currentValue || '');
  };

  const saveDealEdit = async (overrideVal) => {
    if (isUpdatingDeal) return;
    if (selectedDeal && editingDealField) {
      setIsUpdatingDeal(true);
      try {
        toast.loading('Updating deal...', { id: 'deal-update-toast' });

        const currentUserName = getApiUserName(user);
        const apiUrl = import.meta.env.VITE_UPDATE_DEAL_API_URL;
        const dealId = selectedDeal.deal_id || selectedDeal.id;

        if (!apiUrl) {
          toast.dismiss('deal-update-toast');
          toast.error('Update Deal API URL not configured');
          setIsUpdatingDeal(false);
          return;
        }

        let valueToSave = overrideVal !== undefined ? overrideVal : editDealValue;
        if (typeof valueToSave === 'string' && valueToSave.includes('T')) {
          valueToSave = valueToSave.replace('T', ' ') + (valueToSave.split(':').length === 2 ? ':00' : '');
        }

        if (editingDealField === 'created_time' && !isOperationRole) {
          toast.dismiss('deal-update-toast');
          toast.error('Only operations role has permission to edit created time');
          setIsUpdatingDeal(false);
          return;
        }

        if ((editingDealField === 'payment_received_time' || editingDealField === 'invoice_received_time') && !isOperationRole) {
          toast.dismiss('deal-update-toast');
          toast.error('Only operations role has permission to edit payment/invoice received date');
          setIsUpdatingDeal(false);
          return;
        }

        if (editingDealField === 'deal_amount' && user?.role?.toLowerCase().trim() === 'sales' && (selectedDeal?.invoice_received_time || selectedDeal?.payment_received_time)) {
          toast.dismiss('deal-update-toast');
          toast.error('Sales role cannot edit amount once invoice or payment received time is captured');
          setIsUpdatingDeal(false);
          return;
        }

        if (['deal_name', 'deal_close_date', 'deal_type', 'deal_stage', 'deal_probability', 'created_time'].includes(editingDealField) && (valueToSave === '' || valueToSave === null || valueToSave === undefined)) {
          toast.dismiss('deal-update-toast');
          toast.error('This field is mandatory');
          setIsUpdatingDeal(false);
          return;
        }

        const requestBody = {
          deal_id: dealId,
          id: dealId,
          user: currentUserName
        };

        const fieldMapping = {
          'deal_name': 'deal_name',
          'deal_amount': 'deal_amount',
          'deal_close_date': 'deal_close_date',
          'deal_type': 'deal_type',
          'deal_stage': 'deal_stage',
          'deal_owner': 'deal_owner',
          'contact_owner': 'deal_owner',
          'deal_probability': 'deal_probability',
          'description': 'description',
          'created_time': 'created_time',
          'payment_received_time': 'payment_received_time',
          'invoice_received_time': 'invoice_received_time'
        };

        const apiFieldName = fieldMapping[editingDealField] || editingDealField;

        // Special handling for payment_received_time and invoice_received_time
        if (editingDealField === 'payment_received_time') {
          const paymentTimeUrl = import.meta.env.VITE_PAYMENT_RECEIVED_TIME_API_URL;
          if (!paymentTimeUrl) {
            toast.dismiss('deal-update-toast');
            toast.error('Payment Date API URL not configured');
            setIsUpdatingDeal(false);
            return;
          }
          const paymentRequestBody = {
            deal_id: dealId,
            id: dealId,
            payment_received_time: valueToSave,
            user: currentUserName,
            changed_by: currentUserName
          };
          const paymentUrl = `${paymentTimeUrl}?deal_id=${encodeURIComponent(dealId)}&user=${encodeURIComponent(currentUserName)}&payment_received_time=${encodeURIComponent(valueToSave)}&changed_by=${encodeURIComponent(currentUserName)}`;
          const response = await fetch(paymentUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(paymentRequestBody)
          });
          if (!response.ok) {
            const errorText = await response.text();
            console.error('HTTP Error:', errorText);
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          toast.dismiss('deal-update-toast');
          toast.success('Payment received date updated successfully');
          setSelectedDeal(prev => prev ? { ...prev, payment_received_time: valueToSave } : null);
          setEditingDealField(null);
          setEditDealValue('');
          setIsUpdatingDeal(false);
          return;
        }

        if (editingDealField === 'invoice_received_time') {
          const invoiceTimeUrl = import.meta.env.VITE_INVOICE_RECEIVED_TIME_API_URL;
          if (!invoiceTimeUrl) {
            toast.dismiss('deal-update-toast');
            toast.error('Invoice Date API URL not configured');
            setIsUpdatingDeal(false);
            return;
          }
          const invoiceRequestBody = {
            deal_id: dealId,
            id: dealId,
            invoice_received_time: valueToSave,
            user: currentUserName,
            changed_by: currentUserName
          };
          const invoiceUrl = `${invoiceTimeUrl}?deal_id=${encodeURIComponent(dealId)}&user=${encodeURIComponent(currentUserName)}&invoice_received_time=${encodeURIComponent(valueToSave)}&changed_by=${encodeURIComponent(currentUserName)}`;
          const response = await fetch(invoiceUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(invoiceRequestBody)
          });
          if (!response.ok) {
            const errorText = await response.text();
            console.error('HTTP Error:', errorText);
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          toast.dismiss('deal-update-toast');
          toast.success('Invoice received date updated successfully');
          setSelectedDeal(prev => prev ? { ...prev, invoice_received_time: valueToSave } : null);
          setEditingDealField(null);
          setEditDealValue('');
          setIsUpdatingDeal(false);
          return;
        }

        // When changing stage to Paid in modal, show payment details dialog
        if (apiFieldName === 'deal_stage' && valueToSave === 'Paid') {
          // Prevent changing to Paid if payment time is already captured and pending approval
          if (selectedDeal?.payment_received_time && selectedDeal.payment_received_time !== '') {
            toast.dismiss('deal-update-toast');
            toast.error('Payment has already been recorded and is pending approval. Cannot change to Paid stage again.');
            setIsUpdatingDeal(false);
            return;
          }
          // Prevent changing to Paid if deal is not in Invoiced stage
          if (selectedDeal?.deal_stage !== 'Invoiced') {
            toast.dismiss('deal-update-toast');
            toast.error('Cannot change to Paid stage: Deal must be in Invoiced stage first.');
            setIsUpdatingDeal(false);
            return;
          }
          // Prevent changing to Paid if invoice date is not present
          if (!selectedDeal?.invoice_received_time || selectedDeal.invoice_received_time === '') {
            toast.dismiss('deal-update-toast');
            toast.error('Cannot change to Paid stage: Invoice date is required. Please provide the invoice date while in Invoiced stage.');
            setIsUpdatingDeal(false);
            return;
          }
          setIsUpdatingDeal(false);
          setShowDealInfoModal(false);
          openPaymentDialog(dealId, selectedDeal?.deal_stage || '');
          return;
        }

        // When changing stage to Invoiced in modal, show invoice details dialog
        if (apiFieldName === 'deal_stage' && valueToSave === 'Invoiced') {
          // Prevent changing to Invoiced if invoice time is already captured and pending approval
          if (selectedDeal?.invoice_received_time && selectedDeal.invoice_received_time !== '') {
            toast.dismiss('deal-update-toast');
            toast.error('Invoice has already been recorded and is pending approval. Cannot change to Invoiced stage again.');
            setIsUpdatingDeal(false);
            return;
          }
          const currentAmount = selectedDeal?.amount?.replace(/₹|,/g, '') || selectedDeal?.deal_amount || '';
          const currentTax = selectedDeal?.tax_amount || '';
          const oldStage = selectedDeal?.deal_stage || '';
          // Update previous_stage before showing invoice dialog
          const updatePreviousStageUrl = `${apiUrl}?deal_id=${encodeURIComponent(dealId)}&previous_stage=${encodeURIComponent(oldStage)}&user=${encodeURIComponent(currentUserName)}`;
          fetch(updatePreviousStageUrl, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              deal_id: dealId,
              id: dealId,
              previous_stage: oldStage,
              user: currentUserName,
            }),
          }).catch(err => console.warn('Failed to update previous_stage:', err));
          setIsUpdatingDeal(false);
          setShowDealInfoModal(false);
          openInvoiceDialog(dealId, oldStage, currentAmount, currentTax);
          return;
        }

        if (apiFieldName) {
          requestBody[apiFieldName] = valueToSave;
        }

        const dealUrl = `${apiUrl}?deal_id=${encodeURIComponent(dealId)}&user=${encodeURIComponent(currentUserName)}&${encodeURIComponent(apiFieldName)}=${encodeURIComponent(valueToSave)}`;

        const response = await fetch(dealUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('HTTP Error:', errorText);
          
          // Check for 403 access denied error
          if (response.status === 403) {
            toast.dismiss('deal-update-toast');
            toast.error('Access denied: You do not have permission to update this deal');
            setIsUpdatingDeal(false);
            return;
          }
          
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        toast.dismiss('deal-update-toast');
        toast.success('Deal updated successfully');

        // Update selectedDeal state so the updated field/description is immediately visible without closing modal
        setSelectedDeal(prev => {
          if (!prev) return null;

          const updatedDeal = {
            ...prev,
            [editingDealField]: valueToSave,
            [apiFieldName]: valueToSave,
            description:
              (editingDealField === 'description' || apiFieldName === 'description')
                ? valueToSave
                : (prev.description || '')
          };

          // Closing Date UI uses `closing_date`,
          // while API/update field uses `deal_close_date`
          if (editingDealField === 'deal_close_date') {
            updatedDeal.closing_date = formatDateSafe(valueToSave);
            updatedDeal.deal_close_date = valueToSave;
          }

          // Probability UI uses `probability`,
          // while API/update field uses `deal_probability`
          if (editingDealField === 'deal_probability') {
            updatedDeal.probability = `${valueToSave}%`;
            updatedDeal.deal_probability = valueToSave;
            const amt = parseFloat(String(updatedDeal.amount || '0').replace(/[^\d.-]/g, '')) || 0;
            const prob = parseFloat(valueToSave) || 0;
            updatedDeal.expected_revenue = `₹${Math.round(amt * (prob / 100)).toLocaleString()}`;
          }

          if (editingDealField === 'deal_amount') {
            const amt = parseFloat(valueToSave) || 0;
            const prob = parseFloat(String(updatedDeal.probability || '0').replace(/[^\d.-]/g, '')) || 0;
            updatedDeal.expected_revenue = `₹${Math.round(amt * (prob / 100)).toLocaleString()}`;
          }

          if (editingDealField === 'created_time') {
            updatedDeal.created_time = valueToSave;
          }

          return updatedDeal;
        });

        // Update kanbanDeals state safely without unintentional overwrite
        const targetDealId = selectedDeal?.deal_id || selectedDeal?.id;
        if (targetDealId) {
          setDealsData(prev => (Array.isArray(prev) ? prev.map(d => {
            const dId = d.deal_id || d.id;
            if (dId && String(dId) === String(targetDealId)) {
              return {
                ...d,
                [editingDealField]: valueToSave,
                [apiFieldName]: valueToSave
              };
            }
            return d;
          }) : prev));

          if (editingDealField === 'deal_stage' || apiFieldName === 'deal_stage') {
            const newStage = valueToSave;
            setKanbanDeals(prev => {
              const updated = { ...prev };
              let foundDeal = null;
              for (const stage of Object.keys(updated)) {
                if (Array.isArray(updated[stage])) {
                  const remaining = [];
                  for (const d of updated[stage]) {
                    const dId = d.deal_id || d.id;
                    if (dId && String(dId) === String(targetDealId)) {
                      foundDeal = {
                        ...d,
                        deal_stage: newStage
                      };
                    } else {
                      remaining.push(d);
                    }
                  }
                  updated[stage] = remaining;
                }
              }
              if (foundDeal && updated[newStage]) {
                updated[newStage] = [foundDeal, ...updated[newStage]];
              }
              return updated;
            });
            setKanbanUpdateTimestamp(Date.now());
            fetchAllKanbanDeals();
          } else {
            setKanbanDeals(prev => {
              const updated = { ...prev };
              for (const stage of Object.keys(updated)) {
                if (Array.isArray(updated[stage])) {
                  updated[stage] = updated[stage].map(d => {
                    const dId = d.deal_id || d.id;
                    if (dId && String(dId) === String(targetDealId)) {
                      const updatedD = {
                        ...d,
                        [editingDealField]: valueToSave,
                        [apiFieldName]: valueToSave,
                        description: (editingDealField === 'description' || apiFieldName === 'description') ? valueToSave : (d.description || '')
                      };
                      if (editingDealField === 'deal_probability' || editingDealField === 'deal_amount') {
                        const amt = parseFloat(editingDealField === 'deal_amount' ? valueToSave : (updatedD.deal_amount || 0)) || 0;
                        const prob = parseFloat(editingDealField === 'deal_probability' ? valueToSave : (updatedD.deal_probability || 0)) || 0;
                        updatedD.expected_revenue = amt * (prob / 100);
                      }
                      return updatedD;
                    }
                    return d;
                  });
                }
              }
              return updated;
            });
            setKanbanUpdateTimestamp(Date.now());
            if (editingDealField === 'created_time') {
              fetchAllKanbanDeals();
            }
          }
        }

        setEditingDealField(null);
        setEditDealValue('');
      } catch (err) {
        console.error('Error updating deal:', err);
        toast.dismiss('deal-update-toast');
        toast.error('Failed to update deal');
      } finally {
        setIsUpdatingDeal(false);
      }
    }
  };

  const cancelDealEdit = () => {
    setEditingDealField(null);
    setEditDealValue('');
  };

  const handleDeleteDeal = async () => {
    if (!dealToDelete) return;

    // Accounts users cannot delete deals
    if (isAccountsUser) {
      toast.error('Accounts users have read-only access and cannot delete deals');
      setShowDeleteDealModal(false);
      setDealToDelete(null);
      return;
    }

    try {
      toast.loading('Deleting deal...');

      const currentUserName = getApiUserName(user);
      const apiUrl = import.meta.env.VITE_DELETE_DEAL_API_URL;

      if (!apiUrl) {
        toast.dismiss();
        toast.error('Delete Deal API URL not configured');
        return;
      }

      const response = await fetch(`${apiUrl}?deal_id=${dealToDelete.deal_id}&user=${currentUserName}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('HTTP Error:', errorText);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();


      toast.dismiss();
      toast.success('Deal deleted successfully');
      setShowDeleteDealModal(false);
      setDealToDelete(null);
      setShowDealInfoModal(false);
      setSelectedDeal(null);
      setDealCounts(prev => ({ ...prev, [selectedUser?.id]: (prev[selectedUser?.id] || 1) - 1 }));
      fetchDeals(selectedUser?.id);
      fetchAllKanbanDeals();
    } catch (err) {
      console.error('Error deleting deal:', err);
      toast.dismiss();
      toast.error('Failed to delete deal');
    }
  };

  // CSV Import handler
  const handleCSVImport = () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.csv,.xlsx,.xls';
    fileInput.onchange = async (e) => {
      const file = e.target.files[0];
      if (file) {
        try {
          toast.loading('Uploading CSV...');

          const currentUserName = getApiUserName(user);
          const apiUrl = import.meta.env.VITE_UPLOAD_ACCOUNT_CSV_API_URL;

          if (!apiUrl) {
            toast.dismiss();
            toast.error('Upload CSV API URL not configured');
            return;
          }

          const formData = new FormData();
          formData.append('file', file);

          const response = await fetch(`${apiUrl}?user=${encodeURIComponent(currentUserName)}`, {
            method: 'POST',
            body: formData
          });

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          const result = await response.json();


          toast.dismiss();
          toast.success('CSV uploaded successfully');

          // Refresh the data
          fetchOpportunities();
        } catch (err) {
          console.error('Error uploading CSV:', err);
          toast.dismiss();
          toast.error('Failed to upload CSV');
        }
      }
    };
    fileInput.click();
  };

  // Filtered CSV download handler
  const handleFilteredCSVDownload = async () => {
    try {
      setIsDownloadingCSV(true);
      toast.loading('Downloading CSV...');
      const currentUser = getApiUserName(user);

      const params = new URLSearchParams({
        user: currentUser
      });

      if (dealFilter === 'with_deals') {
        params.append('account_with_deal', 'true');
      } else if (dealFilter === 'without_deals') {
        params.append('account_without_deal', 'true');
      } else if (dealFilter && dealFilter !== 'all') {
        params.append('deal_filter', dealFilter);
      }
      if (searchTerm && searchTerm.trim() !== '') {
        params.append('query', searchTerm.trim());
      }
      if (newThisWeekFilter) {
        params.append('date_type', 'in_last');
        params.append('last_count', '7');
        params.append('last_unit', 'days');
      }
      if (isFilterApplied && selectedProperties && selectedProperties.length > 0) {
        selectedProperties.forEach(p => {
          if (p.property === 'task') {
            if (p.value === 'without_task' || p.value === 'without task') {
              params.append('account_without_task', 'true');
            } else {
              params.append('account_with_task', 'true');
            }
          } else if (p.property === 'created_time' || p.property === 'createdTime') {
            const val = p.value || p.date;
            const from = p.fromDate || p.value;
            const to = p.toDate || p.value2;
            if ((p.dateOperator === 'between' || p.dateOperator === 'custom') && from && to) {
              params.append('created_time_between', `${from},${to}`);
            } else if (p.dateOperator === 'on' && val) {
              params.append('created_time_on', val);
            } else if (p.dateOperator === 'before' && val) {
              params.append('created_time_before', val);
            } else if (p.dateOperator === 'after' && val) {
              params.append('created_time_after', val);
            } else if (p.dateOperator === 'in_the_last' || p.dateOperator === 'in_last') {
              const unitMap = { day: 'days', week: 'weeks', month: 'months' };
              const count = p.count ? parseInt(p.count) : 1;
              params.append('date_type', 'in_last');
              params.append('last_count', count.toString());
              params.append('last_unit', unitMap[p.period] || 'days');
            }
          } else if (p.property === 'modified_time' || p.property === 'modifiedTime') {
            const val = p.value || p.date;
            const from = p.fromDate || p.value;
            const to = p.toDate || p.value2;
            if ((p.dateOperator === 'between' || p.dateOperator === 'custom') && from && to) {
              params.append('modified_time_between', `${from},${to}`);
            } else if (p.dateOperator === 'on' && val) {
              params.append('modified_time_on', val);
            } else if (p.dateOperator === 'before' && val) {
              params.append('modified_time_before', val);
            } else if (p.dateOperator === 'after' && val) {
              params.append('modified_time_after', val);
            } else if (p.dateOperator === 'in_the_last' || p.dateOperator === 'in_last') {
              const unitMap = { day: 'days', week: 'weeks', month: 'months' };
              const count = p.count ? parseInt(p.count) : 1;
              params.append('date_type', 'in_last');
              params.append('last_count', count.toString());
              params.append('last_unit', unitMap[p.period] || 'days');
            }
          } else if (p.property && p.value) {
            const paramKey = getFilterQueryParamKey(p.property, p.operator || 'is');
            params.append(paramKey, p.value);
          }
        });
      }

      const downloadApiUrl = import.meta.env.VITE_DOWNLOAD_ACCOUNT_CSV_API_URL;
      const downloadUrl = `${downloadApiUrl}?${params.toString()}`;


      const response = await fetch(downloadUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'No data available to download';
        try {
          const parsed = JSON.parse(errorText);
          if (parsed && parsed.message) {
            errorMessage = parsed.message.toLowerCase().includes('no data')
              ? 'No data available to download'
              : parsed.message;
          }
        } catch (e) {
          if (errorText && !errorText.startsWith('<') && !errorText.includes('HTTP error')) {
            errorMessage = errorText;
          }
        }
        throw new Error(errorMessage);
      }

      const blob = await response.blob();
      const downloadBlobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadBlobUrl;
      a.download = `accounts_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadBlobUrl);
      document.body.removeChild(a);
      toast.dismiss();
      toast.success('CSV downloaded successfully');
    } catch (err) {
      console.error('Network error downloading filtered CSV:', err);
      toast.dismiss();
      toast.error(err.message || 'No data available to download');
    } finally {
      setIsDownloadingCSV(false);
    }
  };


  const handleDealsCSVDownload = async () => {
    try {
      setIsDownloadingCSV(true);
      toast.loading('Downloading Deals CSV...');
      const currentUser = getApiUserName(user);

      const downloadApiUrl = import.meta.env.VITE_DOWNLOAD_DEALS_CSV_URL;
      if (!downloadApiUrl) {
        toast.dismiss();
        toast.error('Download Deals CSV API URL not configured');
        setIsDownloadingCSV(false);
        return;
      }
      const params = new URLSearchParams({
        user: currentUser
      });

      if (searchTerm && searchTerm.trim() !== '') {
        params.append('query', searchTerm.trim());
      }

      const dateFieldMap = {
        closing_date: 'deal_close_date',
        created_time: 'created_time',
        modified_time: 'modified_time'
      };

      if (salesFiltersApplied && selectedSalesProperties && selectedSalesProperties.length > 0) {
        selectedSalesProperties.forEach(filter => {
          if (filter.property === 'deal_owner' && filter.value) {
            const param = (filter.operator === "isn't" || filter.operator === 'is not') ? 'deal_owner_is_not' : 'deal_owner_is';
            filter.value.split(',').filter(v => v.trim()).forEach(value => {
              params.append(param, value.trim());
            });
          } else if (filter.property === 'deal_name' && (filter.value || filter.searchTerm)) {
            const operator = filter.operator || 'contains';
            params.append('deal_name_operator', operator);
            params.append('deal_name', filter.value || filter.searchTerm);
          } else if (filter.property === 'amount' && (filter.value || filter.operator === 'between')) {
            if (filter.operator === 'between') {
              params.append('amount_operator', 'between');
              params.append('from_amount', filter.value || '0');
              params.append('to_amount', filter.value2 || '');
            } else {
              const operator = filter.operator || 'equals';
              params.append('amount_operator', operator);
              params.append('amount', filter.value);
            }
          } else if (filter.property === 'deal_type' && filter.value) {
            const param = filter.operator === 'is not' ? 'deal_type_is_not' : 'deal_type_is';
            filter.value.split(',').filter(v => v.trim()).forEach(value => {
              params.append(param, value.trim());
            });
          } else if (filter.property === 'deal_stage' && filter.value) {
            const param = filter.operator === 'is not' ? 'deal_stage_is_not' : 'deal_stage_is';
            filter.value.split(',').filter(v => v.trim()).forEach(value => {
              params.append(param, value.trim());
            });
          } else if (filter.property === 'created_by' && filter.value) {
            const param = (filter.operator === "isn't" || filter.operator === 'is not') ? 'created_by_is_not' : 'created_by_is';
            filter.value.split(',').filter(v => v.trim()).forEach(value => {
              params.append(param, value.trim());
            });
          } else if (filter.property === 'modified_by' && filter.value) {
            const param = (filter.operator === "isn't" || filter.operator === 'is not') ? 'modified_by_is_not' : 'modified_by_is';
            filter.value.split(',').filter(v => v.trim()).forEach(value => {
              params.append(param, value.trim());
            });
          } else if (['closing_date', 'created_time', 'modified_time'].includes(filter.property)) {
            const dateField = dateFieldMap[filter.property];
            if (filter.dateOperator === 'on' && filter.value) {
              params.append('date_field', dateField);
              params.append('date_type', 'on');
              params.append('date', filter.value);
            } else if (filter.dateOperator === 'before' && filter.value) {
              params.append('date_field', dateField);
              params.append('date_type', 'before');
              params.append('date', filter.value);
            } else if (filter.dateOperator === 'after' && filter.value) {
              params.append('date_field', dateField);
              params.append('date_type', 'after');
              params.append('date', filter.value);
            } else if (filter.dateOperator === 'between' && (filter.fromDate || filter.value) && (filter.toDate || filter.value2)) {
              const from = filter.fromDate || filter.value;
              const to = filter.toDate || filter.value2;
              params.append('date_field', dateField);
              params.append('date_type', 'between');
              params.append('from', from);
              params.append('to', to);
              params.append('from_date', from);
              params.append('to_date', to);
              params.append(`${dateField}_between`, `${from},${to}`);
            } else if (filter.dateOperator === 'in_the_last' && filter.period) {
              const unitMap = { day: 'days', week: 'weeks', month: 'months' };
              const countMap = { day: 1, week: 7, month: 30 };
              const count = filter.count ? parseInt(filter.count) : countMap[filter.period] || 1;
              params.append('date_field', dateField);
              params.append('date_type', 'in_last');
              params.append('last_count', count.toString());
              params.append('last_unit', unitMap[filter.period] || 'days');
            }
          } else if (filter.property === 'invoice_received_time' || filter.property === 'payment_received_time') {
            const prefix = filter.property === 'invoice_received_time' ? 'invoice' : 'payment';
            const op = filter.dateOperator || 'on';

            if (op === 'on' && filter.value) {
              params.append(`${prefix}_date_type`, 'On');
              params.append(`${prefix}_date`, filter.value);
            } else if (op === 'before' && filter.value) {
              params.append(`${prefix}_date_type`, 'Before');
              params.append(`${prefix}_date`, filter.value);
            } else if (op === 'after' && filter.value) {
              params.append(`${prefix}_date_type`, 'After');
              params.append(`${prefix}_date`, filter.value);
            } else if (op === 'between' && (filter.fromDate || filter.value) && (filter.toDate || filter.value2)) {
              const from = filter.fromDate || filter.value;
              const to = filter.toDate || filter.value2;
              params.append(`${prefix}_date_type`, 'Between');
              params.append(`${prefix}_from`, from);
              params.append(`${prefix}_to`, to);
            } else if (op === 'in_last_30_days') {
              params.append(`${prefix}_date_type`, 'In_Last');
              params.append(`${prefix}_last_count`, '30');
              params.append(`${prefix}_last_unit`, 'days');
            } else if (op === 'in_last_2_weeks') {
              params.append(`${prefix}_date_type`, 'In_Last');
              params.append(`${prefix}_last_count`, '2');
              params.append(`${prefix}_last_unit`, 'weeks');
            } else if (op === 'in_last_6_months') {
              params.append(`${prefix}_date_type`, 'In_Last');
              params.append(`${prefix}_last_count`, '6');
              params.append(`${prefix}_last_unit`, 'months');
            } else if (op === 'in_the_last' && filter.period) {
              const unitMap = { day: 'days', week: 'weeks', month: 'months' };
              const countMap = { day: 1, week: 7, month: 30 };
              const count = filter.count ? parseInt(filter.count) : (countMap[filter.period] || 1);
              params.append(`${prefix}_date_type`, 'In_Last');
              params.append(`${prefix}_last_count`, count.toString());
              params.append(`${prefix}_last_unit`, unitMap[filter.period] || 'days');
            }
          }
        });
      }

      const downloadUrl = `${downloadApiUrl}?${params.toString()}`;

      const response = await fetch(downloadUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'No deals data available to download';
        try {
          const parsed = JSON.parse(errorText);
          if (parsed && parsed.message) {
            errorMessage = parsed.message.toLowerCase().includes('no data')
              ? 'No deals data available to download'
              : parsed.message;
          }
        } catch (e) {
          if (errorText && !errorText.startsWith('<') && !errorText.includes('HTTP error')) {
            errorMessage = errorText;
          }
        }
        throw new Error(errorMessage);
      }

      const blob = await response.blob();
      const downloadBlobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadBlobUrl;
      a.download = `deals_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadBlobUrl);
      document.body.removeChild(a);
      toast.dismiss();
      toast.success('Deals CSV downloaded successfully');
    } catch (err) {
      console.error('Network error downloading deals CSV:', err);
      toast.dismiss();
      toast.error(err.message || 'No deals data available to download');
    } finally {
      setIsDownloadingCSV(false);
    }
  };

  // Editable deal field component
  // Editable Deal Field component (delegates to top-level StandaloneEditableDealField to prevent cursor jumping)
  const EditableDealField = ({ label, required, value, fieldName, type = 'text', options = [] }) => {
    const showCustomInput = fieldName === 'deal_type' ? showCustomDealTypeInput :
      fieldName === 'deal_stage' ? showCustomDealStageInput :
        fieldName === 'contact_owner' ? showCustomDealOwnerInput : false;
    const customValue = fieldName === 'deal_type' ? customDealType :
      fieldName === 'deal_stage' ? customDealStage :
        fieldName === 'contact_owner' ? customDealOwner : '';
    const setCustomValue = fieldName === 'deal_type' ? setCustomDealType :
      fieldName === 'deal_stage' ? setCustomDealStage :
        fieldName === 'contact_owner' ? setCustomDealOwner : null;
    const setShowCustomInput = fieldName === 'deal_type' ? setShowCustomDealTypeInput :
      fieldName === 'deal_stage' ? setShowCustomDealStageInput :
        fieldName === 'contact_owner' ? setShowCustomDealOwnerInput : null;

    return (
      <StandaloneEditableDealField
        key={fieldName}
        label={label}
        required={required}
        value={value}
        fieldName={fieldName}
        type={type}
        options={options}
        isEditing={editingDealField === fieldName}
        editDealValue={editDealValue}
        setEditDealValue={setEditDealValue}
        saveDealEdit={saveDealEdit}
        cancelDealEdit={cancelDealEdit}
        startDealEditing={startDealEditing}
        showCustomInput={showCustomInput}
        customValue={customValue}
        setCustomValue={setCustomValue}
        setShowCustomInput={setShowCustomInput}
        predefinedDealTypes={predefinedDealTypes}
        setPredefinedDealTypes={setPredefinedDealTypes}
        predefinedDealStages={predefinedDealStages}
        setPredefinedDealStages={setPredefinedDealStages}
        predefinedContactOwners={predefinedContactOwners}
        setPredefinedContactOwners={setPredefinedContactOwners}
        user={user}
      />
    );
  };

  const handleFieldUpdate = async (leadId, fieldName, newValue) => {
    if (fieldName === 'accountName' && (!newValue || !newValue.trim())) {
      toast.error('Account Name is a mandatory field');
      return;
    }
    if (fieldName === 'phoneNumber' && (!newValue || !newValue.trim())) {
      toast.error('Phone Number is a mandatory field');
      return;
    }

    // Check if user can modify this opportunity
    const currentUserName = getApiUserName(user);
    const targetOpp = opportunities.find(o => String(o.id) === String(leadId)) ||
      (selectedUser && String(selectedUser.id) === String(leadId) ? selectedUser : {});
    const oppContactOwner = targetOpp.contactOwner || targetOpp.owner || targetOpp.contact_owner || targetOpp.owner_name || '';

    // Co-owner field can only be modified by operation users
    if (fieldName === 'coOwner') {
      if (user?.role?.toLowerCase().trim() !== 'operation' && user?.role?.toLowerCase().trim() !== 'operations') {
        toast.error('Only operation users can edit co-owner');
        return;
      }
    } else {
      if (!canModifyLead(currentUserName, oppContactOwner)) {
        toast.error('You can only edit opportunities where you are the contact owner');
        return;
      }
    }

    // Show updating message
    toast.loading('Updating...', { id: 'field-update' });

    try {
      // Special handling for co-owner field
      if (fieldName === 'coOwner') {
        const coOwnerUpdateUrl = import.meta.env.VITE_CO_OWNER_UPDATE_API_URL;
        const apiUrl = `${coOwnerUpdateUrl}?id=${encodeURIComponent(leadId)}&user=Operation&co_owners=${encodeURIComponent(newValue)}`;

        const response = await fetch(apiUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        console.log('Co-owner Update API Success:', result);

        setOpportunities(prev => prev.map(o => o.id === leadId ? { ...o, [fieldName]: newValue } : o));
        if (selectedUser && selectedUser.id === leadId) {
          setSelectedUser(prev => ({ ...prev, [fieldName]: newValue }));
        }
        toast.dismiss('field-update');
        toast.success('Co-owner updated successfully');
        return;
      }

      const primaryUrl = import.meta.env.VITE_UPDATE_ACCOUNT_API_URL;

      const accountPayload = {
        id: String(leadId),
        account_name: fieldName === 'accountName' ? newValue : (selectedUser?.accountName || ''),
        full_name: fieldName === 'contactName' ? newValue : (selectedUser?.contactName || ''),
        phone: fieldName === 'phoneNumber' ? newValue : (selectedUser?.phoneNumber || ''),
        alternate_number: fieldName === 'alternateNumber' ? newValue : (selectedUser?.alternateNumber || ''),
        email: fieldName === 'email' ? newValue : (selectedUser?.email || ''),
        company_name: fieldName === 'companyName' ? newValue : (selectedUser?.companyName || ''),
        owner: fieldName === 'contactOwner' ? newValue : (selectedUser?.contactOwner || currentUserName),
        city: fieldName === 'city' ? newValue : (selectedUser?.city || ''),
        state: fieldName === 'state' ? newValue : (selectedUser?.state || ''),
        country: fieldName === 'country' ? newValue : (selectedUser?.country || ''),
        account_type: fieldName === 'accountType' ? newValue : (selectedUser?.accountType || ''),
        website: fieldName === 'website' ? newValue : (selectedUser?.website || ''),
        industry: fieldName === 'industry' ? newValue : (selectedUser?.industry || ''),
        tags: fieldName === 'tags' ? newValue : (selectedUser?.tags || ''),
        lead_source: fieldName === 'leadSource' ? newValue : (selectedUser?.leadSource || ''),
        status: fieldName === 'leadStatus' ? newValue : (selectedUser?.leadStatus || ''),
        description: fieldName === 'description' ? newValue : (selectedUser?.description || ''),
        user: currentUserName
      };

      let response = await fetch(primaryUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(accountPayload)
      });

      if (!response.ok) {
        const fallbackUrl = `${import.meta.env.VITE_UPDATE_ACCOUNT_API_URL}?id=${encodeURIComponent(leadId)}&user=${encodeURIComponent(currentUserName)}`;
        const fallbackRes = await fetch(fallbackUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(accountPayload)
        });
        if (fallbackRes.ok) {
          response = fallbackRes;
        }
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error('HTTP Error updating account:', errorText);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('Update Account API Success:', result);

      setOpportunities(prev => prev.map(o => o.id === leadId ? { ...o, [fieldName]: newValue } : o));
      if (selectedUser && selectedUser.id === leadId) {
        setSelectedUser(prev => ({ ...prev, [fieldName]: newValue }));
        fetchTimeline(leadId);
      }
      toast.dismiss('field-update');
      toast.success(`Updated successfully!`);
    } catch (err) {
      console.error('Error updating account field:', err);
      toast.dismiss('field-update');
      toast.error('Failed to update field');
    }
  };

  const handleDeleteOpportunity = async (leadId) => {
    // Check if user can delete this opportunity
    const currentUserName = getApiUserName(user);
    const targetOpp = opportunities.find(o => String(o.id) === String(leadId)) ||
      (selectedUser && String(selectedUser.id) === String(leadId) ? selectedUser : {});
    const oppContactOwner = targetOpp.contactOwner || targetOpp.owner || targetOpp.contact_owner || targetOpp.owner_name || '';
    if (!canModifyLead(currentUserName, oppContactOwner)) {
      alert('You can only delete opportunities where you are the contact owner');
      return;
    }

    const confirmDelete = window.confirm('Are you sure you want to delete this opportunity? This action cannot be undone.');
    if (!confirmDelete) return;
    try {
      const url = `${import.meta.env.VITE_DELETE_LEAD_API_URL}?id=${leadId}`;
      const response = await fetch(url, { method: 'DELETE', headers: { 'Content-Type': 'application/json' } });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const result = await response.json();
      if (result.success) {
        setOpportunities(prev => prev.filter(o => o.id !== leadId));
        if (selectedUser && selectedUser.id === leadId) { setSelectedUser(null); setShowUserModal(false); }
        toast.success('Opportunity deleted successfully');
      }
    } catch (err) {
      console.error('Error deleting opportunity:', err);
    }
  };

  // â”€â”€ Filtering â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const filteredOpportunities = opportunities.filter(opp => {
    let matchesSearch = true;
    if (isSearching) {
      if (isServerSearched) {
        // Authoritative server-side search already verified and returned this record
        matchesSearch = true;
      } else {
        const q = searchTerm.trim().toLowerCase();
        const idMatch = String(opp.id || '').toLowerCase().includes(q);
        const nameMatch = (opp.contactName || '').toLowerCase().includes(q);
        const phoneMatch = (opp.phoneNumber || '').includes(q) || (opp.alternateNumber || '').includes(q);
        const emailMatch = (opp.email || '').toLowerCase().includes(q);
        const companyMatch = (opp.companyName || '').toLowerCase().includes(q);
        const accountNameMatch = (opp.accountName || '').toLowerCase().includes(q);
        const accountNumberMatch = (opp.accountNumber || '').toLowerCase().includes(q);
        const ownerMatch = (opp.contactOwner || '').toLowerCase().includes(q);
        const cityMatch = (opp.city || '').toLowerCase().includes(q);
        const stateMatch = (opp.state || '').toLowerCase().includes(q);
        const countryMatch = (opp.country || '').toLowerCase().includes(q);
        const statusMatch = (opp.leadStatus || '').toLowerCase().includes(q);
        const tagsMatch = (opp.tags || '').toLowerCase().includes(q);
        const descMatch = (opp.description || '').toLowerCase().includes(q);
        const websiteMatch = (opp.website || '').toLowerCase().includes(q);
        const accountTypeMatch = (opp.accountType || '').toLowerCase().includes(q);
        const industryMatch = (opp.industry || '').toLowerCase().includes(q);
        const leadSourceMatch = (opp.leadSource || '').toLowerCase().includes(q);
        const createdByMatch = (opp.createdBy || '').toLowerCase().includes(q);
        const modifiedByMatch = (opp.modifiedBy || '').toLowerCase().includes(q);
        const anyFieldMatch = Object.values(opp).some(val =>
          typeof val === 'string' ? val.toLowerCase().includes(q) : (typeof val === 'number' ? String(val).includes(q) : false)
        );

        matchesSearch = idMatch || nameMatch || phoneMatch || emailMatch || companyMatch || accountNameMatch || accountNumberMatch || ownerMatch || cityMatch || stateMatch || countryMatch || statusMatch || tagsMatch || descMatch || websiteMatch || accountTypeMatch || industryMatch || leadSourceMatch || createdByMatch || modifiedByMatch || anyFieldMatch;
      }
    }

    let isNewThisWeek = true;
    if (newThisWeekFilter) {
      if (!opp.createdTime) {
        isNewThisWeek = false;
      } else {
        const createdDate = parseDateRobust(opp.createdTime);
        const now = new Date();
        const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
        sevenDaysAgo.setHours(0, 0, 0, 0);
        isNewThisWeek = createdDate && createdDate >= sevenDaysAgo;
      }
    }

    let matchesDealFilter = true;
    if (dealFilter === 'with_deals') {
      matchesDealFilter = String(opp.dealPresent) === '1' || Number(opp.dealPresent) > 0 || Boolean(opp.hasDeal) || (Array.isArray(opp.deals) && opp.deals.length > 0);
    } else if (dealFilter === 'without_deals') {
      matchesDealFilter = String(opp.dealPresent) !== '1' && (Number(opp.dealPresent) <= 0 || isNaN(Number(opp.dealPresent))) && !opp.hasDeal && (!Array.isArray(opp.deals) || opp.deals.length === 0);
    }

    return matchesSearch && isNewThisWeek && matchesDealFilter;
  });

  const calculatedWithDeals = opportunities.filter(opp => String(opp.dealPresent) === '1' || Number(opp.dealPresent) > 0 || Boolean(opp.hasDeal) || (Array.isArray(opp.deals) && opp.deals.length > 0)).length;
  const calculatedWithoutDeals = Math.max(0, opportunities.length - calculatedWithDeals);

  const totalRecords = totalOpportunities || opportunities.length || 1;
  const ratioWith = opportunities.length > 0 ? (calculatedWithDeals / opportunities.length) : 0;

  const displayWithDeals = (apiDealTotals && typeof apiDealTotals.with_deals === 'number' && apiDealTotals.with_deals >= 0)
    ? apiDealTotals.with_deals
    : Math.round(ratioWith * totalRecords);

  const displayWithoutDeals = (apiDealTotals && typeof apiDealTotals.without_deals === 'number' && apiDealTotals.without_deals >= 0)
    ? apiDealTotals.without_deals
    : Math.max(0, totalRecords - displayWithDeals);

  const totalCount = dealFilter === 'with_deals'
    ? (totalOpportunities !== undefined && totalOpportunities !== null ? totalOpportunities : displayWithDeals)
    : (dealFilter === 'without_deals' ? (totalOpportunities !== undefined && totalOpportunities !== null ? totalOpportunities : displayWithoutDeals) : (totalOpportunities !== undefined && totalOpportunities !== null ? totalOpportunities : filteredOpportunities.length));

  const effectiveTotalCount = isSearching
    ? (totalOpportunities === 0 ? 0 : (totalOpportunities || filteredOpportunities.length))
    : (totalOpportunities !== undefined && totalOpportunities !== null ? totalOpportunities : totalCount);

  const totalPages = Math.ceil(effectiveTotalCount / itemsPerPage);
  const startRecord = filteredOpportunities.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endRecord = Math.min(currentPage * itemsPerPage, effectiveTotalCount);

  const currentOpportunities = filteredOpportunities;

  // â”€â”€ Render â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  return (
    <>
      <div className="main-full">
      <div style={{ padding: '8px', background: '#f8f7f4', height: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>

        {/* Header */}
        <div className="responsive-header-container" style={{ marginBottom: '4px', paddingBottom: '4px' }}>
          <div className="responsive-header-title">
            <h1 style={{ fontSize: '28px', fontWeight: '700', margin: '0 0 8px 0', background: 'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Opportunities
            </h1>
            <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px' }}>Manage and track sales opportunities through the pipeline</p>
          </div>
          <div className="responsive-toolbar">
            {!isAccountsUser && (
              <button
                onClick={() => setViewMode(viewMode === 'table' ? 'kanban' : 'table')}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: viewMode === 'table' ? '#3b82f6' : '#10b981', color: 'white', border: 'none', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
              >
                {viewMode === 'table' ? <TrendingUp size={16} /> : <Activity size={16} />}
                {viewMode === 'table' ? 'Deal Pipeline' : 'Table View'}
              </button>
            )}

            {isOperationRole && (
              <button
                onClick={() => {
                  setPaymentApprovalSidebarOpen(!paymentApprovalSidebarOpen);
                }}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: paymentApprovalSidebarOpen ? '#dc2626' : '#8b5cf6', color: 'white', border: 'none', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '14px', fontWeight: '500', position: 'relative' }}
              >
                <span style={{ fontSize: '16px', fontWeight: 'bold' }}>₹</span>
                Payment Approvals
                {(pendingPaymentApprovals.length > 0 || pendingInvoiceApprovals.length > 0) && (
                  <span style={{
                    position: 'absolute',
                    top: '-5px',
                    right: '-5px',
                    background: '#ef4444',
                    color: 'white',
                    borderRadius: '50%',
                    width: '20px',
                    height: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 'bold'
                  }}>
                    {pendingPaymentApprovals.length + pendingInvoiceApprovals.length}
                  </span>
                )}
              </button>
            )}

            {viewMode === 'table' && (
              <button
                onClick={handleCSVImport}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
              >
                <Upload size={16} /> Import CSV
              </button>
            )}
          </div>
        </div>

        <>
          {/* Search and Filter - Only show in table view */}
          {viewMode === 'table' && (
            <div style={{ display: 'flex', gap: '16px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '300px' }}>
                <button
                  onClick={() => setFilterSidebarOpen(!filterSidebarOpen)}
                  style={{ padding: '10px', border: '1px solid var(--border)', borderRadius: 'var(--r)', background: filterSidebarOpen ? 'var(--blue-600)' : 'var(--surface)', color: filterSidebarOpen ? 'white' : 'var(--text)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Filter size={16} />
                </button>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }} />
                  <input
                    id="search-opportunities"
                    name="search-opportunities"
                    type="text"
                    placeholder="Search opportunities..."
                    value={searchInput}
                    onChange={(e) => {
                      const target = e.target;
                      const cursor = target.selectionStart;
                      const val = target.value;
                      setSearchInput(val);
                      // If user clears the input, also clear the actual search
                      if (!val.trim()) {
                        setSearchTerm('');
                        setCurrentPage(1);
                      }
                      requestAnimationFrame(() => {
                        if (target && target.setSelectionRange && document.activeElement === target) {
                          target.setSelectionRange(cursor, cursor);
                        }
                      });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setSearchTerm(searchInput.trim());
                        setCurrentPage(1);
                      }
                    }}
                    style={{ width: '220px', padding: '8px 12px 8px 36px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '14px', background: 'var(--surface)', color: 'var(--text)', height: '36px', boxSizing: 'border-box' }}
                  />
                </div>
                <button
                  onClick={() => {
                    setSearchTerm(searchInput.trim());
                    setCurrentPage(1);
                  }}
                  style={{
                    padding: '0 14px',
                    height: '36px',
                    background: '#16a34a',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 'var(--r)',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    whiteSpace: 'nowrap',
                    flexShrink: 0
                  }}
                  title="Search"
                >
                  <Search size={14} /> Search
                </button>
              </div>

              <button
                onClick={handleFilteredCSVDownload}
                disabled={isDownloadingCSV}
                className="btn btn-sm"
                style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px 10px', background: 'var(--green-600)', color: '#fff', border: '1px solid var(--green-600)', borderRadius: 'var(--r)', cursor: isDownloadingCSV ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px', opacity: isDownloadingCSV ? 0.6 : 1 }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--green-700)'; e.currentTarget.style.borderColor = 'var(--green-700)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--green-600)'; e.currentTarget.style.borderColor = 'var(--green-600)'; }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
                Download CSV
              </button>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={newThisWeekFilter}
                  onChange={(e) => {
                    setNewThisWeekFilter(e.target.checked);
                    setCurrentPage(1);
                    setSalesPipelineCurrentPage(1);
                  }}
                  style={{ cursor: 'pointer' }}
                />
                <span style={{ color: 'var(--text)', fontSize: '14px' }}>New This Week</span>
              </label>
            </div>
          )}

          {/* Search Results Banner */}
          {isSearching && !loading && (
            <div style={{
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: 'var(--r)',
              padding: '10px 16px',
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Search size={15} style={{ color: '#16a34a' }} />
                <span style={{ color: '#15803d', fontSize: '14px', fontWeight: '500' }}>
                  Search results for &ldquo;<strong>{searchTerm}</strong>&rdquo;
                </span>
                <span style={{ color: '#4ade80', fontSize: '13px' }}>
                  • {viewMode === 'kanban'
                    ? (isDealsLoading || isApplyingSalesFilters
                      ? 'Searching deals...'
                      : `${dealMetrics.total.toLocaleString()} ${dealMetrics.total === 1 ? 'deal' : 'deals'} found`)
                    : `${effectiveTotalCount.toLocaleString()} ${effectiveTotalCount === 1 ? 'record' : 'records'} found`
                  }
                </span>
              </div>
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSearchInput('');
                  setDealsSearchInput('');
                  setCurrentPage(1);
                  setSalesPipelineCurrentPage(1);
                  setSalesFiltersApplied(false);
                  setSelectedSalesProperties([]);
                  fetchAllKanbanDeals();
                }}
                style={{ background: 'none', border: '1px solid #16a34a', borderRadius: 'var(--r)', padding: '3px 8px', color: '#16a34a', cursor: 'pointer', fontSize: '12px' }}
              >
                ✕ Clear
              </button>
            </div>
          )}

          {/* Filtered Results Display */}
          {isFilterApplied && !isSearching && (
            <div style={{
              background: 'var(--blue-50)',
              border: '1px solid var(--blue-200)',
              borderRadius: 'var(--r)',
              padding: '12px 16px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Filter size={16} style={{ color: 'var(--blue-600)' }} />
                <span style={{ color: 'var(--blue-600)', fontSize: '14px', fontWeight: '500' }}>
                  Filtered Results: {currentFilterCriteria}
                </span>
                <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>
                  ({(totalOpportunities || opportunities.length).toLocaleString()} records found)
                </span>
              </div>
              <button
                onClick={() => {
                  lastFetchedUrlRef.current = '';
                  setIsFilterApplied(false);
                  setCurrentFilterCriteria('');
                  setSelectedProperties([]);
                  setCurrentProperty('');
                  setNewThisWeekFilter(false);
                  setSearchTerm('');
                  setCurrentPage(1);
                  fetchDealTotals();
                }}
                style={{
                  background: 'none',
                  border: '1px solid var(--blue-600)',
                  borderRadius: 'var(--r)',
                  padding: '4px 8px',
                  color: 'var(--blue-600)',
                  cursor: 'pointer',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <X size={12} />
                Clear Filter
              </button>
            </div>
          )}

          {/* More Dropdown Button - Shows when items are selected */}
          {selectedRows.length > 0 && (
            <div style={{ marginBottom: '16px', position: 'relative' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-3)' }}>{selectedRows.length} item(s) selected</span>
                <div style={{ position: 'relative' }}>
                  <button
                    onClick={() => setShowMoreDropdown(!showMoreDropdown)}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
                  >
                    More <ChevronDown size={16} />
                  </button>
                  {showMoreDropdown && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, marginTop: '4px', background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--r)', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 100, minWidth: '160px' }}>
                      <button
                        onClick={() => {
                          setShowMoreDropdown(false);
                          setShowUpdateFieldsModal(true);
                          setSelectedFieldToUpdate('');
                          setUpdateFieldValue('');
                        }}
                        style={{ width: '100%', padding: '10px 16px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '14px', color: 'var(--text)', borderBottom: '1px solid var(--border-soft)' }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gray-100)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                      >
                        Update Fields
                      </button>
                      {user?.role === 'operation' && (
                        <button
                          onClick={() => {
                            setShowMoreDropdown(false);
                            setShowDeleteConfirmModal(true);
                          }}
                          style={{ width: '100%', padding: '10px 16px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '14px', color: '#ef4444' }}
                          onMouseEnter={(e) => e.currentTarget.style.background = 'var(--red-50)'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Opportunity Table - Only show in table view */}
          {viewMode === 'table' && (
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', overflow: 'hidden', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 200px)', overflowX: 'auto', maxWidth: '100%', flex: 1 }}>
              <div style={{ overflowX: 'auto', maxWidth: '100%', flex: 1, position: 'relative' }}>
                {loading && <div className="satyukt-top-loader-bar" />}
                <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0', fontSize: '13px', height: '100%' }}>
                  <thead>
                    <tr style={{ background: 'var(--gray-100)', borderBottom: '2px solid var(--border)' }}>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '2px solid var(--border)', position: 'sticky', left: 0, backgroundColor: 'var(--gray-100)', zIndex: 11, minWidth: '175px', width: '175px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <input type="checkbox" checked={selectedRows.length === currentOpportunities.length && currentOpportunities.length > 0 && currentOpportunities.every(opp => selectedRows.includes(opp.id))} onChange={(e) => { if (e.target.checked) setSelectedRows(currentOpportunities.map(o => o.id)); else setSelectedRows(selectedRows.filter(id => !currentOpportunities.find(opp => opp.id === id))); }} style={{ cursor: 'pointer' }} />
                          <span>Contact Name</span>
                        </div>
                      </th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '130px' }}>Phone Number</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '130px' }}>Alternate Number</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '180px' }}>Email</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '150px' }}>Company Name</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '150px' }}>Account Name</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '130px' }}>Account Number</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '100px' }}>No. of Deals</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '120px' }}>Account Type</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '130px' }}>Contact Owner</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '120px' }}>Co-Owner</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '120px' }}>Co-Owner Status</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '100px' }}>City</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '100px' }}>State</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '100px' }}>Country</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '100px' }}>Tags</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '200px' }}>Description</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '120px' }}>Created Time</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '120px' }}>Industry</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '120px' }}>Created By</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '120px' }}>Modified By</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '120px' }}>Last Activity</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', minWidth: '120px' }}>Modified Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan="24" style={{ padding: '0', background: '#fafafa' }}>
                          <SatyuktLoader
                            message={
                              searchTerm
                                ? `Searching accounts for "${searchTerm}"...`
                                : isFilterApplied
                                  ? `Filtering accounts by applied criteria...`
                                  : `Loading accounts from Satyukt CRM...`
                            }
                          />
                        </td>
                      </tr>
                    ) : filteredOpportunities.length === 0 ? (
                      <tr>
                        <td colSpan="24" style={{ padding: '0', background: '#ffffff' }}>
                          <SatyuktEmptyState
                            title="No accounts to display"
                            subtitle="Accounts from Satyukt CRM will appear here."
                            onRefresh={() => {
                              lastFetchedUrlRef.current = '';
                              setSearchTerm('');
                              setSearchInput('');
                              setIsFilterApplied(false);
                              setCurrentFilterCriteria('');
                              setSelectedProperties([]);
                              setCurrentProperty('');
                              setNewThisWeekFilter(false);
                              setDealFilter('all');
                              setCurrentPage(1);
                              setRefreshKey(prev => prev + 1);
                            }}
                          />
                        </td>
                      </tr>
                    ) : (
                      currentOpportunities.map(opp => (
                        <tr key={opp.id} style={{ borderBottom: '1px solid var(--border-soft)', transition: 'all 0.2s ease' }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-50)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                        >
                          <td style={{ padding: '8px 12px', color: 'var(--text)', fontWeight: '500', textAlign: 'left', borderRight: '2px solid var(--border)', position: 'sticky', left: 0, backgroundColor: 'var(--surface)', zIndex: 6, minWidth: '175px', width: '175px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%' }}>
                              <input type="checkbox" checked={selectedRows.includes(opp.id)} onChange={(e) => { if (e.target.checked) setSelectedRows([...selectedRows, opp.id]); else setSelectedRows(selectedRows.filter(id => id !== opp.id)); }} style={{ cursor: 'pointer', flexShrink: 0 }} />
                              <button onClick={() => { setSelectedUser(opp); setShowUserModal(true); fetchTimeline(opp.id); fetchActivities(opp.id); fetchDeals(opp.id); }} style={{ background: 'none', border: 'none', color: 'var(--blue-600)', textDecoration: 'underline', cursor: 'pointer', fontSize: '13px', fontWeight: '500', padding: 0, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '120px', flexShrink: 1 }} title={opp.contactName}>
                                {opp.contactName}
                              </button>
                              <AccountTaskStatusIcon
                                accountId={opp.id}
                                initialTaskStatus={opp.taskStatus}
                                initialTaskName={opp.taskName}
                                user={user}
                                refreshKey={refreshKey}
                              />
                              <button onClick={() => openEditDialog(opp.id, 'contactName', opp.contactName)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', marginLeft: 'auto', flexShrink: 0 }} title="Edit contact name">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '130px', maxWidth: '130px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.phoneNumber}>{opp.phoneNumber}</span>
                              <button onClick={() => openEditDialog(opp.id, 'phoneNumber', opp.phoneNumber)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit phone number">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '130px', maxWidth: '130px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.alternateNumber}>{opp.alternateNumber}</span>
                              <button onClick={() => openEditDialog(opp.id, 'alternateNumber', opp.alternateNumber)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit alternate number">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '180px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.email}>{opp.email}</span>
                              <button onClick={() => openEditDialog(opp.id, 'email', opp.email)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit email">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '150px', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.companyName}>{opp.companyName}</span>
                              <button onClick={() => openEditDialog(opp.id, 'companyName', opp.companyName)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit company name">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '150px', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.accountName}>{opp.accountName}</span>
                              <button onClick={() => openEditDialog(opp.id, 'accountName', opp.accountName)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit account name">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '130px', maxWidth: '130px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.accountNumber}>{opp.accountNumber}</td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '100px', maxWidth: '100px' }}>
                            <span style={{ color: opp.dealPresent ? '#10b981' : '#ef4444', fontSize: '13px', fontWeight: '500' }}>
                              {opp.dealPresent ? opp.dealPresent : 0}
                            </span>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '120px', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.accountType || '-'}>{opp.accountType || '-'}</span>
                              <button onClick={() => openEditDialog(opp.id, 'accountType', opp.accountType)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit account type">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '130px', maxWidth: '130px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.contactOwner}>{opp.contactOwner}</span>
                              <button onClick={() => openEditDialog(opp.id, 'contactOwner', opp.contactOwner)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit contact owner">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '120px', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.coOwner || ''}>{opp.coOwner || '-'}</td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '120px', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.coOwnerStatus || ''}>{opp.coOwnerStatus || '-'}</td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '100px', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.city}>{opp.city}</span>
                              <button onClick={() => openEditDialog(opp.id, 'city', opp.city)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit city">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '100px', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.state}>{opp.state}</span>
                              <button onClick={() => openEditDialog(opp.id, 'state', opp.state)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit state">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '100px', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.country}>{opp.country}</span>
                              <button onClick={() => openEditDialog(opp.id, 'country', opp.country)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit country">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '100px', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <span style={{ fontSize: '11px', color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.tags}>{opp.tags}</span>
                              <button onClick={() => openEditDialog(opp.id, 'tags', opp.tags)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit tags">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', width: '200px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.description}>{opp.description}</div>
                              <button onClick={() => openEditDialog(opp.id, 'description', opp.description)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit description">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '120px', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <span style={{ fontSize: '11px', color: 'var(--text-3)' }}>{formatDateSafe(opp.createdTime)}</span>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '120px', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.industry}>{opp.industry}</span>
                              <button onClick={() => openEditDialog(opp.id, 'industry', opp.industry)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', flexShrink: 0 }} title="Edit industry">
                                <FileEdit size={14} style={{ color: 'var(--text-3)' }} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '120px', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.createdBy}>{opp.createdBy}</td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '120px', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={opp.modifiedBy}>{opp.modifiedBy}</td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', borderRight: '1px solid var(--border)', width: '120px', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <span style={{ fontSize: '11px', color: 'var(--text-3)' }}>{formatDateSafe(opp.lastActivity)}</span>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text)', textAlign: 'left', width: '120px', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <span style={{ fontSize: '11px', color: 'var(--text-3)' }}>{formatDateSafe(opp.modifiedTime)}</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Summary Section */}
              <div className="responsive-stats-bar" style={{ fontSize: '13px', color: '#4b5563' }}>
                <span style={{ whiteSpace: 'nowrap' }}>
                  Total{' '}
                  <span style={{ color: '#9ca3af', margin: '0 4px' }}>•</span>{' '}
                  <strong style={{ color: '#111827', fontWeight: 600 }}>{totalCount}</strong>
                </span>

                {/* Total with deals - clickable */}
                {dealFilter === 'with_deals' ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleDealFilterClick('with_deals')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '6px 14px',
                        borderRadius: '20px',
                        border: 'none',
                        background: '#dcfce7',
                        color: '#374151',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontFamily: 'inherit',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      Total with deals{' '}
                      <span style={{ color: '#9ca3af', margin: '0 4px' }}>•</span>{' '}
                      <strong style={{ color: '#111827', fontWeight: 600 }}>{displayWithDeals}</strong>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDealFilterClick('all')}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: '#2563eb',
                        textDecoration: 'underline',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontFamily: 'inherit'
                      }}
                    >
                      Clear
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleDealFilterClick('with_deals')}
                    title="Filter by accounts with deals"
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: '#4b5563',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontFamily: 'inherit',
                      whiteSpace: 'nowrap'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = '#111827'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = '#4b5563'; }}
                  >
                    Total with deals{' '}
                    <span style={{ color: '#9ca3af', margin: '0 4px' }}>•</span>{' '}
                    <strong style={{ color: '#111827', fontWeight: 600 }}>{displayWithDeals}</strong>
                  </button>
                )}

                {/* Total without deals - clickable */}
                {dealFilter === 'without_deals' ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleDealFilterClick('without_deals')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '6px 14px',
                        borderRadius: '20px',
                        border: 'none',
                        background: '#dcfce7',
                        color: '#374151',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontFamily: 'inherit',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      Total without deals{' '}
                      <span style={{ color: '#9ca3af', margin: '0 4px' }}>•</span>{' '}
                      <strong style={{ color: '#111827', fontWeight: 600 }}>{displayWithoutDeals}</strong>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDealFilterClick('all')}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: '#2563eb',
                        textDecoration: 'underline',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontFamily: 'inherit'
                      }}
                    >
                      Clear
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleDealFilterClick('without_deals')}
                    title="Filter by accounts without deals"
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: '#4b5563',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontFamily: 'inherit',
                      whiteSpace: 'nowrap'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = '#111827'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = '#4b5563'; }}
                  >
                    Total without deals{' '}
                    <span style={{ color: '#9ca3af', margin: '0 4px' }}>•</span>{' '}
                    <strong style={{ color: '#111827', fontWeight: 600 }}>{displayWithoutDeals}</strong>
                  </button>
                )}
              </div>

              {/* Pagination */}
              {!loading && (
                <div className="responsive-pagination-bar">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#6b7280' }}>
                    <span>Records per page</span>
                    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                      <select id="opportunities-per-page" name="opportunities-per-page" value={isLast50Mode && itemsPerPage === 50 ? 'last50' : itemsPerPage}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === 'last50') {
                            setIsLast50Mode(true);
                            setItemsPerPage(50);
                            const total = effectiveTotalCount || totalCount || 0;
                            const lastPage = Math.max(Math.ceil(total / 50), 1);
                            setCurrentPage(lastPage);
                          } else {
                            setIsLast50Mode(false);
                            setItemsPerPage(Number(val));
                            setCurrentPage(1);
                          }
                        }}
                        style={{ appearance: 'none', WebkitAppearance: 'none', padding: '6px 32px 6px 14px', borderRadius: '20px', border: '1px solid #d1d5db', background: '#fff', fontSize: '13px', color: '#374151', cursor: 'pointer', minWidth: '56px', fontFamily: 'inherit' }}>
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                        <option value="last50">Last 50</option>
                      </select>
                      <ChevronDown size={14} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button type="button" onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1 || filteredOpportunities.length === 0}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '28px', height: '28px', padding: 0, background: 'none', border: 'none', color: currentPage === 1 || filteredOpportunities.length === 0 ? '#d1d5db' : '#6b7280', cursor: currentPage === 1 || filteredOpportunities.length === 0 ? 'not-allowed' : 'pointer' }}>
                      <ChevronLeft size={18} />
                    </button>
                    <span style={{ fontSize: '13px', color: '#374151', minWidth: '56px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                      {filteredOpportunities.length === 0 ? '0 to 0' : `${startRecord} to ${endRecord} of ${effectiveTotalCount.toLocaleString()}`}
                    </span>
                    <button type="button" onClick={() => setCurrentPage(p => Math.min(p + 1, Math.max(totalPages, 1)))} disabled={currentPage >= totalPages || filteredOpportunities.length === 0}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '28px', height: '28px', padding: 0, background: 'none', border: 'none', color: currentPage >= totalPages || filteredOpportunities.length === 0 ? '#d1d5db' : '#6b7280', cursor: currentPage >= totalPages || filteredOpportunities.length === 0 ? 'not-allowed' : 'pointer' }}>
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Kanban Dashboard View */}
          {viewMode === 'kanban' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              {/* Kanban Header */}
              <div className="responsive-header-container" style={{ padding: '8px 20px', background: 'white', flexShrink: 0 }}>
                <div className="responsive-header-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: 'var(--text)' }}>Sales Pipeline</h2>
                  {salesFiltersApplied && !isSearching && (
                    <span style={{ padding: '4px 12px', background: '#dbeafe', color: '#1e40af', borderRadius: '12px', fontSize: '12px', fontWeight: '500' }}>
                      Filters Applied
                    </span>
                  )}
                </div>
                <div className="responsive-toolbar">
                  <div className="responsive-search-wrapper">
                    <div className="responsive-search-box">
                      <Search size={16} style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#64748b'
                      }} />
                      <input
                        type="text"
                        placeholder="Search deals..."
                        className="responsive-search-input"
                        value={dealsSearchInput}
                        onChange={(e) => {
                          const target = e.target;
                          const cursor = target.selectionStart;
                          const val = target.value;
                          setDealsSearchInput(val);
                          if (!val.trim()) {
                            setSearchTerm('');
                            if (selectedSalesProperties.length === 0) {
                              setSalesFiltersApplied(false);
                              fetchAllKanbanDeals();
                            }
                          }
                          requestAnimationFrame(() => {
                            if (target && target.setSelectionRange && document.activeElement === target) {
                              target.setSelectionRange(cursor, cursor);
                            }
                          });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setSearchTerm(dealsSearchInput.trim());
                            setSalesPipelineCurrentPage(1);
                          }
                        }}
                        style={{
                          width: '100%',
                          padding: '8px 12px 8px 36px',
                          border: '1px solid #d1d5db',
                          borderRadius: 'var(--r)',
                          fontSize: '14px',
                          background: 'white',
                          color: '#374151'
                        }}
                      />
                    </div>
                    <button
                      onClick={() => {
                        setSearchTerm(dealsSearchInput.trim());
                        setSalesPipelineCurrentPage(1);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 16px',
                        background: 'var(--green-600)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 'var(--r)',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '500',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      <Search size={15} />
                      Search
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => setSalesFilterSidebarOpen(!salesFilterSidebarOpen)}
                      style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', background: salesFilterSidebarOpen ? '#3b82f6' : 'white', color: salesFilterSidebarOpen ? 'white' : '#374151', border: '1px solid #d1d5db', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
                    >
                      <Filter size={16} />
                      Filters
                    </button>
                    <button
                      onClick={handleDealsCSVDownload}
                      disabled={isDownloadingCSV}
                      title="Download Deals CSV"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 16px',
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 'var(--r)',
                        cursor: isDownloadingCSV ? 'not-allowed' : 'pointer',
                        fontSize: '14px',
                        fontWeight: '600',
                        boxShadow: '0 2px 4px rgba(16, 185, 129, 0.25)',
                        transition: 'all 0.2s ease',
                        opacity: isDownloadingCSV ? 0.6 : 1
                      }}
                    >
                      <Download size={16} />
                      {isDownloadingCSV ? 'Downloading...' : 'Download'}
                    </button>
                    <button
                      onClick={() => setPipelineViewMode(pipelineViewMode === 'kanban' ? 'list' : 'kanban')}
                      style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', background: pipelineViewMode === 'kanban' ? '#3b82f6' : '#10b981', color: 'white', border: 'none', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
                    >
                      {pipelineViewMode === 'kanban' ? <List size={16} /> : <Activity size={16} />}
                      {pipelineViewMode === 'kanban' ? 'List View' : 'Kanban View'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Sales Pipeline Filter Sidebar */}
              {salesFilterSidebarOpen && (
                <>
                  <style>{`@keyframes satyuktSpin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
                  <div style={{
                    position: 'absolute',
                    top: '73px',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0, 0, 0, 0.5)',
                    zIndex: 990
                  }} onClick={() => setSalesFilterSidebarOpen(false)} />
                  <div style={{
                    position: 'absolute',
                    top: '73px',
                    left: 0,
                    bottom: 0,
                    width: '320px',
                    maxWidth: '100vw',
                    background: 'white',
                    borderRight: '1px solid var(--border)',
                    zIndex: 995,
                    overflowY: 'auto',
                    boxShadow: '2px 0 8px rgba(0, 0, 0, 0.1)'
                  }}>
                    <div style={{
                      padding: '8px 12px',
                      borderBottom: '1px solid var(--border)',
                      background: 'var(--surface)'
                    }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}>
                        <h3 style={{ margin: 0, color: 'var(--text)', fontSize: '16px', fontWeight: '600' }}>Filters</h3>
                        <button
                          onClick={() => setSalesFilterSidebarOpen(false)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-3)',
                            cursor: 'pointer',
                            padding: '4px'
                          }}
                        >
                          <X size={20} />
                        </button>
                      </div>
                    </div>

                    <div style={{ padding: '8px 12px' }}>
                      {/* Property Selector */}
                      <div style={{ marginBottom: '16px' }}>
                        <select
                          value={currentSalesProperty}
                          onChange={(e) => {
                            const property = e.target.value;
                            setCurrentSalesProperty(property);
                            if (property && !selectedSalesProperties.find(p => p.property === property)) {
                              setSelectedSalesProperties([...selectedSalesProperties, {
                                property,
                                operator: property === 'deal_name' ? 'contains' : (property === 'amount' ? 'equals' : 'is'),
                                value: '',
                                value2: '',
                                fromDate: '',
                                toDate: '',
                                period: '',
                                dateOperator: 'on',
                                searchTerm: '',
                                dropdownOpen: false
                              }]);
                            }
                          }}
                          style={{
                            width: '100%',
                            padding: '8px 12px',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            background: 'var(--surface)',
                            color: 'var(--text)'
                          }}
                        >
                          <option value="">Add Filter Property</option>
                          <option value="deal_owner">Deal Owner</option>
                          <option value="deal_name">Deal Name</option>
                          <option value="amount">Amount</option>
                          <option value="closing_date">Closing Date</option>
                          <option value="deal_type">Deal Type</option>
                          <option value="deal_stage">Deal Stage</option>
                          <option value="created_by">Created By</option>
                          <option value="created_time">Created Time</option>
                          <option value="modified_by">Modified By</option>
                          <option value="modified_time">Modified Time</option>
                          <option value="invoice_received_time">Invoice Received Time</option>
                          <option value="payment_received_time">Payment Received Time</option>
                        </select>
                      </div>

                      {/* Selected Properties */}
                      {selectedSalesProperties.map((prop, index) => (
                        <div key={index} style={{ marginBottom: '24px', position: 'relative' }}>
                          <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '8px'
                          }}>
                            <label style={{ color: 'var(--text)', fontSize: '14px', fontWeight: '500' }}>
                              {prop.property === 'invoice_received_time' ? 'Invoice Received Time' :
                               prop.property === 'payment_received_time' ? 'Payment Received Time' :
                               prop.property.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                            </label>
                            <button
                              onClick={() => {
                                setSelectedSalesProperties(selectedSalesProperties.filter((_, i) => i !== index));
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--text-3)',
                                cursor: 'pointer',
                                padding: '2px',
                                borderRadius: 'var(--r)'
                              }}
                              title="Remove filter"
                            >
                              <X size={16} />
                            </button>
                          </div>

                          {prop.property === 'deal_owner' && (
                            <div style={{ display: 'flex', gap: '12px' }}>
                              <div style={{ minWidth: '80px' }}>
                                <select
                                  value={prop.operator || 'is'}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].operator = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="is">is</option>
                                  <option value="isn't">isn't</option>
                                </select>
                              </div>
                              <div style={{ flex: 1 }}>
                                <div className="filter-property-dropdown-container" data-sales-index={index} style={{ position: 'relative' }}>
                                  <input
                                    type="text"
                                    placeholder="Search users..."
                                    value={prop.searchTerm || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].searchTerm = e.target.value;
                                      updated[index].dropdownOpen = true;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    onFocus={() => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].dropdownOpen = true;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                  {prop.dropdownOpen && (
                                    <div style={{
                                      position: 'absolute',
                                      top: '100%',
                                      left: 0,
                                      right: 0,
                                      background: 'var(--surface)',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                      zIndex: 10,
                                      maxHeight: '200px',
                                      overflowY: 'auto',
                                      marginTop: '4px'
                                    }}>
                                      {getAllAvailableOwners().filter(owner => !prop.searchTerm || owner.toLowerCase().includes(prop.searchTerm.toLowerCase()))
                                        .map(owner => (
                                          <div
                                            key={owner}
                                            onClick={() => {
                                              const updated = [...selectedSalesProperties];
                                              const currentValues = updated[index].value ? updated[index].value.split(',') : [];

                                              if (currentValues.includes(owner)) {
                                                const indexToRemove = currentValues.indexOf(owner);
                                                currentValues.splice(indexToRemove, 1);
                                              } else {
                                                currentValues.push(owner);
                                              }

                                              updated[index].value = currentValues.join(',');
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedSalesProperties(updated);
                                            }}
                                            style={{
                                              padding: '8px 12px',
                                              cursor: 'pointer',
                                              fontSize: '13px',
                                              color: 'var(--text)',
                                              borderBottom: '1px solid var(--border-soft)',
                                              backgroundColor: prop.value && prop.value.includes(owner) ? 'var(--blue-600)15' : 'transparent'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.background = 'var(--gray-100)';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.background = prop.value && prop.value.includes(owner) ? 'var(--blue-600)15' : 'transparent';
                                            }}
                                          >
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                              <span>{owner}</span>
                                              {prop.value && prop.value.includes(owner) && (
                                                <Check size={14} style={{ color: 'var(--blue-600)' }} />
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      {(user?.role?.toLowerCase().trim() === 'operation' || user?.role?.toLowerCase().trim() === 'operations') && (
                                        <div
                                          onClick={() => {
                                            const updated = [...selectedSalesProperties];
                                            updated[index].showCustomInput = true;
                                            updated[index].dropdownOpen = false;
                                            setSelectedSalesProperties(updated);
                                          }}
                                          style={{
                                            padding: '8px 12px',
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            fontWeight: '500',
                                            color: 'var(--green-600)',
                                            borderBottom: 'none'
                                          }}
                                          onMouseEnter={(e) => {
                                            e.currentTarget.style.background = 'var(--green-100)';
                                          }}
                                          onMouseLeave={(e) => {
                                            e.currentTarget.style.background = 'transparent';
                                          }}
                                        >
                                          + Custom Owner
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                                {prop.showCustomInput && (
                                  <div style={{ marginTop: '8px', padding: '10px', background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--r)', position: 'relative', zIndex: 20 }}>
                                    <input
                                      type="text"
                                      value={prop.customValue || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].customValue = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      placeholder="Enter custom owner..."
                                      style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--green-300)', borderRadius: 'var(--r)', fontSize: '13px', background: 'var(--surface)', color: 'var(--text)', marginBottom: '8px', boxSizing: 'border-box' }}
                                      autoFocus
                                    />
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                      <button
                                        onClick={() => {
                                          if (prop.customValue && prop.customValue.trim()) {
                                            const updated = [...selectedSalesProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                            currentValues.push(prop.customValue.trim());
                                            updated[index].value = currentValues.join(',');
                                            updated[index].customValue = '';
                                            updated[index].showCustomInput = false;
                                            setSelectedSalesProperties(updated);
                                          }
                                        }}
                                        style={{ flex: 1, padding: '8px 12px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', fontSize: '13px', cursor: 'pointer', fontWeight: '500' }}
                                      >Apply</button>
                                      <button
                                        onClick={() => {
                                          const updated = [...selectedSalesProperties];
                                          updated[index].customValue = '';
                                          updated[index].showCustomInput = false;
                                          setSelectedSalesProperties(updated);
                                        }}
                                        style={{ flex: 1, padding: '8px 12px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', fontSize: '13px', cursor: 'pointer' }}
                                      >Cancel</button>
                                    </div>
                                  </div>
                                )}
                                {prop.value && (
                                  <div style={{
                                    marginTop: '8px',
                                    fontSize: '12px',
                                    color: 'var(--text-3)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '4px'
                                  }}>
                                    {prop.value.split(',').map((owner, i) => (
                                      <span key={i} style={{
                                        background: 'var(--blue-600)15',
                                        color: 'var(--blue-600)',
                                        padding: '2px 6px',
                                        borderRadius: 'var(--r)',
                                        fontSize: '11px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}>
                                        {owner}
                                        <button
                                          onClick={() => {
                                            const updated = [...selectedSalesProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                            const indexToRemove = currentValues.indexOf(owner);
                                            if (indexToRemove > -1) {
                                              currentValues.splice(indexToRemove, 1);
                                              updated[index].value = currentValues.join(',');
                                              setSelectedSalesProperties(updated);
                                            }
                                          }}
                                          style={{
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--blue-600)',
                                            cursor: 'pointer',
                                            padding: '0',
                                            fontSize: '12px',
                                            lineHeight: '1',
                                            borderRadius: '50%',
                                            width: '14px',
                                            height: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                          }}
                                          title={`Remove ${owner}`}
                                        >
                                          <X size={12} />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Deal Name - Search box with operators */}
                          {prop.property === 'deal_name' && (
                            <div>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <select
                                  value={prop.operator || 'contains'}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].operator = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)',
                                    minWidth: '80px'
                                  }}
                                >
                                  <option value="contains">contains</option>
                                  <option value="equals">equals</option>
                                  <option value="starts_with">starts with</option>
                                </select>
                                <input
                                  type="text"
                                  value={prop.searchTerm || prop.value || ''}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].searchTerm = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  placeholder="Search deal name..."
                                  style={{
                                    flex: 1,
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                />
                              </div>
                              {prop.searchTerm && (
                                <div style={{
                                  marginTop: '8px',
                                  fontSize: '12px',
                                  color: 'var(--text-3)',
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  gap: '4px'
                                }}>
                                  <span style={{
                                    background: 'var(--blue-600)15',
                                    color: 'var(--blue-600)',
                                    padding: '2px 6px',
                                    borderRadius: 'var(--r)',
                                    fontSize: '11px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                  }}>
                                    {prop.searchTerm}
                                    <button
                                      onClick={() => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].value = '';
                                        updated[index].searchTerm = '';
                                        setSelectedSalesProperties(updated);
                                      }}
                                      style={{
                                        background: 'none',
                                        border: 'none',
                                        color: 'var(--blue-600)',
                                        cursor: 'pointer',
                                        padding: '0',
                                        fontSize: '12px',
                                        lineHeight: '1',
                                        borderRadius: '50%',
                                        width: '14px',
                                        height: '14px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                      }}
                                      title={`Remove ${prop.searchTerm}`}
                                    >
                                      <X size={12} />
                                    </button>
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Amount - Number filter with operators */}
                          {prop.property === 'amount' && (
                            <div>
                              <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                                <select
                                  value={prop.operator || 'equals'}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].operator = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    flex: 1,
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="equals">equal to</option>
                                  <option value="greater_than">greater than</option>
                                  <option value="less_than">less than</option>
                                  <option value="between">between</option>
                                </select>
                              </div>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <input
                                  type="number"
                                  placeholder={prop.operator === 'between' ? 'From' : 'Amount'}
                                  value={prop.value || ''}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].value = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    flex: 1,
                                    minWidth: 0,
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                />
                                {prop.operator === 'between' && (
                                  <input
                                    type="number"
                                    placeholder="To"
                                    value={prop.value2 || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].value2 = e.target.value;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    style={{
                                      flex: 1,
                                      minWidth: 0,
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                )}
                              </div>
                            </div>
                          )}

                          {/* Closing Date - Date filter with operators */}
                          {prop.property === 'closing_date' && (
                            <div>
                              <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                                <select
                                  value={prop.dateOperator || 'on'}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].dateOperator = e.target.value;
                                    updated[index].value = '';
                                    updated[index].fromDate = '';
                                    updated[index].toDate = '';
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    flex: 1,
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="on">on</option>
                                  <option value="before">before</option>
                                  <option value="after">after</option>
                                  <option value="between">between</option>
                                  <option value="in_the_last">in the last</option>
                                </select>
                              </div>
                              {['on', 'before', 'after'].includes(prop.dateOperator) && (
                                <input
                                  type="date"
                                  value={prop.value || ''}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].value = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                />
                              )}
                              {prop.dateOperator === 'between' && (
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-3)' }}>From</label>
                                    <input
                                      type="date"
                                      value={prop.fromDate || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].fromDate = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        border: '1px solid var(--border)',
                                        borderRadius: 'var(--r)',
                                        fontSize: '13px',
                                        background: 'var(--surface)',
                                        color: 'var(--text)'
                                      }}
                                    />
                                  </div>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-3)' }}>To</label>
                                    <input
                                      type="date"
                                      value={prop.toDate || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].toDate = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        border: '1px solid var(--border)',
                                        borderRadius: 'var(--r)',
                                        fontSize: '13px',
                                        background: 'var(--surface)',
                                        color: 'var(--text)'
                                      }}
                                    />
                                  </div>
                                </div>
                              )}
                              {prop.dateOperator === 'in_the_last' && (
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <select
                                    value={prop.period || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].period = e.target.value;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    style={{
                                      flex: 1,
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  >
                                    <option value="">Select period</option>
                                    <option value="day">Day</option>
                                    <option value="week">Week</option>
                                    <option value="month">Month</option>
                                  </select>
                                  <input
                                    type="number"
                                    value={prop.count || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].count = e.target.value;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    placeholder="Count"
                                    min="1"
                                    style={{
                                      width: '80px',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                </div>
                              )}

                            </div>
                          )}

                          {/* Deal Type - Dropdown with is/isn't */}
                          {prop.property === 'deal_type' && (
                            <div style={{ display: 'flex', gap: '12px' }}>
                              <div style={{ minWidth: '80px' }}>
                                <select
                                  value={prop.operator || 'is'}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].operator = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="is">is</option>
                                  <option value="is not">is not</option>
                                </select>
                              </div>
                              <div style={{ flex: 1 }}>
                                <div className="filter-property-dropdown-container" data-sales-index={index} style={{ position: 'relative' }}>
                                  <input
                                    type="text"
                                    placeholder="Search deal types..."
                                    value={prop.searchTerm || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].searchTerm = e.target.value;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    onFocus={() => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].dropdownOpen = true;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                  {prop.dropdownOpen && (
                                    <div style={{
                                      position: 'absolute',
                                      top: '100%',
                                      left: 0,
                                      right: 0,
                                      background: 'var(--surface)',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                      zIndex: 10,
                                      maxHeight: '200px',
                                      overflowY: 'auto',
                                      marginTop: '4px'
                                    }}>
                                      {(predefinedDealTypes || ['Trial', 'Starter', 'Growth', 'Enterprises']).filter(type => !prop.searchTerm || type.toLowerCase().includes(prop.searchTerm.toLowerCase()))
                                        .map(type => (
                                          <div
                                            key={type}
                                            onClick={() => {
                                              const updated = [...selectedSalesProperties];
                                              const currentValues = updated[index].value ? updated[index].value.split(',') : [];

                                              if (currentValues.includes(type)) {
                                                const indexToRemove = currentValues.indexOf(type);
                                                currentValues.splice(indexToRemove, 1);
                                              } else {
                                                currentValues.push(type);
                                              }

                                              updated[index].value = currentValues.join(',');
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedSalesProperties(updated);
                                            }}
                                            style={{
                                              padding: '8px 12px',
                                              cursor: 'pointer',
                                              fontSize: '13px',
                                              color: 'var(--text)',
                                              borderBottom: '1px solid var(--border-soft)',
                                              backgroundColor: prop.value && prop.value.includes(type) ? 'var(--blue-600)15' : 'transparent'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.background = 'var(--gray-100)';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.background = prop.value && prop.value.includes(type) ? 'var(--blue-600)15' : 'transparent';
                                            }}
                                          >
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                              <span>{type}</span>
                                              {prop.value && prop.value.includes(type) && (
                                                <Check size={14} style={{ color: 'var(--blue-600)' }} />
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      {(user?.role?.toLowerCase().trim() === 'operation' || user?.role?.toLowerCase().trim() === 'operations') && (
                                        <div
                                          onClick={() => {
                                            const updated = [...selectedSalesProperties];
                                            updated[index].showCustomInput = true;
                                            updated[index].dropdownOpen = false;
                                            setSelectedSalesProperties(updated);
                                          }}
                                          style={{
                                            padding: '8px 12px',
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            fontWeight: '500',
                                            color: 'var(--green-600)',
                                            borderBottom: 'none'
                                          }}
                                          onMouseEnter={(e) => {
                                            e.currentTarget.style.background = 'var(--green-100)';
                                          }}
                                          onMouseLeave={(e) => {
                                            e.currentTarget.style.background = 'transparent';
                                          }}
                                        >
                                          + Custom Type
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                                {prop.showCustomInput && (
                                  <div style={{ marginTop: '8px', padding: '10px', background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--r)', position: 'relative', zIndex: 20 }}>
                                    <input
                                      type="text"
                                      value={prop.customValue || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].customValue = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      placeholder="Enter custom deal type..."
                                      style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--green-300)', borderRadius: 'var(--r)', fontSize: '13px', background: 'var(--surface)', color: 'var(--text)', marginBottom: '8px', boxSizing: 'border-box' }}
                                      autoFocus
                                    />
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                      <button
                                        onClick={() => {
                                          if (prop.customValue && prop.customValue.trim()) {
                                            const updated = [...selectedSalesProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                            currentValues.push(prop.customValue.trim());
                                            updated[index].value = currentValues.join(',');
                                            updated[index].customValue = '';
                                            updated[index].showCustomInput = false;
                                            setSelectedSalesProperties(updated);
                                          }
                                        }}
                                        style={{ flex: 1, padding: '8px 12px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', fontSize: '13px', cursor: 'pointer', fontWeight: '500' }}
                                      >Apply</button>
                                      <button
                                        onClick={() => {
                                          const updated = [...selectedSalesProperties];
                                          updated[index].customValue = '';
                                          updated[index].showCustomInput = false;
                                          setSelectedSalesProperties(updated);
                                        }}
                                        style={{ flex: 1, padding: '8px 12px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', fontSize: '13px', cursor: 'pointer' }}
                                      >Cancel</button>
                                    </div>
                                  </div>
                                )}
                                {prop.value && (
                                  <div style={{
                                    marginTop: '8px',
                                    fontSize: '12px',
                                    color: 'var(--text-3)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '4px'
                                  }}>
                                    {prop.value.split(',').map((type, i) => (
                                      <span key={i} style={{
                                        background: 'var(--blue-600)15',
                                        color: 'var(--blue-600)',
                                        padding: '2px 6px',
                                        borderRadius: 'var(--r)',
                                        fontSize: '11px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}>
                                        {type}
                                        <button
                                          onClick={() => {
                                            const updated = [...selectedSalesProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                            const indexToRemove = currentValues.indexOf(type);
                                            if (indexToRemove > -1) {
                                              currentValues.splice(indexToRemove, 1);
                                              updated[index].value = currentValues.join(',');
                                              setSelectedSalesProperties(updated);
                                            }
                                          }}
                                          style={{
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--blue-600)',
                                            cursor: 'pointer',
                                            padding: '0',
                                            fontSize: '12px',
                                            lineHeight: '1',
                                            borderRadius: '50%',
                                            width: '14px',
                                            height: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                          }}
                                          title={`Remove ${type}`}
                                        >
                                          <X size={12} />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Deal Stage - Dropdown with is/isn't */}
                          {prop.property === 'deal_stage' && (
                            <div style={{ display: 'flex', gap: '12px' }}>
                              <div style={{ minWidth: '80px' }}>
                                <select
                                  value={prop.operator || 'is'}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].operator = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="is">is</option>
                                  <option value="is not">is not</option>
                                </select>
                              </div>
                              <div style={{ flex: 1 }}>
                                <div className="filter-property-dropdown-container" data-sales-index={index} style={{ position: 'relative' }}>
                                  <input
                                    type="text"
                                    placeholder="Search deal stages..."
                                    value={prop.searchTerm || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].searchTerm = e.target.value;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    onFocus={() => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].dropdownOpen = true;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                  {prop.dropdownOpen && (
                                    <div style={{
                                      position: 'absolute',
                                      top: '100%',
                                      left: 0,
                                      right: 0,
                                      background: 'var(--surface)',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                      zIndex: 10,
                                      maxHeight: '200px',
                                      overflowY: 'auto',
                                      marginTop: '4px'
                                    }}>
                                      {(predefinedDealStages).filter(stage => !prop.searchTerm || stage.toLowerCase().includes(prop.searchTerm.toLowerCase()))
                                        .map(stage => (
                                          <div
                                            key={stage}
                                            onClick={() => {
                                              const updated = [...selectedSalesProperties];
                                              const currentValues = updated[index].value ? updated[index].value.split(',') : [];

                                              if (currentValues.includes(stage)) {
                                                const indexToRemove = currentValues.indexOf(stage);
                                                currentValues.splice(indexToRemove, 1);
                                              } else {
                                                currentValues.push(stage);
                                              }

                                              updated[index].value = currentValues.join(',');
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedSalesProperties(updated);
                                            }}
                                            style={{
                                              padding: '8px 12px',
                                              cursor: 'pointer',
                                              fontSize: '13px',
                                              color: 'var(--text)',
                                              borderBottom: '1px solid var(--border-soft)',
                                              backgroundColor: prop.value && prop.value.includes(stage) ? 'var(--blue-600)15' : 'transparent'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.background = 'var(--gray-100)';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.background = prop.value && prop.value.includes(stage) ? 'var(--blue-600)15' : 'transparent';
                                            }}
                                          >
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                              <span>{stage}</span>
                                              {prop.value && prop.value.includes(stage) && (
                                                <Check size={14} style={{ color: 'var(--blue-600)' }} />
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      {(user?.role?.toLowerCase().trim() === 'operation' ||
                                        user?.role?.toLowerCase().trim() === 'operations') && (
                                          <div
                                            onClick={() => {
                                              const updated = [...selectedSalesProperties];
                                              updated[index].showCustomInput = true;
                                              updated[index].dropdownOpen = false;
                                              setSelectedSalesProperties(updated);
                                            }}
                                            style={{
                                              padding: '8px 12px',
                                              cursor: 'pointer',
                                              fontSize: '13px',
                                              fontWeight: '500',
                                              color: 'var(--green-600)',
                                              borderBottom: 'none'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.background = 'var(--green-100)';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.background = 'transparent';
                                            }}
                                          >
                                            + Custom Stage
                                          </div>
                                        )}
                                    </div>
                                  )}
                                </div>
                                {prop.showCustomInput && (
                                  <div style={{ marginTop: '8px', padding: '10px', background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--r)', position: 'relative', zIndex: 20 }}>
                                    <input
                                      type="text"
                                      value={prop.customValue || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].customValue = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      placeholder="Enter custom deal stage..."
                                      style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--green-300)', borderRadius: 'var(--r)', fontSize: '13px', background: 'var(--surface)', color: 'var(--text)', marginBottom: '8px', boxSizing: 'border-box' }}
                                      autoFocus
                                    />
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                      <button
                                        onClick={() => {
                                          if (prop.customValue && prop.customValue.trim()) {
                                            const updated = [...selectedSalesProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                            currentValues.push(prop.customValue.trim());
                                            updated[index].value = currentValues.join(',');
                                            updated[index].customValue = '';
                                            updated[index].showCustomInput = false;
                                            setSelectedSalesProperties(updated);
                                          }
                                        }}
                                        style={{ flex: 1, padding: '8px 12px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', fontSize: '13px', cursor: 'pointer', fontWeight: '500' }}
                                      >Apply</button>
                                      <button
                                        onClick={() => {
                                          const updated = [...selectedSalesProperties];
                                          updated[index].customValue = '';
                                          updated[index].showCustomInput = false;
                                          setSelectedSalesProperties(updated);
                                        }}
                                        style={{ flex: 1, padding: '8px 12px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', fontSize: '13px', cursor: 'pointer' }}
                                      >Cancel</button>
                                    </div>
                                  </div>
                                )}
                                {prop.value && (
                                  <div style={{
                                    marginTop: '8px',
                                    fontSize: '12px',
                                    color: 'var(--text-3)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '4px'
                                  }}>
                                    {prop.value.split(',').map((stage, i) => (
                                      <span key={i} style={{
                                        background: 'var(--blue-600)15',
                                        color: 'var(--blue-600)',
                                        padding: '2px 6px',
                                        borderRadius: 'var(--r)',
                                        fontSize: '11px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}>
                                        {stage}
                                        <button
                                          onClick={() => {
                                            const updated = [...selectedSalesProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                            const indexToRemove = currentValues.indexOf(stage);
                                            if (indexToRemove > -1) {
                                              currentValues.splice(indexToRemove, 1);
                                              updated[index].value = currentValues.join(',');
                                              setSelectedSalesProperties(updated);
                                            }
                                          }}
                                          style={{
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--blue-600)',
                                            cursor: 'pointer',
                                            padding: '0',
                                            fontSize: '12px',
                                            lineHeight: '1',
                                            borderRadius: '50%',
                                            width: '14px',
                                            height: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                          }}
                                          title={`Remove ${stage}`}
                                        >
                                          <X size={12} />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Created By - User dropdown with is/isn't */}
                          {prop.property === 'created_by' && (
                            <div style={{ display: 'flex', gap: '12px' }}>
                              <div style={{ minWidth: '80px' }}>
                                <select
                                  value={prop.operator || 'is'}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].operator = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="is">is</option>
                                  <option value="isn't">isn't</option>
                                </select>
                              </div>
                              <div style={{ flex: 1 }}>
                                <div className="filter-property-dropdown-container" data-sales-index={index} style={{ position: 'relative' }}>
                                  <input
                                    type="text"
                                    placeholder="Search users..."
                                    value={prop.searchTerm || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].searchTerm = e.target.value;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    onFocus={() => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].dropdownOpen = true;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                  {prop.dropdownOpen && (
                                    <div style={{
                                      position: 'absolute',
                                      top: '100%',
                                      left: 0,
                                      right: 0,
                                      background: 'var(--surface)',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                      zIndex: 10,
                                      maxHeight: '200px',
                                      overflowY: 'auto',
                                      marginTop: '4px'
                                    }}>
                                      {getContactOwnerOptions().filter(owner => !prop.searchTerm || owner.toLowerCase().includes(prop.searchTerm.toLowerCase()))
                                        .map(owner => (
                                          <div
                                            key={owner}
                                            onClick={() => {
                                              const updated = [...selectedSalesProperties];
                                              const currentValues = updated[index].value ? updated[index].value.split(',') : [];

                                              if (currentValues.includes(owner)) {
                                                const indexToRemove = currentValues.indexOf(owner);
                                                currentValues.splice(indexToRemove, 1);
                                              } else {
                                                currentValues.push(owner);
                                              }

                                              updated[index].value = currentValues.join(',');
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedSalesProperties(updated);
                                            }}
                                            style={{
                                              padding: '8px 12px',
                                              cursor: 'pointer',
                                              fontSize: '13px',
                                              color: 'var(--text)',
                                              borderBottom: '1px solid var(--border-soft)',
                                              backgroundColor: prop.value && prop.value.includes(owner) ? 'var(--blue-600)15' : 'transparent'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.background = 'var(--gray-100)';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.background = prop.value && prop.value.includes(owner) ? 'var(--blue-600)15' : 'transparent';
                                            }}
                                          >
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                              <span>{owner}</span>
                                              {prop.value && prop.value.includes(owner) && (
                                                <Check size={14} style={{ color: 'var(--blue-600)' }} />
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      <div
                                        onClick={() => {
                                          if (user?.role?.toLowerCase().trim() !== 'operation' && user?.role?.toLowerCase().trim() !== 'operations') return;
                                          const updated = [...selectedSalesProperties];
                                          updated[index].showCustomInput = true;
                                          updated[index].dropdownOpen = false;
                                          setSelectedSalesProperties(updated);
                                        }}
                                        style={{
                                          padding: '8px 12px',
                                          cursor: 'pointer',
                                          fontSize: '13px',
                                          fontWeight: '500',
                                          color: 'var(--green-600)',
                                          borderBottom: 'none'
                                        }}
                                        onMouseEnter={(e) => {
                                          e.currentTarget.style.background = 'var(--green-100)';
                                        }}
                                        onMouseLeave={(e) => {
                                          e.currentTarget.style.background = 'transparent';
                                        }}
                                      >
                                        + Custom User
                                      </div>
                                    </div>
                                  )}
                                </div>
                                {prop.showCustomInput && (
                                  <div style={{ marginTop: '8px', padding: '10px', background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--r)', position: 'relative', zIndex: 20 }}>
                                    <input
                                      type="text"
                                      value={prop.customValue || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].customValue = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      placeholder="Enter custom user..."
                                      style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--green-300)', borderRadius: 'var(--r)', fontSize: '13px', background: 'var(--surface)', color: 'var(--text)', marginBottom: '8px', boxSizing: 'border-box' }}
                                      autoFocus
                                    />
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                      <button
                                        onClick={() => {
                                          if (prop.customValue && prop.customValue.trim()) {
                                            const updated = [...selectedSalesProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                            currentValues.push(prop.customValue.trim());
                                            updated[index].value = currentValues.join(',');
                                            updated[index].customValue = '';
                                            updated[index].showCustomInput = false;
                                            setSelectedSalesProperties(updated);
                                          }
                                        }}
                                        style={{ flex: 1, padding: '8px 12px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', fontSize: '13px', cursor: 'pointer', fontWeight: '500' }}
                                      >Apply</button>
                                      <button
                                        onClick={() => {
                                          const updated = [...selectedSalesProperties];
                                          updated[index].customValue = '';
                                          updated[index].showCustomInput = false;
                                          setSelectedSalesProperties(updated);
                                        }}
                                        style={{ flex: 1, padding: '8px 12px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', fontSize: '13px', cursor: 'pointer' }}
                                      >Cancel</button>
                                    </div>
                                  </div>
                                )}
                                {prop.value && (
                                  <div style={{
                                    marginTop: '8px',
                                    fontSize: '12px',
                                    color: 'var(--text-3)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '4px'
                                  }}>
                                    {prop.value.split(',').map((owner, i) => (
                                      <span key={i} style={{
                                        background: 'var(--blue-600)15',
                                        color: 'var(--blue-600)',
                                        padding: '2px 6px',
                                        borderRadius: 'var(--r)',
                                        fontSize: '11px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}>
                                        {owner}
                                        <button
                                          onClick={() => {
                                            const updated = [...selectedSalesProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                            const indexToRemove = currentValues.indexOf(owner);
                                            if (indexToRemove > -1) {
                                              currentValues.splice(indexToRemove, 1);
                                              updated[index].value = currentValues.join(',');
                                              setSelectedSalesProperties(updated);
                                            }
                                          }}
                                          style={{
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--blue-600)',
                                            cursor: 'pointer',
                                            padding: '0',
                                            fontSize: '12px',
                                            lineHeight: '1',
                                            borderRadius: '50%',
                                            width: '14px',
                                            height: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                          }}
                                          title={`Remove ${owner}`}
                                        >
                                          <X size={12} />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Created Time - Date filter with operators */}
                          {prop.property === 'created_time' && (
                            <div>
                              <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                                <select
                                  value={prop.dateOperator || 'on'}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].dateOperator = e.target.value;
                                    updated[index].value = '';
                                    updated[index].fromDate = '';
                                    updated[index].toDate = '';
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    flex: 1,
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="on">on</option>
                                  <option value="before">before</option>
                                  <option value="after">after</option>
                                  <option value="between">between</option>
                                  <option value="in_the_last">in the last</option>
                                </select>
                              </div>
                              {['on', 'before', 'after'].includes(prop.dateOperator) && (
                                <input
                                  type="date"
                                  value={prop.value || ''}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].value = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                />
                              )}
                              {prop.dateOperator === 'between' && (
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-3)' }}>From</label>
                                    <input
                                      type="date"
                                      value={prop.fromDate || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].fromDate = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        border: '1px solid var(--border)',
                                        borderRadius: 'var(--r)',
                                        fontSize: '13px',
                                        background: 'var(--surface)',
                                        color: 'var(--text)'
                                      }}
                                    />
                                  </div>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-3)' }}>To</label>
                                    <input
                                      type="date"
                                      value={prop.toDate || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].toDate = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        border: '1px solid var(--border)',
                                        borderRadius: 'var(--r)',
                                        fontSize: '13px',
                                        background: 'var(--surface)',
                                        color: 'var(--text)'
                                      }}
                                    />
                                  </div>
                                </div>
                              )}
                              {prop.dateOperator === 'in_the_last' && (
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <select
                                    value={prop.period || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].period = e.target.value;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    style={{
                                      flex: 1,
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  >
                                    <option value="">Select period</option>
                                    <option value="day">Day</option>
                                    <option value="week">Week</option>
                                    <option value="month">Month</option>
                                  </select>
                                  <input
                                    type="number"
                                    value={prop.count || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].count = e.target.value;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    placeholder="Count"
                                    min="1"
                                    style={{
                                      width: '80px',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {/* Modified By - User dropdown with is/isn't */}
                          {prop.property === 'modified_by' && (
                            <div style={{ display: 'flex', gap: '12px' }}>
                              <div style={{ minWidth: '80px' }}>
                                <select
                                  value={prop.operator || 'is'}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].operator = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="is">is</option>
                                  <option value="isn't">isn't</option>
                                </select>
                              </div>
                              <div style={{ flex: 1 }}>
                                <div className="filter-property-dropdown-container" data-sales-index={index} style={{ position: 'relative' }}>
                                  <input
                                    type="text"
                                    placeholder="Search users..."
                                    value={prop.searchTerm || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].searchTerm = e.target.value;
                                      updated[index].dropdownOpen = true;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    onFocus={() => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].dropdownOpen = true;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    onClick={() => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].dropdownOpen = true;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                  {prop.dropdownOpen && (
                                    <div style={{
                                      position: 'absolute',
                                      top: '100%',
                                      left: 0,
                                      right: 0,
                                      background: 'var(--surface)',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                      zIndex: 10,
                                      maxHeight: '200px',
                                      overflowY: 'auto',
                                      marginTop: '4px'
                                    }}>
                                      {getContactOwnerOptions().filter(owner => !prop.searchTerm || owner.toLowerCase().includes(prop.searchTerm.toLowerCase()))
                                        .map(owner => (
                                          <div
                                            key={owner}
                                            onMouseDown={(e) => {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              const updated = [...selectedSalesProperties];
                                              const currentValues = updated[index].value ? updated[index].value.split(',') : [];

                                              if (currentValues.includes(owner)) {
                                                const indexToRemove = currentValues.indexOf(owner);
                                                currentValues.splice(indexToRemove, 1);
                                              } else {
                                                currentValues.push(owner);
                                              }

                                              updated[index].value = currentValues.join(',');
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedSalesProperties(updated);
                                            }}
                                            style={{
                                              padding: '8px 12px',
                                              cursor: 'pointer',
                                              fontSize: '13px',
                                              color: 'var(--text)',
                                              borderBottom: '1px solid var(--border-soft)',
                                              backgroundColor: prop.value && prop.value.includes(owner) ? 'var(--blue-600)15' : 'transparent'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.background = 'var(--gray-100)';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.background = prop.value && prop.value.includes(owner) ? 'var(--blue-600)15' : 'transparent';
                                            }}
                                          >
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                              <span>{owner}</span>
                                              {prop.value && prop.value.includes(owner) && (
                                                <Check size={14} style={{ color: 'var(--blue-600)' }} />
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      <div
                                        onClick={() => {
                                          if (user?.role?.toLowerCase().trim() !== 'operation' && user?.role?.toLowerCase().trim() !== 'operations') return;
                                          const updated = [...selectedSalesProperties];
                                          updated[index].showCustomInput = true;
                                          updated[index].dropdownOpen = false;
                                          setSelectedSalesProperties(updated);
                                        }}
                                        style={{
                                          padding: '8px 12px',
                                          cursor: 'pointer',
                                          fontSize: '13px',
                                          fontWeight: '500',
                                          color: 'var(--green-600)',
                                          borderBottom: 'none'
                                        }}
                                        onMouseEnter={(e) => {
                                          e.currentTarget.style.background = 'var(--green-100)';
                                        }}
                                        onMouseLeave={(e) => {
                                          e.currentTarget.style.background = 'transparent';
                                        }}
                                      >
                                        + Custom User
                                      </div>
                                    </div>
                                  )}
                                </div>
                                {prop.showCustomInput && (
                                  <div style={{ marginTop: '8px', padding: '10px', background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--r)', position: 'relative', zIndex: 20 }}>
                                    <input
                                      type="text"
                                      value={prop.customValue || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].customValue = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      placeholder="Enter custom user..."
                                      style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--green-300)', borderRadius: 'var(--r)', fontSize: '13px', background: 'var(--surface)', color: 'var(--text)', marginBottom: '8px', boxSizing: 'border-box' }}
                                      autoFocus
                                    />
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                      <button
                                        onClick={() => {
                                          if (prop.customValue && prop.customValue.trim()) {
                                            const updated = [...selectedSalesProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                            currentValues.push(prop.customValue.trim());
                                            updated[index].value = currentValues.join(',');
                                            updated[index].customValue = '';
                                            updated[index].showCustomInput = false;
                                            setSelectedSalesProperties(updated);
                                          }
                                        }}
                                        style={{ flex: 1, padding: '8px 12px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', fontSize: '13px', cursor: 'pointer', fontWeight: '500' }}
                                      >Apply</button>
                                      <button
                                        onClick={() => {
                                          const updated = [...selectedSalesProperties];
                                          updated[index].customValue = '';
                                          updated[index].showCustomInput = false;
                                          setSelectedSalesProperties(updated);
                                        }}
                                        style={{ flex: 1, padding: '8px 12px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', fontSize: '13px', cursor: 'pointer' }}
                                      >Cancel</button>
                                    </div>
                                  </div>
                                )}
                                {prop.value && (
                                  <div style={{
                                    marginTop: '8px',
                                    fontSize: '12px',
                                    color: 'var(--text-3)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '4px'
                                  }}>
                                    {prop.value.split(',').map((owner, i) => (
                                      <span key={i} style={{
                                        background: 'var(--blue-600)15',
                                        color: 'var(--blue-600)',
                                        padding: '2px 6px',
                                        borderRadius: 'var(--r)',
                                        fontSize: '11px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}>
                                        {owner}
                                        <button
                                          onClick={() => {
                                            const updated = [...selectedSalesProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                            const indexToRemove = currentValues.indexOf(owner);
                                            if (indexToRemove > -1) {
                                              currentValues.splice(indexToRemove, 1);
                                              updated[index].value = currentValues.join(',');
                                              setSelectedSalesProperties(updated);
                                            }
                                          }}
                                          style={{
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--blue-600)',
                                            cursor: 'pointer',
                                            padding: '0',
                                            fontSize: '12px',
                                            lineHeight: '1',
                                            borderRadius: '50%',
                                            width: '14px',
                                            height: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                          }}
                                          title={`Remove ${owner}`}
                                        >
                                          <X size={12} />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Modified Time - Date filter with operators */}
                          {prop.property === 'modified_time' && (
                            <div>
                              <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                                <select
                                  value={prop.dateOperator || 'on'}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].dateOperator = e.target.value;
                                    updated[index].value = '';
                                    updated[index].fromDate = '';
                                    updated[index].toDate = '';
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    flex: 1,
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="on">on</option>
                                  <option value="before">before</option>
                                  <option value="after">after</option>
                                  <option value="between">between</option>
                                  <option value="in_the_last">in the last</option>
                                </select>
                              </div>
                              {['on', 'before', 'after'].includes(prop.dateOperator) && (
                                <input
                                  type="date"
                                  value={prop.value || ''}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].value = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                />
                              )}
                              {prop.dateOperator === 'between' && (
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <div style={{ flex: 1 }}>
                                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-3)' }}>From</label>
                                    <input
                                      type="date"
                                      value={prop.fromDate || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].fromDate = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        border: '1px solid var(--border)',
                                        borderRadius: 'var(--r)',
                                        fontSize: '13px',
                                        background: 'var(--surface)',
                                        color: 'var(--text)'
                                      }}
                                    />
                                  </div>
                                  <div style={{ flex: 1 }}>
                                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-3)' }}>To</label>
                                    <input
                                      type="date"
                                      value={prop.toDate || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].toDate = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        border: '1px solid var(--border)',
                                        borderRadius: 'var(--r)',
                                        fontSize: '13px',
                                        background: 'var(--surface)',
                                        color: 'var(--text)'
                                      }}
                                    />
                                  </div>
                                </div>
                              )}
                              {prop.dateOperator === 'in_the_last' && (
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <select
                                    value={prop.period || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].period = e.target.value;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    style={{
                                      flex: 1,
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  >
                                    <option value="">Select period</option>
                                    <option value="day">Day</option>
                                    <option value="week">Week</option>
                                    <option value="month">Month</option>
                                  </select>
                                  <input
                                    type="number"
                                    value={prop.count || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedSalesProperties];
                                      updated[index].count = e.target.value;
                                      setSelectedSalesProperties(updated);
                                    }}
                                    placeholder="Count"
                                    min="1"
                                    style={{
                                      width: '80px',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {/* Invoice Received Time & Payment Received Time */}
                          {(prop.property === 'invoice_received_time' || prop.property === 'payment_received_time') && (
                            <div>
                              <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                                <select
                                  value={prop.dateOperator || 'on'}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].dateOperator = e.target.value;
                                    updated[index].value = '';
                                    updated[index].fromDate = '';
                                    updated[index].toDate = '';
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    flex: 1,
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="on">On</option>
                                  <option value="before">Before</option>
                                  <option value="after">After</option>
                                  <option value="between">Between</option>
                                  <option value="in_last_30_days">In Last 30 Days</option>
                                  <option value="in_last_2_weeks">In Last 2 Weeks</option>
                                  <option value="in_last_6_months">In Last 6 Months</option>
                                </select>
                              </div>
                              {['on', 'before', 'after'].includes(prop.dateOperator || 'on') && (
                                <input
                                  type="date"
                                  value={prop.value || ''}
                                  onChange={(e) => {
                                    const updated = [...selectedSalesProperties];
                                    updated[index].value = e.target.value;
                                    setSelectedSalesProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                />
                              )}
                              {prop.dateOperator === 'between' && (
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-3)' }}>From</label>
                                    <input
                                      type="date"
                                      value={prop.fromDate || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].fromDate = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        border: '1px solid var(--border)',
                                        borderRadius: 'var(--r)',
                                        fontSize: '13px',
                                        background: 'var(--surface)',
                                        color: 'var(--text)'
                                      }}
                                    />
                                  </div>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-3)' }}>To</label>
                                    <input
                                      type="date"
                                      value={prop.toDate || ''}
                                      onChange={(e) => {
                                        const updated = [...selectedSalesProperties];
                                        updated[index].toDate = e.target.value;
                                        setSelectedSalesProperties(updated);
                                      }}
                                      style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        border: '1px solid var(--border)',
                                        borderRadius: 'var(--r)',
                                        fontSize: '13px',
                                        background: 'var(--surface)',
                                        color: 'var(--text)'
                                      }}
                                    />
                                  </div>
                                </div>
                              )}
                              {['in_last_30_days', 'in_last_2_weeks', 'in_last_6_months'].includes(prop.dateOperator) && (
                                <div style={{
                                  padding: '8px 12px',
                                  background: 'rgba(59, 130, 246, 0.08)',
                                  border: '1px solid rgba(59, 130, 246, 0.25)',
                                  borderRadius: 'var(--r)',
                                  fontSize: '12px',
                                  color: '#1d4ed8',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px'
                                }}>
                                  <span>Relative period: <strong>{prop.dateOperator === 'in_last_30_days' ? 'Last 30 Days' : prop.dateOperator === 'in_last_2_weeks' ? 'Last 2 Weeks' : 'Last 6 Months'}</strong></span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}

                      {/* Action Buttons */}
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => {
                            resetSalesFilters();
                          }}
                          style={{
                            flex: 1,
                            padding: '8px 16px',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            background: 'var(--surface)',
                            color: 'var(--text)',
                            cursor: 'pointer',
                            fontSize: '13px'
                          }}
                        >
                          Clear Filters
                        </button>
                        <button
                          disabled={isApplyingSalesFilters || salesFiltersSuccess}
                          onClick={() => {
                            applySalesFilters();
                          }}
                          style={{
                            flex: 1,
                            padding: '8px 16px',
                            border: salesFiltersSuccess ? '1px solid #10b981' : '1px solid var(--blue-600)',
                            borderRadius: 'var(--r)',
                            background: salesFiltersSuccess ? '#10b981' : isApplyingSalesFilters ? '#2563eb' : 'var(--blue-600)',
                            color: 'white',
                            cursor: (isApplyingSalesFilters || salesFiltersSuccess) ? 'not-allowed' : 'pointer',
                            fontSize: '13px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            opacity: isApplyingSalesFilters ? 0.85 : 1,
                            transition: 'all 0.2s ease'
                          }}
                        >
                          {salesFiltersSuccess ? (
                            <>
                              <Check size={14} /> Applied!
                            </>
                          ) : isApplyingSalesFilters ? (
                            <>
                              <div style={{
                                width: '13px',
                                height: '13px',
                                border: '2px solid rgba(255,255,255,0.4)',
                                borderTopColor: '#ffffff',
                                borderRadius: '50%',
                                animation: 'satyuktSpin 0.7s linear infinite'
                              }} />
                              Applying...
                            </>
                          ) : (
                            'Apply Filters'
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Filter Applied Indicator */}
              {salesFiltersApplied && !isSearching && (
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '16px',
                  padding: '12px 16px',
                  background: 'var(--blue-600)15',
                  border: '1px solid var(--blue-600)30',
                  borderRadius: 'var(--r)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Filter size={14} style={{ color: 'var(--blue-600)' }} />
                    <span style={{ color: 'var(--text)', fontSize: '13px', fontWeight: '500' }}>
                      Filter Applied
                    </span>
                    <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>
                      ({Object.values(filteredKanbanDeals).flat().length} records found)
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      resetSalesFilters();
                    }}
                    style={{
                      background: 'none',
                      border: '1px solid var(--blue-600)',
                      borderRadius: 'var(--r)',
                      padding: '4px 8px',
                      color: 'var(--blue-600)',
                      cursor: 'pointer',
                      fontSize: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <X size={12} />
                    Clear Filter
                  </button>
                </div>
              )}

              {/* Content Area */}
              <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                {/* List View */}
                {pipelineViewMode === 'list' && (
                  <div style={{ flex: 1, overflow: 'auto', padding: '20px', background: '#f5f5f5' }}>
                    {/* Summary Section */}
                    <div style={{ background: 'white', borderRadius: '8px', border: '1px solid #e0e0e0', marginBottom: '16px', padding: '12px 16px', display: 'flex', gap: '24px', alignItems: 'center', fontSize: '13px', color: '#4b5563' }}>
                      <span style={{ whiteSpace: 'nowrap' }}>
                        Total{' '}
                        <span style={{ color: '#9ca3af', margin: '0 4px' }}>•</span>{' '}
                        <strong style={{ color: '#111827', fontWeight: 600 }}>{dealMetrics.total}</strong>
                      </span>
                      <span style={{ whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Activity size={14} style={{ color: '#3b82f6' }} />
                        Open{' '}
                        <span style={{ color: '#9ca3af', margin: '0 4px' }}>•</span>{' '}
                        <strong style={{ color: '#111827', fontWeight: 600 }}>{dealMetrics.open}</strong>
                      </span>
                      <span style={{ whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <ThumbsUp size={14} style={{ color: '#10b981' }} />
                        Won{' '}
                        <span style={{ color: '#9ca3af', margin: '0 4px' }}>•</span>{' '}
                        <strong style={{ color: '#111827', fontWeight: 600 }}>{dealMetrics.positive}</strong>
                      </span>
                      <span style={{ whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <ThumbsDown size={14} style={{ color: '#ef4444' }} />
                        Lost{' '}
                        <span style={{ color: '#9ca3af', margin: '0 4px' }}>•</span>{' '}
                        <strong style={{ color: '#111827', fontWeight: 600 }}>{dealMetrics.negative}</strong>
                      </span>
                      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '13px', color: '#6b7280' }}>Records per page</span>
                        <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                          <select
                            id="sales-pipeline-per-page"
                            name="sales-pipeline-per-page"
                            value={isLast50Mode && salesPipelineItemsPerPage === 50 ? 'last50' : salesPipelineItemsPerPage}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === 'last50') {
                                setIsLast50Mode(true);
                                setSalesPipelineItemsPerPage(50);
                                const total = (sortedKanbanDealsList && sortedKanbanDealsList.length) || (dealMetrics && dealMetrics.total) || 50;
                                const lastPage = Math.max(Math.ceil(total / 50), 1);
                                setSalesPipelineCurrentPage(lastPage);
                              } else {
                                setIsLast50Mode(false);
                                setSalesPipelineItemsPerPage(Number(val));
                                setSalesPipelineCurrentPage(1);
                              }
                            }}
                            style={{
                              appearance: 'none',
                              WebkitAppearance: 'none',
                              padding: '6px 32px 6px 14px',
                              borderRadius: '20px',
                              border: '1px solid #d1d5db',
                              background: '#fff',
                              fontSize: '13px',
                              color: '#374151',
                              cursor: 'pointer',
                              minWidth: '56px',
                              fontFamily: 'inherit'
                            }}
                          >
                            <option value={10}>10</option>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                            <option value="last50">Last 50</option>
                          </select>
                          <ChevronDown size={14} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }} />
                        </div>
                      </div>
                    </div>

                    <div style={{ background: 'white', borderRadius: '8px', border: '1px solid #e0e0e0', overflowX: 'auto' }}>
                      <table style={{ width: 'max-content', minWidth: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ background: '#f8f9fa', borderBottom: '2px solid #e0e0e0' }}>
                          <tr>
                            <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '180px', borderRight: '1px solid #eaeaea' }}>Deal Name</th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '160px', borderRight: '1px solid #eaeaea' }}>Account Name</th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '150px', borderRight: '1px solid #eaeaea' }}>Account Number</th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '160px', borderRight: '1px solid #eaeaea' }}>Contact Name</th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '130px', borderRight: '1px solid #eaeaea' }}>Amount</th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '140px', borderRight: '1px solid #eaeaea' }}>Stage</th>
                            {isOperationRole && (
                              <>
                                <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '130px', borderRight: '1px solid #eaeaea' }}>Deal Probability</th>
                                <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '150px', borderRight: '1px solid #eaeaea' }}>Expected Revenue</th>
                              </>
                            )}
                            <th
                              onClick={() => handleDealSort('deal_close_date')}
                              style={{
                                padding: '10px 14px',
                                textAlign: 'left',
                                fontSize: '13px',
                                fontWeight: '600',
                                color: dealSortConfig.key === 'deal_close_date' ? '#1d4ed8' : '#333',
                                whiteSpace: 'nowrap',
                                minWidth: '150px',
                                borderRight: '1px solid #eaeaea',
                                cursor: 'pointer',
                                userSelect: 'none',
                                background: dealSortConfig.key === 'deal_close_date' ? '#eff6ff' : 'transparent',
                                transition: 'background-color 0.15s ease'
                              }}
                              title={
                                dealSortConfig.key === 'deal_close_date'
                                  ? dealSortConfig.direction === 'asc'
                                    ? 'Currently: Ascending (Oldest First) • Click for Descending (Newest First)'
                                    : 'Currently: Descending (Newest First) • Click to Reset'
                                  : 'Click to sort by Closing Date (Oldest to Newest)'
                              }
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                <span>Closing Date</span>
                                {dealSortConfig.key === 'deal_close_date' ? (
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: '#dbeafe', color: '#1e40af', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>
                                    {dealSortConfig.direction === 'asc' ? 'ASC ↑' : 'DESC ↓'}
                                  </span>
                                ) : (
                                  <ArrowUpDown size={14} style={{ color: '#9ca3af', opacity: 0.6, flexShrink: 0 }} />
                                )}
                              </div>
                            </th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '140px', borderRight: '1px solid #eaeaea' }}>Deal Owner</th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '140px', borderRight: '1px solid #eaeaea' }}>Deal Type</th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '220px', borderRight: '1px solid #eaeaea' }}>Description</th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '130px', borderRight: '1px solid #eaeaea' }}>Created By</th>
                            <th
                              onClick={() => handleDealSort('created_time')}
                              style={{
                                padding: '10px 14px',
                                textAlign: 'left',
                                fontSize: '13px',
                                fontWeight: '600',
                                color: dealSortConfig.key === 'created_time' ? '#1d4ed8' : '#333',
                                whiteSpace: 'nowrap',
                                minWidth: '150px',
                                borderRight: '1px solid #eaeaea',
                                cursor: 'pointer',
                                userSelect: 'none',
                                background: dealSortConfig.key === 'created_time' ? '#eff6ff' : 'transparent',
                                transition: 'background-color 0.15s ease'
                              }}
                              title={
                                dealSortConfig.key === 'created_time'
                                  ? dealSortConfig.direction === 'asc'
                                    ? 'Currently: Ascending (Oldest First) • Click for Descending (Newest First)'
                                    : 'Currently: Descending (Newest First) • Click to Reset'
                                  : 'Click to sort by Created Time (Oldest to Newest)'
                              }
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                <span>Created Time</span>
                                {dealSortConfig.key === 'created_time' ? (
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: '#dbeafe', color: '#1e40af', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>
                                    {dealSortConfig.direction === 'asc' ? 'ASC ↑' : 'DESC ↓'}
                                  </span>
                                ) : (
                                  <ArrowUpDown size={14} style={{ color: '#9ca3af', opacity: 0.6, flexShrink: 0 }} />
                                )}
                              </div>
                            </th>
                            <th
                              onClick={() => handleDealSort('payment_received_time')}
                              style={{
                                padding: '10px 14px',
                                textAlign: 'left',
                                fontSize: '13px',
                                fontWeight: '600',
                                color: dealSortConfig.key === 'payment_received_time' ? '#1d4ed8' : '#333',
                                whiteSpace: 'nowrap',
                                minWidth: '175px',
                                borderRight: '1px solid #eaeaea',
                                cursor: 'pointer',
                                userSelect: 'none',
                                background: dealSortConfig.key === 'payment_received_time' ? '#eff6ff' : 'transparent',
                                transition: 'background-color 0.15s ease'
                              }}
                              title={
                                dealSortConfig.key === 'payment_received_time'
                                  ? dealSortConfig.direction === 'asc'
                                    ? 'Currently: Ascending (Oldest First) • Click for Descending (Newest First)'
                                    : 'Currently: Descending (Newest First) • Click to Reset'
                                  : 'Click to sort by Payment Date (Oldest to Newest)'
                              }
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                <span>Payment Date</span>
                                {dealSortConfig.key === 'payment_received_time' ? (
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: '#dbeafe', color: '#1e40af', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>
                                    {dealSortConfig.direction === 'asc' ? 'ASC ↑' : 'DESC ↓'}
                                  </span>
                                ) : (
                                  <ArrowUpDown size={14} style={{ color: '#9ca3af', opacity: 0.6, flexShrink: 0 }} />
                                )}
                              </div>
                            </th>
                            <th
                              onClick={() => handleDealSort('invoice_received_time')}
                              style={{
                                padding: '10px 14px',
                                textAlign: 'left',
                                fontSize: '13px',
                                fontWeight: '600',
                                color: dealSortConfig.key === 'invoice_received_time' ? '#1d4ed8' : '#333',
                                whiteSpace: 'nowrap',
                                minWidth: '175px',
                                borderRight: '1px solid #eaeaea',
                                cursor: 'pointer',
                                userSelect: 'none',
                                background: dealSortConfig.key === 'invoice_received_time' ? '#eff6ff' : 'transparent',
                                transition: 'background-color 0.15s ease'
                              }}
                              title={
                                dealSortConfig.key === 'invoice_received_time'
                                  ? dealSortConfig.direction === 'asc'
                                    ? 'Currently: Ascending (Oldest First) • Click for Descending (Newest First)'
                                    : 'Currently: Descending (Newest First) • Click to Reset'
                                  : 'Click to sort by Invoice Date (Oldest to Newest)'
                              }
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                <span>Invoice Date</span>
                                {dealSortConfig.key === 'invoice_received_time' ? (
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: '#dbeafe', color: '#1e40af', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>
                                    {dealSortConfig.direction === 'asc' ? 'ASC ↑' : 'DESC ↓'}
                                  </span>
                                ) : (
                                  <ArrowUpDown size={14} style={{ color: '#9ca3af', opacity: 0.6, flexShrink: 0 }} />
                                )}
                              </div>
                            </th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#333', whiteSpace: 'nowrap', minWidth: '130px', borderRight: '1px solid #eaeaea' }}>Modified By</th>
                            <th
                              onClick={() => handleDealSort('modified_time')}
                              style={{
                                padding: '10px 14px',
                                textAlign: 'left',
                                fontSize: '13px',
                                fontWeight: '600',
                                color: dealSortConfig.key === 'modified_time' ? '#1d4ed8' : '#333',
                                whiteSpace: 'nowrap',
                                minWidth: '150px',
                                cursor: 'pointer',
                                userSelect: 'none',
                                background: dealSortConfig.key === 'modified_time' ? '#eff6ff' : 'transparent',
                                transition: 'background-color 0.15s ease'
                              }}
                              title={
                                dealSortConfig.key === 'modified_time'
                                  ? dealSortConfig.direction === 'asc'
                                    ? 'Currently: Ascending (Oldest First) • Click for Descending (Newest First)'
                                    : 'Currently: Descending (Newest First) • Click to Reset'
                                  : 'Click to sort by Modified Time (Oldest to Newest)'
                              }
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                <span>Modified Time</span>
                                {dealSortConfig.key === 'modified_time' ? (
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: '#dbeafe', color: '#1e40af', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>
                                    {dealSortConfig.direction === 'asc' ? 'ASC ↑' : 'DESC ↓'}
                                  </span>
                                ) : (
                                  <ArrowUpDown size={14} style={{ color: '#9ca3af', opacity: 0.6, flexShrink: 0 }} />
                                )}
                              </div>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {isDealsLoading ? (
                            Array.from({ length: 6 }).map((_, idx) => (
                              <tr key={`deal-skeleton-${idx}`} style={{ borderBottom: '1px solid #e0e0e0' }}>
                                {Array.from({ length: isOperationRole ? 17 : 15 }).map((_, cIdx) => (
                                  <td key={`col-skel-${cIdx}`} style={{ padding: '10px 14px', borderRight: cIdx < (isOperationRole ? 16 : 14) ? '1px solid #f0f0f0' : 'none' }}><div className="skeleton-shimmer" style={{ width: '70%', height: '16px' }} /></td>
                                ))}
                              </tr>
                            ))
                          ) : (
                            sortedKanbanDealsList
                              .slice((salesPipelineCurrentPage - 1) * salesPipelineItemsPerPage, salesPipelineCurrentPage * salesPipelineItemsPerPage)
                              .map((deal, idx) => (
                                <tr key={deal.deal_id || deal.id || idx} style={{ borderBottom: '1px solid #e0e0e0' }}>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#333', cursor: 'pointer', fontWeight: '600', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}
                                    title={deal.deal_name || '-'}
                                    onMouseEnter={(e) => e.currentTarget.style.color = '#3b82f6'}
                                    onMouseLeave={(e) => e.currentTarget.style.color = '#333'}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedDeal({
                                        deal_id: deal.deal_id,
                                        deal_name: deal.deal_name,
                                        contact_name: deal.full_name || '',
                                        amount: deal.deal_amount ? `₹${deal.deal_amount}` : '-',
                                        closing_date: deal.deal_close_date ? new Date(deal.deal_close_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-',
                                        description: deal.description || '',
                                        deal_type: deal.deal_type || '',
                                        deal_stage: deal.deal_stage || '',
                                        contact_owner: deal.deal_owner || '',
                                        probability: deal.deal_probability !== undefined && deal.deal_probability !== null ? `${deal.deal_probability}%` : '-',
                                        expected_revenue: deal.expected_revenue !== undefined && deal.expected_revenue !== null && deal.expected_revenue !== '' 
                                          ? `₹${parseFloat(deal.expected_revenue).toLocaleString()}` 
                                          : ((deal.deal_amount && deal.deal_probability !== undefined && deal.deal_probability !== null)
                                              ? `₹${Math.round(parseFloat(deal.deal_amount) * (parseFloat(deal.deal_probability) / 100)).toLocaleString()}`
                                              : '₹0'),
                                        account_name: deal.account_name || '',
                                        account_number: deal.account_number || '',
                                        created_time: deal.created_time || '',
                                        created_by: deal.created_by || '',
                                        payment_received_time: deal.payment_received_time || '',
                                        invoice_received_time: deal.invoice_received_time || ''
                                      });
                                      setShowDealInfoModal(true);
                                    }}>
                                    {deal.deal_name || '-'}
                                  </td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }} title={deal.account_name || '-'}>{deal.account_name || '-'}</td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>{deal.account_number || '-'}</td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }} title={deal.full_name || '-'}>{deal.full_name || '-'}</td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#10b981', fontWeight: '600', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>
                                    {deal.deal_amount ? `₹${deal.deal_amount}` : '-'}
                                  </td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>{deal.deal_stage || '-'}</td>
                                  {isOperationRole && (
                                    <>
                                      <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>
                                        {deal.deal_probability !== undefined && deal.deal_probability !== null && deal.deal_probability !== '' ? `${deal.deal_probability}%` : '-'}
                                      </td>
                                      <td style={{ padding: '10px 14px', fontSize: '13px', color: '#2563eb', fontWeight: '600', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>
                                        {deal.expected_revenue !== undefined && deal.expected_revenue !== null && deal.expected_revenue !== '' 
                                          ? `₹${parseFloat(deal.expected_revenue).toLocaleString()}` 
                                          : ((deal.deal_amount && deal.deal_probability !== undefined && deal.deal_probability !== null)
                                              ? `₹${Math.round(parseFloat(deal.deal_amount) * (parseFloat(deal.deal_probability) / 100)).toLocaleString()}`
                                              : '-')}
                                      </td>
                                    </>
                                  )}
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>
                                    {deal.deal_close_date ? new Date(deal.deal_close_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                                  </td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>{deal.deal_owner || '-'}</td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>{deal.deal_type || '-'}</td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }} title={deal.description || '-'}>
                                    {deal.description || '-'}
                                  </td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>{deal.created_by || '-'}</td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>
                                    {deal.created_time ? new Date(deal.created_time).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                                  </td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#15803d', fontWeight: '500', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>
                                    {deal.payment_received_time || '-'}
                                  </td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#0d9488', fontWeight: '500', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>
                                    {deal.invoice_received_time || '-'}
                                  </td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', whiteSpace: 'nowrap', borderRight: '1px solid #f0f0f0' }}>{deal.modified_by || '-'}</td>
                                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#666', whiteSpace: 'nowrap' }}>
                                    {deal.modified_time ? new Date(deal.modified_time).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                                  </td>
                                </tr>
                              ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination */}
                    {dealMetrics.total > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', padding: '12px 16px', background: 'white', borderRadius: '8px', border: '1px solid #e0e0e0' }}>
                        <span style={{ fontSize: '13px', color: '#6b7280' }}>
                          {Math.min((salesPipelineCurrentPage - 1) * salesPipelineItemsPerPage + 1, dealMetrics.total)} to {Math.min(salesPipelineCurrentPage * salesPipelineItemsPerPage, dealMetrics.total)} of {dealMetrics.total}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => setSalesPipelineCurrentPage(p => Math.max(p - 1, 1))}
                            disabled={salesPipelineCurrentPage === 1}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '28px',
                              height: '28px',
                              padding: 0,
                              background: 'none',
                              border: 'none',
                              color: salesPipelineCurrentPage === 1 ? '#d1d5db' : '#6b7280',
                              cursor: salesPipelineCurrentPage === 1 ? 'not-allowed' : 'pointer'
                            }}
                          >
                            <ChevronLeft size={18} />
                          </button>
                          <span style={{ fontSize: '13px', color: '#374151', minWidth: '56px', textAlign: 'center' }}>
                            {salesPipelineCurrentPage}
                          </span>
                          <button
                            onClick={() => setSalesPipelineCurrentPage(p => Math.min(p + 1, Math.ceil(dealMetrics.total / salesPipelineItemsPerPage)))}
                            disabled={salesPipelineCurrentPage >= Math.ceil(dealMetrics.total / salesPipelineItemsPerPage)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '28px',
                              height: '28px',
                              padding: 0,
                              background: 'none',
                              border: 'none',
                              color: salesPipelineCurrentPage >= Math.ceil(dealMetrics.total / salesPipelineItemsPerPage) ? '#d1d5db' : '#6b7280',
                              cursor: salesPipelineCurrentPage >= Math.ceil(dealMetrics.total / salesPipelineItemsPerPage) ? 'not-allowed' : 'pointer'
                            }}
                          >
                            <ChevronRight size={18} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Kanban Board */}
                {pipelineViewMode === 'kanban' && (
                  <SalesPipelineKanbanBoard
                    filteredKanbanDeals={filteredKanbanDeals}
                    kanbanDeals={kanbanDeals}
                    collapsedStages={collapsedStages}
                    setCollapsedStages={setCollapsedStages}
                    columnWidths={columnWidths}
                    setColumnWidths={setColumnWidths}
                    onDealMove={isAccountsUser ? () => {} : handleKanbanDealMove}
                    onDealClick={handleKanbanDealClick}
                    stageTotals={stageTotals}
                    stageValues={stageValues}
                    isSearching={Boolean(isSearching || (searchTerm && searchTerm.trim()))}
                    salesFiltersApplied={Boolean(salesFiltersApplied || (selectedSalesProperties && selectedSalesProperties.length > 0) || newThisWeekFilter)}
                    onLoadMoreStage={handleLoadMoreStageDeals}
                    loadingMoreStages={loadingMoreStages}
                    isDealsLoading={isDealsLoading}
                    disableDrag={isAccountsUser}
                  />
                )}
              </div>
            </div>
          )}



          {/* Update Fields Modal */}
          {showUpdateFieldsModal && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
              <div style={{ position: 'relative', background: 'var(--surface)', borderRadius: '12px', width: '500px', maxWidth: '90%', boxShadow: '0 20px 25px rgba(0,0,0,0.15)', display: 'flex', flexDirection: 'column' }}>
                {/* Modal header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: 'var(--text)' }}>Update Fields</h2>
                  <button onClick={() => setShowUpdateFieldsModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', padding: '4px' }}>
                    <X size={20} />
                  </button>
                </div>

                {/* Modal body */}
                <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* Field selector */}
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text)', fontSize: '14px', fontWeight: '500' }}>Select Field to Update</label>
                    <div style={{ position: 'relative' }}>
                      <select
                        value={selectedFieldToUpdate}
                        onChange={(e) => { setSelectedFieldToUpdate(e.target.value); setUpdateFieldValue(''); }}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '14px', background: 'var(--surface)', color: 'var(--text)', appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer' }}
                      >
                        <option value="">Choose a field...</option>
                        <option value="tags">Tags</option>
                        <option value="industry">Industry</option>
                        <option value="state">State</option>
                        <option value="country">Country</option>
                        <option value="contactOwner">Contact Owner</option>
                      </select>
                      <ChevronDown size={16} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#64748b' }} />
                    </div>
                  </div>

                  {/* Current value and new value */}
                  {selectedFieldToUpdate && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {/* Current value */}
                      <div>
                        <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text)', fontSize: '14px', fontWeight: '500' }}>Change From</label>
                        <div style={{ position: 'relative' }}>
                          {selectedFieldToUpdate === 'industry' ? (
                            <select
                              value={updateFieldValue}
                              onChange={(e) => setUpdateFieldValue(e.target.value)}
                              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '14px', background: 'var(--surface)', color: 'var(--text)', appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer' }}
                            >
                              <option value="">All selected</option>
                              {[...new Set(opportunities.filter(o => selectedRows.includes(o.id)).map(o => o.industry))].filter(Boolean).sort().map(industry => (
                                <option key={industry} value={industry}>{industry}</option>
                              ))}
                            </select>
                          ) : selectedFieldToUpdate === 'contactOwner' ? (
                            <select
                              value={updateFieldValue}
                              onChange={(e) => setUpdateFieldValue(e.target.value)}
                              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '14px', background: 'var(--surface)', color: 'var(--text)', appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer' }}
                            >
                              <option value="">All selected</option>
                              {[...new Set(opportunities.filter(o => selectedRows.includes(o.id)).map(o => o.contactOwner))].filter(Boolean).sort().map(owner => (
                                <option key={owner} value={owner}>{owner}</option>
                              ))}
                            </select>
                          ) : selectedFieldToUpdate === 'state' ? (
                            <select
                              value={updateFieldValue}
                              onChange={(e) => setUpdateFieldValue(e.target.value)}
                              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '14px', background: 'var(--surface)', color: 'var(--text)', appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer' }}
                            >
                              <option value="">All selected</option>
                              {[...new Set(opportunities.filter(o => selectedRows.includes(o.id)).map(o => o.state))].filter(Boolean).sort().map(state => (
                                <option key={state} value={state}>{state}</option>
                              ))}
                            </select>
                          ) : selectedFieldToUpdate === 'country' ? (
                            <select
                              value={updateFieldValue}
                              onChange={(e) => setUpdateFieldValue(e.target.value)}
                              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '14px', background: 'var(--surface)', color: 'var(--text)', appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer' }}
                            >
                              <option value="">All selected</option>
                              {[...new Set(opportunities.filter(o => selectedRows.includes(o.id)).map(o => o.country))].filter(Boolean).sort().map(country => (
                                <option key={country} value={country}>{country}</option>
                              ))}
                            </select>
                          ) : selectedFieldToUpdate === 'tags' ? (
                            <select
                              value={updateFieldValue}
                              onChange={(e) => setUpdateFieldValue(e.target.value)}
                              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '14px', background: 'var(--surface)', color: 'var(--text)', appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer' }}
                            >
                              <option value="">All selected</option>
                              {[...new Set(opportunities.filter(o => selectedRows.includes(o.id)).map(o => o.tags))].filter(Boolean).sort().map(tag => (
                                <option key={tag} value={tag}>{tag}</option>
                              ))}
                            </select>
                          ) : null}
                          <ChevronDown size={16} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#64748b' }} />
                        </div>
                      </div>

                      {/* New value */}
                      <div>
                        <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text)', fontSize: '14px', fontWeight: '500' }}>Change To</label>
                        <div style={{ position: 'relative' }}>
                          {selectedFieldToUpdate === 'industry' ? (
                            <select
                              value={updateNewFieldValue}
                              onChange={(e) => setUpdateNewFieldValue(e.target.value)}
                              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '14px', background: 'var(--surface)', color: 'var(--text)', appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer' }}
                            >
                              <option value="">Select industry...</option>
                              {[...new Set(predefinedIndustries)].filter(Boolean).filter(industry => industry !== updateFieldValue).sort().map(industry => (
                                <option key={industry} value={industry}>{industry}</option>
                              ))}
                            </select>
                          ) : selectedFieldToUpdate === 'contactOwner' ? (
                            <select
                              value={updateNewFieldValue}
                              onChange={(e) => setUpdateNewFieldValue(e.target.value)}
                              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '14px', background: 'var(--surface)', color: 'var(--text)', appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer' }}
                            >
                              <option value="">Select owner...</option>
                              {[...new Set(predefinedContactOwners)].filter(Boolean).filter(owner => owner !== updateFieldValue).sort().map(owner => (
                                <option key={owner} value={owner}>{owner}</option>
                              ))}
                            </select>
                          ) : selectedFieldToUpdate === 'state' ? (
                            <select
                              value={updateNewFieldValue}
                              onChange={(e) => setUpdateNewFieldValue(e.target.value)}
                              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '14px', background: 'var(--surface)', color: 'var(--text)', appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer' }}
                            >
                              <option value="">Select state...</option>
                              {[...new Set(predefinedStates)].filter(Boolean).filter(state => state !== updateFieldValue).sort().map(state => (
                                <option key={state} value={state}>{state}</option>
                              ))}
                            </select>
                          ) : selectedFieldToUpdate === 'country' ? (
                            <select
                              value={updateNewFieldValue}
                              onChange={(e) => setUpdateNewFieldValue(e.target.value)}
                              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '14px', background: 'var(--surface)', color: 'var(--text)', appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer' }}
                            >
                              <option value="">Select country...</option>
                              {[...new Set(predefinedCountries)].filter(Boolean).filter(country => country !== updateFieldValue).sort().map(country => (
                                <option key={country} value={country}>{country}</option>
                              ))}
                            </select>
                          ) : selectedFieldToUpdate === 'tags' ? (
                            <select
                              value={updateNewFieldValue}
                              onChange={(e) => setUpdateNewFieldValue(e.target.value)}
                              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '14px', background: 'var(--surface)', color: 'var(--text)', appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer' }}
                            >
                              <option value="">Select tags...</option>
                              {[...new Set(predefinedTags)].filter(Boolean).filter(tag => tag !== updateFieldValue).sort().map(tag => (
                                <option key={tag} value={tag}>{tag}</option>
                              ))}
                            </select>
                          ) : null}
                          <ChevronDown size={16} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#64748b' }} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Modal footer */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', padding: '20px 24px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
                  <button
                    onClick={() => setShowUpdateFieldsModal(false)}
                    style={{ padding: '10px 20px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      if (!selectedFieldToUpdate || !updateNewFieldValue) {
                        toast.error('Please select a field and enter a new value');
                        return;
                      }
                      const fieldMap = {
                        tags: 'tags',
                        industry: 'industry',
                        state: 'state',
                        country: 'country',
                        leadStatus: 'status',
                        contactOwner: 'owner'
                      };
                      const field = fieldMap[selectedFieldToUpdate];
                      const currentUserName = getApiUserName(user);
                      setIsUpdating(true);
                      try {
                        const valueParam = updateFieldValue ? updateFieldValue : 'all';
                        const url = import.meta.env.VITE_BULK_UPDATE_ACCOUNT_API_URL || import.meta.env.VITE_BULK_UPDATE_LEADS_API_URL;

                        const response = await fetch(url, {
                          method: 'PUT',
                          headers: {
                            'Content-Type': 'application/json',
                          },
                          body: JSON.stringify({
                            ids: selectedRows.map(String),
                            field: field,
                            value: valueParam,
                            update_value: updateNewFieldValue,
                            user: currentUserName
                          })
                        });

                        if (!response.ok) {
                          throw new Error(`HTTP error! status: ${response.status}`);
                        }

                        const data = await response.json();

                        setOpportunities(prev => prev.map(opp => {
                          if (!selectedRows.includes(opp.id)) return opp;
                          // If "Change From" is empty, update all selected items
                          if (!updateFieldValue) {
                            return { ...opp, [field]: updateNewFieldValue };
                          }
                          // Only update items that match the "Change From" value
                          if (opp[field] === updateFieldValue) {
                            return { ...opp, [field]: updateNewFieldValue };
                          }
                          return opp;
                        }));

                        const updatedCount = opportunities.filter(opp =>
                          selectedRows.includes(opp.id) && (!updateFieldValue || opp[field] === updateFieldValue)
                        ).length;

                        toast.success(`Updated ${selectedFieldToUpdate} for ${updatedCount} item(s)`);
                        setShowUpdateFieldsModal(false);
                        setSelectedRows([]);
                        setUpdateFieldValue('');
                        setUpdateNewFieldValue('');
                      } catch (error) {
                        console.error('Error updating fields:', error);
                        toast.error('Failed to update fields. Please try again.');
                      } finally {
                        setIsUpdating(false);
                      }
                    }}
                    disabled={!selectedFieldToUpdate || !updateNewFieldValue || isUpdating}
                    style={{ padding: '10px 20px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '14px', fontWeight: '500', opacity: (!selectedFieldToUpdate || !updateNewFieldValue || isUpdating) ? 0.5 : 1 }}
                  >
                    {isUpdating ? 'Updating...' : 'Update'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Delete Confirmation Modal */}
          {showDeleteConfirmModal && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
              <div style={{ position: 'relative', background: 'var(--surface)', borderRadius: '12px', width: '400px', maxWidth: '90%', boxShadow: '0 20px 25px rgba(0,0,0,0.15)', display: 'flex', flexDirection: 'column' }}>
                {/* Modal header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: 'var(--text)' }}>Confirm Delete</h2>
                  <button onClick={() => setShowDeleteConfirmModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', padding: '4px' }}>
                    <X size={20} />
                  </button>
                </div>

                {/* Modal body */}
                <div style={{ padding: '24px' }}>
                  <p style={{ margin: 0, color: 'var(--text)', fontSize: '14px' }}>
                    Are you sure you want to delete {selectedRows.length} item(s)? This action cannot be undone.
                  </p>
                </div>

                {/* Modal footer */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', padding: '20px 24px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
                  <button
                    onClick={() => setShowDeleteConfirmModal(false)}
                    style={{ padding: '10px 20px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
                  >
                    No
                  </button>
                  <button
                    onClick={async () => {
                      const currentUserName = getApiUserName(user);

                      setIsDeleting(true);
                      try {
                        if (selectedRows.length === 1) {
                          const singleId = selectedRows[0];
                          const url = `${import.meta.env.VITE_DELETE_ACCOUNT_API_URL}?id=${singleId}&user=${encodeURIComponent(currentUserName)}`;
                          const response = await fetch(url, { method: 'DELETE' });
                          if (!response.ok) {
                            throw new Error(`HTTP error! status: ${response.status}`);
                          }
                        } else {
                          const bulkUrl = import.meta.env.VITE_BULK_DELETE_ACCOUNT_API_URL || import.meta.env.VITE_DELETE_ACCOUNT_API_URL;
                          const response = await fetch(bulkUrl, {
                            method: 'DELETE',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              ids: selectedRows.map(String),
                              confirm: 'yes',
                              user: currentUserName
                            })
                          });
                          if (!response.ok) {
                            throw new Error(`HTTP error! status: ${response.status}`);
                          }
                        }

                        // Delete selected items from local state
                        setOpportunities(prev => prev.filter(opp => !selectedRows.includes(opp.id)));
                        setSelectedRows([]);
                        setShowDeleteConfirmModal(false);
                        toast.success(`Deleted ${selectedRows.length} item(s)`);
                      } catch (error) {
                        console.error('Error deleting items:', error);
                        toast.error('Failed to delete items. Please try again.');
                      } finally {
                        setIsDeleting(false);
                      }
                    }}
                    disabled={isDeleting}
                    style={{ padding: '10px 20px', background: '#ef4444', color: 'white', border: 'none', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '14px', fontWeight: '500', opacity: isDeleting ? 0.5 : 1 }}
                  >
                    {isDeleting ? 'Deleting...' : 'Yes'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* â”€â”€ Opportunity Information Modal (same layout as LeadPipeline) â”€â”€ */}
          {showUserModal && selectedUser && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
              <div style={{ position: 'relative', background: 'var(--surface)', borderRadius: '0', width: '85%', height: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px rgba(0,0,0,0.15)', display: 'flex', flexDirection: 'column' }}>

                {/* Modal header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 24px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: 'var(--text)', fontFamily: 'var(--font-display)' }}>Opportunity Information</h2>
                  <button onClick={() => { setShowUserModal(false); setSelectedUser(null); }} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', padding: '4px' }}>
                    <X size={20} />
                  </button>
                </div>

                {/* Modal body: two-column layout */}
                <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

                  {/* â”€â”€ Left panel: all editable sections â”€â”€ */}
                  <div style={{ flex: 1, overflowY: 'auto', padding: '24px', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '24px' }}>

                    {/* Contact Information */}
                    <div style={{ padding: '8px 12px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)' }}>
                      <h3 style={{ margin: '0 0 16px 0', color: 'var(--text)', fontSize: '14px', fontWeight: '600', borderBottom: '1px solid var(--border-soft)', paddingBottom: '8px' }}>Contact Information</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <EditableField label="Contact Name" value={selectedUser.contactName} fieldName="contactName" />
                        <EditableField label="Email" value={selectedUser.email} fieldName="email" type="email" />
                        <EditableField label="Phone Number" value={selectedUser.phoneNumber} fieldName="phoneNumber" type="tel" />
                        <EditableField label="Alternate Number" value={selectedUser.alternateNumber} fieldName="alternateNumber" type="tel" />
                      </div>
                    </div>

                    {/* Company Information */}
                    <div style={{ padding: '8px 12px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)' }}>
                      <h3 style={{ margin: '0 0 16px 0', color: 'var(--text)', fontSize: '14px', fontWeight: '600', borderBottom: '1px solid var(--border-soft)', paddingBottom: '8px' }}>Company Information</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <EditableField label="Company Name" value={selectedUser.companyName} fieldName="companyName" />
                        <EditableField label="Account Name" value={selectedUser.accountName} fieldName="accountName" />
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Account Number</label>
                          <div style={{ padding: '8px 12px', background: 'var(--gray-100)', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '12px', color: 'var(--text)' }}>{selectedUser.accountNumber || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>No. of Deals</label>
                          <div style={{ padding: '8px 12px', background: 'var(--gray-100)', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '12px', color: 'var(--text)' }}>
                            {selectedUser?.dealPresent || 0}
                          </div>
                        </div>
                        <EditableField label="Website" value={selectedUser.website} fieldName="website" />
                        {/* Account Type dropdown */}
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Account Type</label>
                          <div style={{ position: 'relative' }}>
                            <div
                              data-dropdown="true"
                              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '8px 12px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '12px', color: 'var(--text)' }}
                              onClick={() => {
                                closeAllDropdowns();
                                setAccountTypeDropdownOpen(!accountTypeDropdownOpen);
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--surface)'; }}
                            >
                              <span>{selectedUser.accountType || 'Select account type'}</span>
                              <ChevronDown size={14} />
                            </div>
                            {accountTypeDropdownOpen && (
                              <div data-dropdown="true" style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 10, marginTop: '4px', maxHeight: '200px', overflowY: 'auto' }}>
                                {predefinedAccountTypes.map(accountType => (
                                  <button key={accountType} onClick={() => { handleFieldUpdate(selectedUser.id, 'accountType', accountType); setAccountTypeDropdownOpen(false); }}
                                    style={{ width: '100%', padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '12px', color: 'var(--text)', borderBottom: '1px solid var(--border-soft)' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                                  >{accountType}</button>
                                ))}
                                {(user?.role?.toLowerCase().trim() === 'operation' || user?.role?.toLowerCase().trim() === 'operations') && (
                                  <button onClick={() => { setShowCustomAccountTypeInput(true); setAccountTypeDropdownOpen(false); }}
                                    style={{ width: '100%', padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '12px', fontWeight: '500', color: 'var(--green-600)' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--green-100)'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                                  >+ Custom</button>
                                )}
                              </div>
                            )}
                            {showCustomAccountTypeInput && (
                              <div style={{ marginTop: '8px', padding: '8px', background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--r)' }}>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                  <input type="text" value={customAccountType} onChange={(e) => setCustomAccountType(e.target.value)} placeholder="Enter custom account type..."
                                    style={{ flex: 1, padding: '6px 8px', border: '1px solid var(--green-300)', borderRadius: 'var(--r)', fontSize: '12px', background: 'var(--surface)', color: 'var(--text)' }} autoFocus />
                                  <button onClick={() => { if (customAccountType.trim()) { handleFieldUpdate(selectedUser.id, 'accountType', customAccountType.trim()); setPredefinedAccountTypes([...predefinedAccountTypes, customAccountType.trim()]); saveCustomDropdownOption('account_type', customAccountType.trim()); setCustomAccountType(''); setShowCustomAccountTypeInput(false); } }}
                                    style={{ padding: '6px 12px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', fontSize: '11px', cursor: 'pointer', fontWeight: '500' }}>Apply</button>
                                  <button onClick={() => { setCustomAccountType(''); setShowCustomAccountTypeInput(false); }}
                                    style={{ padding: '6px 12px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', fontSize: '11px', cursor: 'pointer' }}>Cancel</button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        {/* Industry dropdown */}
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Industry</label>
                          <div style={{ position: 'relative' }}>
                            <div
                              data-dropdown="true"
                              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '8px 12px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '12px', color: 'var(--text)' }}
                              onClick={() => {
                                closeAllDropdowns();
                                setIndustryDropdownOpen(!industryDropdownOpen);
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--surface)'; }}
                            >
                              <span>{selectedUser.industry || 'Select industry'}</span>
                              <ChevronDown size={14} />
                            </div>
                            {industryDropdownOpen && (
                              <div data-dropdown="true" style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 10, marginTop: '4px', maxHeight: '200px', overflowY: 'auto' }}>
                                {predefinedIndustries.map(industry => (
                                  <button key={industry} onClick={() => { handleFieldUpdate(selectedUser.id, 'industry', industry); setIndustryDropdownOpen(false); }}
                                    style={{ width: '100%', padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '12px', color: 'var(--text)', borderBottom: '1px solid var(--border-soft)' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                                  >{industry}</button>
                                ))}
                                {(user?.role?.toLowerCase().trim() === 'operation' || user?.role?.toLowerCase().trim() === 'operations') && (
                                  <button onClick={() => { setShowCustomIndustryInput(true); setIndustryDropdownOpen(false); }}
                                    style={{ width: '100%', padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '12px', fontWeight: '500', color: 'var(--green-600)' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--green-100)'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                                  >+ Custom</button>
                                )}
                              </div>
                            )}
                            {showCustomIndustryInput && (
                              <div style={{ marginTop: '8px', padding: '8px', background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--r)' }}>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                  <input type="text" value={customIndustry} onChange={(e) => setCustomIndustry(e.target.value)} placeholder="Enter custom industry..."
                                    style={{ flex: 1, padding: '6px 8px', border: '1px solid var(--green-300)', borderRadius: 'var(--r)', fontSize: '12px', background: 'var(--surface)', color: 'var(--text)' }} autoFocus />
                                  <button onClick={() => { if (customIndustry.trim()) { handleFieldUpdate(selectedUser.id, 'industry', customIndustry.trim()); setPredefinedIndustries([...predefinedIndustries, customIndustry.trim()]); saveCustomDropdownOption('industry', customIndustry.trim()); setCustomIndustry(''); setShowCustomIndustryInput(false); } }}
                                    style={{ padding: '6px 12px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', fontSize: '11px', cursor: 'pointer', fontWeight: '500' }}>Apply</button>
                                  <button onClick={() => { setCustomIndustry(''); setShowCustomIndustryInput(false); }}
                                    style={{ padding: '6px 12px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', fontSize: '11px', cursor: 'pointer' }}>Cancel</button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Location Information */}
                    <div style={{ padding: '8px 12px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)' }}>
                      <h3 style={{ margin: '0 0 16px 0', color: 'var(--text)', fontSize: '14px', fontWeight: '600', borderBottom: '1px solid var(--border-soft)', paddingBottom: '8px' }}>Location Information</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                        <EditableField label="City" value={selectedUser.city} fieldName="city" />
                        <EditableField label="State" value={selectedUser.state} fieldName="state" />
                        <EditableField label="Country" value={selectedUser.country} fieldName="country" />
                      </div>
                    </div>

                    {/* Lead Management */}
                    <div style={{ padding: '8px 12px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)' }}>
                      <h3 style={{ margin: '0 0 16px 0', color: 'var(--text)', fontSize: '14px', fontWeight: '600', borderBottom: '1px solid var(--border-soft)', paddingBottom: '8px' }}>Lead Management</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>

                        {/* Contact Owner */}
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Contact Owner</label>
                          <div style={{ position: 'relative' }}>
                            <div
                              data-dropdown="true"
                              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '8px 12px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '12px', color: 'var(--text)' }}
                              onClick={() => {
                                closeAllDropdowns();
                                setOwnerDropdownOpen(!ownerDropdownOpen);
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--surface)'; }}>
                              <span>{selectedUser.contactOwner}</span><ChevronDown size={14} />
                            </div>
                            {ownerDropdownOpen && (
                              <div data-dropdown="true" style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 10, marginTop: '4px', maxHeight: '200px', overflowY: 'auto' }}>
                                {getContactOwnerOptions().map(owner => (
                                  <button key={owner} onClick={() => { handleFieldUpdate(selectedUser.id, 'contactOwner', owner); setOwnerDropdownOpen(false); }}
                                    style={{ width: '100%', padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '12px', color: 'var(--text)', borderBottom: '1px solid var(--border-soft)' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                                  >{owner}</button>
                                ))}
                                {(user?.role?.toLowerCase().trim() === 'operation' || user?.role?.toLowerCase().trim() === 'operations') && (
                                  <button onClick={() => { setShowCustomOwnerInput(true); setOwnerDropdownOpen(false); }}
                                    style={{ width: '100%', padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '12px', fontWeight: '500', color: 'var(--green-600)' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--green-100)'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                                  >+ Custom Owner</button>
                                )}
                              </div>
                            )}
                            {showCustomOwnerInput && (
                              <div style={{ marginTop: '8px', padding: '8px', background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--r)' }}>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                  <input type="text" value={customOwner} onChange={(e) => setCustomOwner(e.target.value)} placeholder="Enter custom owner..."
                                    style={{ flex: 1, padding: '6px 8px', border: '1px solid var(--green-300)', borderRadius: 'var(--r)', fontSize: '12px', background: 'var(--surface)', color: 'var(--text)' }} autoFocus />
                                  <button onClick={() => { if (customOwner.trim()) { handleFieldUpdate(selectedUser.id, 'contactOwner', customOwner.trim()); setPredefinedContactOwners([...predefinedContactOwners, customOwner.trim()]); saveCustomDropdownOption('contact_owner', customOwner.trim()); setCustomOwner(''); setShowCustomOwnerInput(false); } }}
                                    style={{ padding: '6px 12px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', fontSize: '11px', cursor: 'pointer', fontWeight: '500' }}>Apply</button>
                                  <button onClick={() => { setCustomOwner(''); setShowCustomOwnerInput(false); }}
                                    style={{ padding: '6px 12px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', fontSize: '11px', cursor: 'pointer' }}>Cancel</button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Co-Owner */}
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Co-Owner</label>
                          <div style={{ position: 'relative' }}>
                            {(user?.role?.toLowerCase().trim() === 'operation' || user?.role?.toLowerCase().trim() === 'operations') ? (
                              <>
                                <div
                                  data-dropdown="true"
                                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '8px 12px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '12px', color: 'var(--text)' }}
                                  onClick={() => {
                                    closeAllDropdowns();
                                    setCoOwnerDropdownOpen(!coOwnerDropdownOpen);
                                  }}
                                  onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
                                  onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--surface)'; }}>
                                  <span>{selectedUser.coOwner || 'Select co-owner'}</span><ChevronDown size={14} />
                                </div>
                                {coOwnerDropdownOpen && (
                                  <div data-dropdown="true" style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 10, marginTop: '4px', maxHeight: '200px', overflowY: 'auto' }}>
                                    <button onClick={() => { handleFieldUpdate(selectedUser.id, 'coOwner', ''); setCoOwnerDropdownOpen(false); }}
                                      style={{ width: '100%', padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '12px', color: 'var(--text)', borderBottom: '1px solid var(--border-soft)' }}
                                      onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
                                      onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                                    >None</button>
                                    {salesUsers.map(user => (
                                      <button key={user} onClick={() => { handleFieldUpdate(selectedUser.id, 'coOwner', user); setCoOwnerDropdownOpen(false); }}
                                        style={{ width: '100%', padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '12px', color: 'var(--text)', borderBottom: '1px solid var(--border-soft)' }}
                                        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
                                        onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                                      >{user}</button>
                                    ))}
                                  </div>
                                )}
                              </>
                            ) : (
                              <div style={{ padding: '8px 12px', background: 'var(--gray-100)', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '12px', color: 'var(--text)' }}>
                                {selectedUser.coOwner || '-'}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Tags */}
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Tags</label>
                          <div style={{ position: 'relative' }}>
                            <div
                              data-dropdown="true"
                              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '8px 12px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', cursor: 'pointer', fontSize: '12px', color: 'var(--text)' }}
                              onClick={() => {
                                closeAllDropdowns();
                                setTagsDropdownOpen(!tagsDropdownOpen);
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--surface)'; }}>
                              <span>{selectedUser.tags || 'Select tag'}</span><ChevronDown size={14} />
                            </div>
                            {tagsDropdownOpen && (
                              <div data-dropdown="true" style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 10, marginTop: '4px', maxHeight: '200px', overflowY: 'auto' }}>
                                {predefinedTags.map(tag => (
                                  <button key={tag} onClick={() => { handleFieldUpdate(selectedUser.id, 'tags', tag); setTagsDropdownOpen(false); }}
                                    style={{ width: '100%', padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '12px', color: 'var(--text)', borderBottom: '1px solid var(--border-soft)' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--gray-100)'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                                  >{tag}</button>
                                ))}
                                {(user?.role?.toLowerCase().trim() === 'operation' || user?.role?.toLowerCase().trim() === 'operations') && (
                                  <button onClick={() => { setShowCustomTagsInput(true); setTagsDropdownOpen(false); }}
                                    style={{ width: '100%', padding: '8px 12px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '12px', fontWeight: '500', color: 'var(--green-600)' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--green-100)'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                                  >+ Custom Tag</button>
                                )}
                              </div>
                            )}
                            {showCustomTagsInput && (
                              <div style={{ marginTop: '8px', padding: '8px', background: 'var(--green-50)', border: '1px solid var(--green-200)', borderRadius: 'var(--r)' }}>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                  <input type="text" value={customTags} onChange={(e) => setCustomTags(e.target.value)} placeholder="Enter custom tag..."
                                    style={{ flex: 1, padding: '6px 8px', border: '1px solid var(--green-300)', borderRadius: 'var(--r)', fontSize: '12px', background: 'var(--surface)', color: 'var(--text)' }} autoFocus />
                                  <button onClick={() => { if (customTags.trim()) { handleFieldUpdate(selectedUser.id, 'tags', customTags.trim()); setPredefinedTags([...predefinedTags, customTags.trim()]); saveCustomDropdownOption('tags', customTags.trim()); setCustomTags(''); setShowCustomTagsInput(false); } }}
                                    style={{ padding: '6px 12px', background: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', fontSize: '11px', cursor: 'pointer', fontWeight: '500' }}>Apply</button>
                                  <button onClick={() => { setCustomTags(''); setShowCustomTagsInput(false); }}
                                    style={{ padding: '6px 12px', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--r)', fontSize: '11px', cursor: 'pointer' }}>Cancel</button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Additional Information */}
                    <div style={{ padding: '8px 12px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)' }}>
                      <h3 style={{ margin: '0 0 16px 0', color: 'var(--text)', fontSize: '14px', fontWeight: '600', borderBottom: '1px solid var(--border-soft)', paddingBottom: '8px' }}>Additional Information</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                        <EditableField label="Description" value={selectedUser.description} fieldName="description" />
                      </div>
                    </div>

                    {/* System Information */}
                    <div style={{ padding: '8px 12px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)' }}>
                      <h3 style={{ margin: '0 0 16px 0', color: 'var(--text)', fontSize: '14px', fontWeight: '600', borderBottom: '1px solid var(--border-soft)', paddingBottom: '8px' }}>System Information</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Created Time</label>
                          <div style={{ color: 'var(--text)' }}>{formatDateSafe(selectedUser?.createdTime, undefined, 'datetime')}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Last Activity</label>
                          <div style={{ color: 'var(--text)' }}>{formatDateSafe(selectedUser?.lastActivity, undefined, 'datetime')}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Created By</label>
                          <div style={{ color: 'var(--text)', fontWeight: '500' }}>{selectedUser?.createdBy}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Modified By</label>
                          <div style={{ color: 'var(--text)', fontWeight: '500' }}>{selectedUser?.modifiedBy}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Modified Time</label>
                          <div style={{ color: 'var(--text)' }}>{formatDateSafe(selectedUser?.modifiedTime, undefined, 'datetime')}</div>
                        </div>
                      </div>
                    </div>

                  </div>{/* end left panel */}

                  {/* ——— Right panel: tabs (Timeline / Notes / Activities / Pipelines) ——— */}
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    {/* Tabs */}
                    <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', backgroundColor: 'var(--surface)', padding: '0 20px', flexShrink: 0 }}>
                      {[
                        { id: 'timeline', label: 'Timeline' },
                        { id: 'notes', label: 'Updates' },
                        { id: 'activities', label: 'Activities' },
                        { id: 'pipelines', label: 'Pipelines' }
                      ].map(tab => (
                        <button key={tab.id} onClick={() => setActiveModalTab(tab.id)}
                          style={{ padding: '14px 16px', border: 'none', borderBottom: activeModalTab === tab.id ? '2px solid var(--green-600)' : '2px solid transparent', backgroundColor: 'transparent', cursor: 'pointer', fontSize: '13px', color: activeModalTab === tab.id ? 'var(--green-600)' : 'var(--text-3)', fontWeight: activeModalTab === tab.id ? '600' : '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {tab.label}
                          {tab.count && (
                            <span style={{ backgroundColor: activeModalTab === tab.id ? 'var(--green-600)' : 'var(--gray-200)', color: activeModalTab === tab.id ? '#fff' : 'var(--text-3)', borderRadius: '10px', padding: '2px 8px', fontSize: '11px', fontWeight: '600' }}>{tab.count}</span>
                          )}
                        </button>
                      ))}
                    </div>

                    {/* Tab Content */}
                    <div style={{ flex: 1, overflowY: 'auto', padding: '20px', backgroundColor: 'var(--gray-50)' }}>

                      {activeModalTab === 'timeline' && (
                        <div style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--green-600)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: '600', fontSize: '16px' }}>
                              {selectedUser?.contactName?.charAt(0) || 'O'}
                            </div>
                            <div>
                              <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text)' }}>{selectedUser?.contactName || 'Opportunity'}</div>
                              <div style={{ fontSize: '12px', color: 'var(--text-3)' }}>Created on {new Date(selectedUser?.createdTime || Date.now()).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
                            </div>
                          </div>
                          {timelineLoading ? (
                            <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-3)' }}>Loading timeline...</div>
                          ) : timelineData.length > 0 ? (
                            <div style={{ paddingLeft: '32px', borderLeft: '2px solid var(--border)', marginLeft: '20px' }}>
                              {timelineData.map((item, index) => {
                                const IconComponent = getTimelineIcon(item.field);
                                return (
                                  <div key={item.id} style={{ paddingBottom: index < timelineData.length - 1 ? '20px' : '0' }}>
                                    <div style={{ marginLeft: '-36px', marginBottom: '12px' }}>
                                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--green-100)', border: '2px solid var(--green-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <IconComponent size={16} style={{ color: 'var(--green-600)' }} />
                                      </div>
                                    </div>
                                    <div style={{ fontSize: '13px', color: 'var(--text-3)', marginBottom: '4px' }}>{new Date(item.created_time).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
                                    <div style={{ fontSize: '14px', color: 'var(--text)', marginBottom: '4px' }}>
                                      <span>
                                        {(() => {
                                          const field = item?.field ? String(item.field).trim().toLowerCase() : '';
                                          const act = item?.activity_type ? String(item.activity_type).trim().toLowerCase() : '';

                                          if (act === 'lead_created') return 'Lead created';
                                          if (act === 'note_added' || field === 'note') return 'Note added';
                                          if (act === 'note_updated') return 'Note updated';
                                          if (act === 'task_created' || field === 'task') return 'Task created';
                                          if (act === 'task_updated') return 'Task updated';
                                          if (act === 'deal_created') return 'Deal created';
                                          if (act === 'deal_deleted') return 'Deal deleted';

                                          const map = {
                                            deal_stage: 'Deal Stage',
                                            stage: 'Deal Stage',
                                            deal_name: 'Deal Name',
                                            deal_amount: 'Deal Amount',
                                            amount: 'Deal Amount',
                                            deal_probability: 'Deal Probability',
                                            probability: 'Deal Probability',
                                            deal_type: 'Deal Type',
                                            deal_owner: 'Deal Owner',
                                            deal_close_date: 'Closing Date',
                                            close_date: 'Closing Date',
                                            contact_name: 'Contact Name',
                                            full_name: 'Contact Name',
                                            company_name: 'Company Name',
                                            account_name: 'Account Name',
                                            account_number: 'Account Number',
                                            phone_number: 'Phone Number',
                                            alternate_number: 'Alternate Number',
                                            contact_owner: 'Contact Owner',
                                            owner: 'Contact Owner',
                                            lead_source: 'Lead Source',
                                            lead_status: 'Lead Status',
                                            status: 'Status',
                                            account_type: 'Account Type',
                                            city: 'City',
                                            state: 'State',
                                            country: 'Country',
                                            tags: 'Tags',
                                            description: 'Description'
                                          };

                                          let label = map[field];
                                          if (!label) {
                                            if (field) {
                                              label = field.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                                            } else if (act) {
                                              label = act.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                                            } else {
                                              label = 'Field';
                                            }
                                          }
                                          return `${label} updated`;
                                        })()} by <span style={{ fontWeight: 'bold' }}>{item.changed_by || 'Operation'}</span>
                                      </span>
                                    </div>
                                    <div style={{ fontSize: '13px', color: 'var(--text-3)' }}>
                                      {(() => {
                                        const hasOld = item.old_value !== null && item.old_value !== undefined && String(item.old_value).trim() !== '';
                                        const hasNew = item.new_value !== null && item.new_value !== undefined && String(item.new_value).trim() !== '';
                                        const isNewValueNull = item.new_value === null;

                                        if (item.activity_type === 'deal_deleted') {
                                          return <span>&lsquo;{item.old_value || item.new_value}&rsquo;</span>;
                                        }
                                        if (item.field === 'note' || item.field === 'task') {
                                          return <span>&lsquo;{item.new_value || item.old_value}&rsquo;</span>;
                                        }
                                        // If new_value is explicitly null, display "NULL"
                                        if (isNewValueNull) {
                                          return <span>&lsquo;<strong>NULL</strong>&rsquo;</span>;
                                        }
                                        if (hasOld && hasNew && String(item.old_value).trim() !== String(item.new_value).trim()) {
                                          return <span>From &lsquo;<strong>{item.old_value}</strong>&rsquo; to &lsquo;<strong>{item.new_value}</strong>&rsquo;</span>;
                                        }
                                        if (hasNew) {
                                          return <span>&lsquo;<strong>{item.new_value}</strong>&rsquo;</span>;
                                        }
                                        if (hasOld) {
                                          return <span>&lsquo;<strong>{item.old_value}</strong>&rsquo;</span>;
                                        }
                                        return null;
                                      })()}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-3)' }}>No timeline data available</div>
                          )}
                        </div>
                      )}

                      {activeModalTab === 'notes' && (
                        <div style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px' }}>
                          <div style={{ marginBottom: '16px' }}>
                            <textarea placeholder="Add a Update..." rows={3}
                              value={noteInput}
                              onChange={(e) => setNoteInput(e.target.value)}
                              style={{ width: '100%', padding: '12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '14px', resize: 'vertical', outline: 'none', background: 'var(--surface)', color: 'var(--text)' }} />
                            <button onClick={handleAddNote} disabled={addingNote} style={{ marginTop: '8px', backgroundColor: addingNote ? 'var(--gray-400)' : 'var(--green-600)', color: '#fff', border: 'none', borderRadius: '6px', padding: '8px 16px', fontSize: '13px', fontWeight: '500', cursor: addingNote ? 'not-allowed' : 'pointer' }}>{addingNote ? 'Adding...' : 'Add Update'}</button>
                          </div>
                          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                            {activities.filter(activity => activity.activity_type === 'note' || (activity.message && !activity.task_name)).length > 0 ? (
                              activities.filter(activity => activity.activity_type === 'note' || (activity.message && !activity.task_name)).map((activity) => (
                                <div key={activity.id} style={{ marginBottom: '16px', paddingBottom: '16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                  <div style={{ flex: 1, marginRight: '16px' }}>
                                    <div style={{ fontSize: '13px', color: 'var(--text)', marginBottom: '4px', fontWeight: 'bold' }}>
                                      {activity.created_by || 'Operation'}</div>
                                    <div style={{ fontSize: '10px', color: 'var(--text-3)', marginBottom: '4px' }}>
                                      {activity.created_time ? new Date(activity.created_time).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                                    </div>
                                    {editingNoteId === activity.id ? (
                                      <div style={{ marginTop: '8px' }}>
                                        <textarea
                                          value={editNoteInput}
                                          onChange={(e) => setEditNoteInput(e.target.value)}
                                          rows={2}
                                          style={{ width: '100%', padding: '8px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', outline: 'none', background: 'var(--surface)', color: 'var(--text)' }}
                                        />
                                        <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                                          <button
                                            onClick={async () => {
                                              await handleUpdateNote(activity.id, editNoteInput);
                                              setEditingNoteId(null);
                                            }}
                                            style={{ backgroundColor: 'var(--green-600)', color: '#fff', border: 'none', borderRadius: '4px', padding: '4px 10px', fontSize: '12px', cursor: 'pointer' }}
                                          >Save</button>
                                          <button
                                            onClick={() => setEditingNoteId(null)}
                                            style={{ backgroundColor: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: '4px', padding: '4px 10px', fontSize: '12px', cursor: 'pointer' }}
                                          >Cancel</button>
                                        </div>
                                      </div>
                                    ) : (
                                      <div style={{ fontSize: '15px', color: 'var(--text-3)', fontWeight: '500' }}>{activity.message}</div>
                                    )}
                                  </div>
                                  {editingNoteId !== activity.id && (
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                      <button
                                        onClick={() => { setEditingNoteId(activity.id); setEditNoteInput(activity.message || ''); }}
                                        style={{ backgroundColor: 'var(--green-600)', color: '#fff', border: 'none', borderRadius: '4px', padding: '4px 8px', fontSize: '11px', fontWeight: '500', cursor: 'pointer' }}
                                      >Edit</button>
                                      <button
                                        onClick={() => handleDeleteActivity(activity.id)}
                                        style={{ backgroundColor: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px', padding: '4px 8px', fontSize: '11px', fontWeight: '500', cursor: 'pointer' }}
                                      >Delete</button>
                                    </div>
                                  )}
                                </div>
                              ))
                            ) : (
                              <div style={{ fontSize: '13px', color: 'var(--text-3)' }}>No Updates yet</div>
                            )}
                          </div>
                        </div>
                      )}

                      {activeModalTab === 'activities' && (
                        <div style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', overflow: 'hidden' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border)' }}>
                            <h3 style={{ color: 'var(--text)', fontSize: '14px', fontWeight: '600', margin: 0 }}>Activities</h3>
                            <button onClick={() => setShowCreateTaskModal(true)}
                              style={{ backgroundColor: 'var(--green-600)', color: '#fff', border: 'none', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Plus size={14} /> Task
                            </button>
                          </div>
                          <div style={{ overflowX: 'auto', width: '100%' }}>
                            <table style={{ width: '100%', minWidth: '450px', borderCollapse: 'separate', borderSpacing: '0', fontSize: '13px' }}>
                              <thead>
                                <tr style={{ background: 'var(--gray-100)', borderBottom: '2px solid var(--border)' }}>
                                  {['Task Name', 'Due Date', 'Status', 'Task Owner', 'Actions'].map(h => (
                                    <th key={h} style={{ padding: '10px 8px', textAlign: 'left', fontWeight: '600', color: 'var(--text-3)', fontSize: '12px', whiteSpace: 'nowrap' }}>{h}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {activities.filter(activity => activity.activity_type === 'task' || activity.task_name).map((activity) => (
                                  <tr key={activity.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                    <td style={{ padding: '10px 8px', color: 'var(--text)', whiteSpace: 'nowrap' }}>
                                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                        <span>{activity.task_name}</span>
                                        <FileEdit size={14} style={{ cursor: 'pointer', color: 'var(--text-3)', flexShrink: 0 }} onClick={() => handleEditTask(activity, 'task_name')} title="Edit Task Name" />
                                      </div>
                                    </td>
                                    <td style={{ padding: '10px 8px', color: 'var(--text-3)', fontSize: '12px', whiteSpace: 'nowrap' }}>
                                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                        <span>{activity.due_date ? `${new Date(activity.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}${activity.due_time ? ' ' + activity.due_time : ''}` : '-'}</span>
                                        <FileEdit size={14} style={{ cursor: 'pointer', color: 'var(--text-3)', flexShrink: 0 }} onClick={() => handleEditTask(activity, 'due_date')} title="Edit Due Date" />
                                      </div>
                                    </td>
                                    <td style={{ padding: '10px 8px', whiteSpace: 'nowrap' }}>
                                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                        <span style={{
                                          backgroundColor: activity.status === 'Completed' ? '#d1fae5' : '#fef3c7',
                                          color: activity.status === 'Completed' ? '#047857' : '#b45309',
                                          padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '500'
                                        }}>{activity.status || 'In Progress'}</span>
                                        <FileEdit size={14} style={{ cursor: 'pointer', color: 'var(--text-3)', flexShrink: 0 }} onClick={() => handleEditTask(activity, 'status')} title="Edit Status" />
                                      </div>
                                    </td>
                                    <td style={{ padding: '10px 8px', color: 'var(--text)', whiteSpace: 'nowrap' }}>{activity.task_owner || activity.created_by || '-'}</td>
                                    <td style={{ padding: '10px 8px', whiteSpace: 'nowrap' }}>
                                      <button onClick={() => handleDeleteActivity(activity.id)} style={{ backgroundColor: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px', padding: '4px 8px', fontSize: '11px', fontWeight: '500', cursor: 'pointer' }}>Delete</button>
                                    </td>
                                  </tr>
                                ))}
                                {activities.filter(activity => activity.activity_type === 'task' || activity.task_name).length === 0 && (
                                  <tr>
                                    <td colSpan="5" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-3)' }}>No tasks yet</td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {activeModalTab === 'pipelines' && (
                        <div style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', overflow: 'hidden' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border)' }}>
                            {(() => {
                              const currentUserName = getApiUserName(user);
                              const targetOpp = opportunities.find(o => String(o.id) === String(selectedUser?.id)) || selectedUser;
                              const oppContactOwner = targetOpp?.contactOwner || targetOpp?.owner || targetOpp?.contact_owner || targetOpp?.owner_name || '';
                              const canAddDeal = canModifyLead(currentUserName, oppContactOwner);
                              return canAddDeal ? (
                                <button onClick={() => setShowCreateDealModal(true)}
                                  style={{ backgroundColor: 'var(--green-600)', color: '#fff', border: 'none', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <Plus size={14} /> Deal
                                </button>
                              ) : null;
                            })()}
                          </div>
                          <div style={{ overflowX: 'auto', width: '100%' }}>
                            <table style={{ width: '100%', minWidth: '450px', borderCollapse: 'separate', borderSpacing: '0', fontSize: '13px' }}>
                              <thead>
                                <tr style={{ background: 'var(--gray-100)', borderBottom: '2px solid var(--border)' }}>
                                  {(isOperationRole
                                    ? ['Deal Name', 'Amount', 'Stage', 'Probability', 'Closing Date']
                                    : ['Deal Name', 'Amount', 'Stage', 'Closing Date']
                                  ).map(h => (
                                    <th key={h} style={{ padding: '10px 8px', textAlign: 'left', fontWeight: '600', color: 'var(--text-3)', fontSize: '12px', whiteSpace: 'nowrap' }}>{h}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {dealsLoading ? (
                                  <tr>
                                    <td colSpan={isOperationRole ? 5 : 4} style={{ padding: '20px', textAlign: 'center', color: 'var(--text-3)' }}>Loading deals...</td>
                                  </tr>
                                ) : dealsData.length === 0 ? (
                                  <tr>
                                    <td colSpan={isOperationRole ? 5 : 4} style={{ padding: '20px', textAlign: 'center', color: 'var(--text-3)' }}>No deals yet</td>
                                  </tr>
                                ) : (
                                  dealsData.map(deal => (
                                    <tr key={deal.deal_id} style={{ borderBottom: '1px solid var(--border)' }}>
                                      <td style={{ padding: '10px 8px', color: 'var(--text)', whiteSpace: 'nowrap' }}>
                                        <span
                                          style={{ color: 'var(--blue-600)', cursor: 'pointer', textDecoration: 'underline' }}
                                          onClick={() => {
                                            setSelectedDeal({
                                              deal_id: deal.deal_id,
                                              deal_name: deal.deal_name,
                                              contact_name: selectedUser?.contactName || '',
                                              amount: `₹${deal.deal_amount}`,
                                              closing_date: deal.deal_close_date ? new Date(deal.deal_close_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-',
                                              description: deal.description || '',
                                              deal_type: deal.deal_type || '',
                                              deal_stage: deal.deal_stage || '',
                                              contact_owner: deal.deal_owner || '',
                                              probability: deal.deal_probability !== undefined && deal.deal_probability !== null && deal.deal_probability !== '' ? `${deal.deal_probability}%` : '-',
                                              expected_revenue: deal.expected_revenue !== undefined && deal.expected_revenue !== null && deal.expected_revenue !== '' ? `₹${parseFloat(deal.expected_revenue).toLocaleString()}` : '-',
                                              account_name: deal.account_name || '',
                                              account_number: deal.account_number || '',
                                              created_time: deal.created_time || '',
                                              created_by: deal.created_by || ''
                                            });
                                            setShowDealInfoModal(true);
                                          }}
                                        >
                                          {deal.deal_name}
                                        </span>
                                      </td>
                                      <td style={{ padding: '10px 8px', color: 'var(--text)', whiteSpace: 'nowrap' }}>₹{deal.deal_amount}</td>
                                      <td style={{ padding: '10px 8px', whiteSpace: 'nowrap' }}>
                                        <span style={{ backgroundColor: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '500' }}>
                                          {deal.deal_stage}
                                        </span>
                                      </td>
                                      {isOperationRole && (
                                        <td style={{ padding: '10px 8px', color: 'var(--text)', whiteSpace: 'nowrap' }}>{deal.deal_probability}%</td>
                                      )}
                                      <td style={{ padding: '10px 8px', color: 'var(--text-3)', fontSize: '12px', whiteSpace: 'nowrap' }}>
                                        {deal.deal_close_date ? new Date(deal.deal_close_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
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
                  </div>{/* end right panel */}
                </div>
              </div>
            </div>
          )}

          {/* â”€â”€ Create Deal Modal â”€â”€ */}
          {showCreateDealModal && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1001 }}>
              <div style={{ position: 'relative', background: 'var(--surface)', borderRadius: '12px', width: '650px', maxWidth: '92%', maxHeight: '90vh', overflow: 'hidden', boxShadow: '0 20px 25px rgba(0,0,0,0.15)', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: 'var(--text)' }}>Create Deal</h3>
                  <button onClick={() => setShowCreateDealModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', padding: '4px' }}>
                    <X size={20} />
                  </button>
                </div>
                <div style={{ padding: '24px', maxHeight: 'calc(90vh - 140px)', overflowY: 'auto' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500', marginBottom: '6px' }}>
                        Deal Name<span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span>
                      </label>
                      <input type="text" value={dealName} onChange={(e) => setDealName(e.target.value)} placeholder="Enter deal name"
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500', marginBottom: '6px' }}>Closing Date<span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span></label>
                      <input type="date" value={dealClosingDate} onChange={(e) => setDealClosingDate(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500', marginBottom: '6px' }}>Stage <span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span></label>
                      <select value={dealStage} onChange={(e) => setDealStage(e.target.value)} style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)', cursor: 'pointer' }}>
                        <option value="">Choose a stage</option>
                        {predefinedDealStages.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500', marginBottom: '6px' }}>Deal Type<span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span></label>
                      <select value={dealType} onChange={(e) => setDealType(e.target.value)} style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)', cursor: 'pointer' }}>
                        <option value="">Choose a deal type</option>
                        {['Trial', 'Starter', 'Growth', 'Enterprises'].map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500', marginBottom: '6px' }}>Amount</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', fontSize: '13px', fontWeight: '500' }}>₹</span>
                        <input type="text" value={dealAmount} onChange={(e) => setDealAmount(e.target.value)} placeholder="0.00" style={{ width: '100%', padding: '8px 12px 8px 32px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }} />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500', marginBottom: '6px' }}>Description</label>
                      <textarea value={dealDescription} onChange={(e) => setDealDescription(e.target.value)} placeholder="A few words about this deal" rows={4}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', resize: 'vertical', backgroundColor: 'var(--surface)', color: 'var(--text)', fontFamily: 'inherit' }} />
                    </div>
                  </div>
                </div>
                <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '12px', backgroundColor: 'var(--surface)', flexShrink: 0 }}>
                  <button
                    onClick={() => {
                      if (isCreatingDeal) return;
                      setShowCreateDealModal(false);
                      setDealName('');
                      setDealClosingDate('');
                      setDealStage('');
                      setDealAmount('');
                      setDealProbability('');
                      setDealDescription('');
                      setDealType('');
                    }}
                    disabled={isCreatingDeal}
                    style={{
                      backgroundColor: 'var(--surface)',
                      color: 'var(--text)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r)',
                      padding: '8px 16px',
                      fontSize: '13px',
                      fontWeight: '500',
                      cursor: isCreatingDeal ? 'not-allowed' : 'pointer',
                      opacity: isCreatingDeal ? 0.5 : 1
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      if (isCreatingDeal) return;
                      if (!dealName || !dealClosingDate || !dealStage || !dealType) {
                        toast.error('Please fill in all mandatory fields');
                        return;
                      }
                      // Prevent creating deals directly with Invoice or Paid stage
                      if (dealStage === 'Invoiced' || dealStage === 'Paid') {
                        toast.error('Deals cannot be created directly with Invoice or Paid stage. Please choose another stage.');
                        return;
                      }

                      // Check if user can add deal to this opportunity based on contact owner
                      const currentUserName = getApiUserName(user);
                      const targetOpp = opportunities.find(o => String(o.id) === String(selectedUser?.id)) || selectedUser;
                      const oppContactOwner = targetOpp?.contactOwner || targetOpp?.owner || targetOpp?.contact_owner || targetOpp?.owner_name || '';
                      if (!canModifyLead(currentUserName, oppContactOwner)) {
                        toast.error('You can only add deals to opportunities where you are the contact owner');
                        return;
                      }

                      if (dealName && dealClosingDate && dealStage && dealType) {
                        setIsCreatingDeal(true);
                        try {
                          toast.loading('Creating deal...');
                          const apiUrl = import.meta.env.VITE_CREATE_DEAL_API_URL;

                          if (!apiUrl) {
                            toast.dismiss();
                            toast.error('Create Deal API URL not configured');
                            setIsCreatingDeal(false);
                            return;
                          }

                          const requestBody = {
                            account_id: selectedUser?.id?.toString() || '',
                            deal_name: dealName,
                            deal_amount: dealAmount || '0',
                            deal_probability: dealProbability || '0',
                            deal_stage: dealStage,
                            deal_close_date: dealClosingDate || '',
                            deal_type: dealType || 'New Business',
                            description: dealDescription || '',
                            user: currentUserName,
                            previous_stage: null
                          };



                          const response = await fetch(apiUrl, {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json'
                            },
                            body: JSON.stringify(requestBody)
                          });

                          if (!response.ok) {
                            const errorText = await response.text();
                            console.error('HTTP Error:', errorText);
                            throw new Error(`HTTP error! status: ${response.status}`);
                          }

                          const result = await response.json();

                          toast.dismiss();
                          toast.success('Deal created successfully');
                          setDealCounts(prev => ({ ...prev, [selectedUser?.id]: (prev[selectedUser?.id] || 0) + 1 }));

                          // Close BOTH Create Deal Modal AND Opportunity Details modal so user returns to previous view
                          setShowCreateDealModal(false);
                          setShowUserModal(false);
                          setSelectedUser(null);

                          setDealName('');
                          setDealClosingDate('');
                          setDealStage('');
                          setDealAmount('');
                          setDealProbability('');
                          setDealDescription('');
                          setDealType('');
                          fetchDeals(selectedUser?.id);
                          await fetchAllKanbanDeals();
                          setKanbanUpdateTimestamp(Date.now());

                        } catch (err) {
                          console.error('Error creating deal:', err);
                          toast.dismiss();
                          toast.error('Failed to create deal');
                        } finally {
                          setIsCreatingDeal(false);
                        }
                      } else {
                        toast.error('Please fill in required fields');
                      }
                    }}
                    disabled={isCreatingDeal}
                    style={{
                      background: isCreatingDeal ? '#9ca3af' : 'var(--green-600)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 'var(--r)',
                      padding: '8px 20px',
                      fontSize: '13px',
                      fontWeight: '500',
                      cursor: isCreatingDeal ? 'not-allowed' : 'pointer',
                      boxShadow: isCreatingDeal ? 'none' : '0 4px 6px -1px rgba(16,185,129,0.2)',
                      opacity: isCreatingDeal ? 0.6 : 1
                    }}
                  >
                    {isCreatingDeal ? 'Creating deal...' : 'Save Deal'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* â”€â”€ Deal Information Modal â”€â”€ */}
          {showDealInfoModal && selectedDeal && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1001 }}>
              <div style={{ backgroundColor: 'var(--surface)', borderRadius: 'var(--r)', maxWidth: '900px', width: '92%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
                {/* Modal header */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '24px 24px 16px',
                  borderBottom: '1px solid var(--border)'
                }}>
                  <h2 style={{
                    margin: 0,
                    fontSize: '20px',
                    fontWeight: '700',
                    color: 'var(--text)',
                    fontFamily: 'var(--font-display)'
                  }}>
                    Deal Information
                  </h2>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {selectedDeal.deal_stage === 'Paid' && !isDealAssignedToGreenTeam(selectedDeal) && (
                      <button
                        onClick={() => setShowPaidDealForm(true)}
                        style={{
                          padding: '8px 16px',
                          background: '#dcfce7',
                          color: '#16a34a',
                          border: 'none',
                          borderRadius: 'var(--r)',
                          cursor: 'pointer',
                          fontSize: '14px',
                          fontWeight: '500'
                        }}
                      >
                        Assign to Green Team
                      </button>
                    )}
                    {selectedDeal.deal_stage === 'Paid' && isDealAssignedToGreenTeam(selectedDeal) && (
                      <button
                        onClick={() => fetchGreenTeamAssignmentDetails(selectedDeal.deal_id || selectedDeal.id)}
                        disabled={loadingGreenTeamDetails}
                        style={{
                          padding: '8px 16px',
                          background: loadingGreenTeamDetails ? '#e5e7eb' : '#dcfce7',
                          color: loadingGreenTeamDetails ? '#6b7280' : '#16a34a',
                          border: loadingGreenTeamDetails ? '1px solid #d1d5db' : '1px solid #86efac',
                          borderRadius: 'var(--r)',
                          fontSize: '14px',
                          fontWeight: '500',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          cursor: loadingGreenTeamDetails ? 'not-allowed' : 'pointer',
                          transition: 'all 0.2s',
                          opacity: loadingGreenTeamDetails ? 0.7 : 1
                        }}
                        onMouseEnter={(e) => {
                          if (!loadingGreenTeamDetails) {
                            e.target.style.background = '#bbf7d0';
                            e.target.style.borderColor = '#16a34a';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!loadingGreenTeamDetails) {
                            e.target.style.background = '#dcfce7';
                            e.target.style.borderColor = '#86efac';
                          }
                        }}
                      >
                        {loadingGreenTeamDetails ? (
                          <>
                            <div style={{
                              width: '16px',
                              height: '16px',
                              border: '2px solid #6b7280',
                              borderTop: '2px solid transparent',
                              borderRadius: '50%',
                              animation: 'spin 1s linear infinite',
                              '@keyframes spin': {
                                '0%': { transform: 'rotate(0deg)' },
                                '100%': { transform: 'rotate(360deg)' }
                              }
                            }} />
                            <span>Loading...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle size={16} />
                            <span>{getGreenTeamButtonText(getDealCurrentStage(selectedDeal))}</span>
                          </>
                        )}
                      </button>
                    )}
                    {!isAccountsUser && (
                      <>
                    <style>{`
                      @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                      }
                    `}</style>
                    <button
                      onClick={() => { setDealToDelete(selectedDeal); setShowDeleteDealModal(true); }}
                      style={{
                        padding: '8px 16px',
                        background: '#fee2e2',
                        color: '#dc2626',
                        border: 'none',
                        borderRadius: 'var(--r)',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '500'
                      }}
                    >
                      Delete Deal
                    </button>
                      </>
                    )}
                    <button
                      onClick={() => { setShowDealInfoModal(false); setSelectedDeal(null); setEditingDealField(null); setEditDealValue(''); }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-3)',
                        cursor: 'pointer',
                        padding: '4px'
                      }}
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>

                {/* Modal body: single column layout for deal info */}
                <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
                  <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>

                    {/* Deal Details Section */}
                    <div style={{
                      marginBottom: '24px',
                      padding: '8px 12px',
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r)'
                    }}>
                      <h3 style={{
                        margin: '0 0 16px 0',
                        color: 'var(--text)',
                        fontSize: '14px',
                        fontWeight: '600',
                        borderBottom: '1px solid var(--border-soft)',
                        paddingBottom: '8px'
                      }}>
                        Deal Details
                      </h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <EditableDealField label="Deal Name" required={true} value={selectedDeal.deal_name} fieldName="deal_name" />
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Contact Name</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '12px',
                            color: 'var(--text)'
                          }}>{selectedDeal.contact_name}</div>
                        </div>
                        <div>
                          <label style={{
                            display: 'block',
                            marginBottom: '4px',
                            color: 'var(--text-3)',
                            fontSize: '12px'
                          }}>
                            Account Name
                          </label>

                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '12px',
                            color: 'var(--text)'
                          }}>
                            {selectedDeal.account_name || '-'}
                          </div>
                        </div>
                        <EditableDealField label="Amount" value={selectedDeal.amount?.replace('₹', '') || ''} fieldName="deal_amount" type="number" />
                        {user?.role?.toLowerCase().trim() === 'sales' ? (
                          <div>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>
                              Closing Date<span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span>
                            </label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '12px',
                              color: 'var(--text)'
                            }}>{selectedDeal.closing_date !== '-' ? selectedDeal.closing_date : '-'}</div>
                          </div>
                        ) : (
                          <EditableDealField label="Closing Date" required={true} value={selectedDeal.closing_date !== '-' ? selectedDeal.closing_date : ''} fieldName="deal_close_date" type="date" />
                        )}
                        <EditableDealField label="Deal Type" required={true} value={selectedDeal.deal_type || ''} fieldName="deal_type" type="select" options={predefinedDealTypes} />
                        <EditableDealField label="Deal Stage" required={true} value={selectedDeal.deal_stage || ''} fieldName="deal_stage" type="select" options={predefinedDealStages} />
                        {(user?.role?.toLowerCase().trim() === 'operation' || user?.role?.toLowerCase().trim() === 'operations') ? (
                          <EditableDealField label="Deal Owner" value={selectedDeal.contact_owner || ''} fieldName="contact_owner" type="select" options={getContactOwnerOptions()} />
                        ) : (
                          <div>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Deal Owner</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '12px',
                              color: 'var(--text)'
                            }}>{selectedDeal.contact_owner || '-'}</div>
                          </div>
                        )}

                        {isOperationRole && (
                          <>
                            <EditableDealField label="Deal Probability" required={true} value={selectedDeal.probability?.replace('%', '') || ''} fieldName="deal_probability" type="number" />
                            <div>
                              <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Expected Revenue</label>
                              <div style={{
                                padding: '8px 12px',
                                background: 'var(--gray-100)',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '12px',
                                color: 'var(--text)'
                              }}>
                                {selectedDeal.expected_revenue && selectedDeal.expected_revenue !== '-' ? selectedDeal.expected_revenue : (() => {
                                  const amt = parseFloat(String(selectedDeal.amount || '0').replace(/[^\d.-]/g, '')) || 0;
                                  const prob = parseFloat(String(selectedDeal.probability || '0').replace(/[^\d.-]/g, '')) || 0;
                                  return `₹${Math.round(amt * (prob / 100)).toLocaleString()}`;
                                })()}
                              </div>
                            </div>
                          </>
                        )}

                        {isOperationRole ? (
                          <EditableDealField label="Created Time" value={selectedDeal.created_time || ''} fieldName="created_time" type="datetime-local" />
                        ) : (
                          <div>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Created Time</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '12px',
                              color: 'var(--text)'
                            }}>{selectedDeal.created_time || '-'}</div>
                          </div>
                        )}
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Created By</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '12px',
                            color: 'var(--text)'
                          }}>{selectedDeal.created_by || '-'}</div>
                        </div>

                        {(selectedDeal.deal_stage === 'Paid' || selectedDeal.payment_received_time) && (
                          isOperationRole ? (
                            <EditableDealField label="Payment Date" value={selectedDeal.payment_received_time || ''} fieldName="payment_received_time" type="datetime-local" />
                          ) : (
                            <div>
                              <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Payment Date</label>
                              <div style={{
                                padding: '8px 12px',
                                background: 'var(--gray-100)',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '12px',
                                color: 'var(--text)'
                              }}>{selectedDeal.payment_received_time || '-'}</div>
                            </div>
                          )
                        )}

                        {(selectedDeal.deal_stage === 'Invoiced' || selectedDeal.deal_stage === 'Paid' || selectedDeal.invoice_received_time) && (
                          isOperationRole ? (
                            <EditableDealField label="Invoice Date" value={selectedDeal.invoice_received_time || ''} fieldName="invoice_received_time" type="datetime-local" />
                          ) : (
                            <div>
                              <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Invoice Date</label>
                              <div style={{
                                padding: '8px 12px',
                                background: 'var(--gray-100)',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '12px',
                                color: 'var(--text)'
                              }}>{selectedDeal.invoice_received_time || '-'}</div>
                            </div>
                          )
                        )}

                        {(selectedDeal.deal_stage === 'Invoiced' || selectedDeal.deal_stage === 'Paid' || selectedDeal.tax_amount) && (
                          <div>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Tax Amount</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '12px',
                              color: 'var(--text)'
                            }}>{selectedDeal.tax_amount ? `₹${parseFloat(selectedDeal.tax_amount).toLocaleString('en-IN')}` : '-'}</div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Description Section */}
                    <div style={{
                      marginBottom: '24px',
                      padding: '8px 12px',
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r)'
                    }}>
                      <h3 style={{
                        margin: '0 0 16px 0',
                        color: 'var(--text)',
                        fontSize: '14px',
                        fontWeight: '600',
                        borderBottom: '1px solid var(--border-soft)',
                        paddingBottom: '8px'
                      }}>
                        Description
                      </h3>
                      <EditableDealField label="Description" value={selectedDeal?.description || ''} fieldName="description" type="textarea" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* â”€â”€ Delete Deal Confirmation Modal â”€â”€ */}
          {showDeleteDealModal && dealToDelete && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1002 }}>
              <div style={{ backgroundColor: '#fff', borderRadius: '16px', maxWidth: '400px', width: '90%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
                <div style={{ padding: '24px', textAlign: 'center' }}>
                  <div style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6" />
                    </svg>
                  </div>
                  <h3 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: '700', color: '#0f172a' }}>Delete Deal?</h3>
                  <p style={{ margin: '0 0 24px', fontSize: '14px', color: '#64748b', lineHeight: '1.5' }}>
                    Are you sure you want to delete <strong>{dealToDelete.deal_name}</strong>? This action cannot be undone.
                  </p>
                  <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                    <button onClick={() => { if (isDeletingDealState) return; setShowDeleteDealModal(false); setDealToDelete(null); }} disabled={isDeletingDealState} style={{ backgroundColor: '#fff', color: '#475569', border: '2px solid #e2e8f0', borderRadius: '10px', padding: '10px 24px', fontSize: '14px', fontWeight: '600', cursor: isDeletingDealState ? 'not-allowed' : 'pointer', opacity: isDeletingDealState ? 0.5 : 1 }}>Cancel</button>
                    <button onClick={handleDeleteDeal} disabled={isDeletingDealState} style={{ backgroundColor: isDeletingDealState ? '#ef4444' : '#dc2626', color: '#fff', border: 'none', borderRadius: '10px', padding: '10px 24px', fontSize: '14px', fontWeight: '600', cursor: isDeletingDealState ? 'not-allowed' : 'pointer', opacity: isDeletingDealState ? 0.6 : 1 }}>{isDeletingDealState ? 'Deleting...' : 'Delete'}</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Paid Deal Form Modal */}
          {showPaidDealForm && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1003 }}>
              <div style={{ backgroundColor: 'var(--surface)', borderRadius: 'var(--r)', maxWidth: '500px', width: '92%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '24px 24px 16px',
                  borderBottom: '1px solid var(--border)'
                }}>
                  <h2 style={{
                    margin: 0,
                    fontSize: '18px',
                    fontWeight: '700',
                    color: 'var(--text)',
                    fontFamily: 'var(--font-display)'
                  }}>
                    Assign to Green Team
                  </h2>
                  <button
                    onClick={() => { setShowPaidDealForm(false); setPaidDealFormData({ type: '', adminNumber: '', farmerNumber: '', totalAcres: '', plan: '', adminName: '', farmerName: '', description: '' }); }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-3)',
                      cursor: 'pointer',
                      padding: '4px'
                    }}
                  >
                    <X size={20} />
                  </button>
                </div>
                <div style={{ padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                      Type <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                      <div
                        onClick={() => setPaidDealFormData({ ...paidDealFormData, type: 'Admin' })}
                        style={{
                          padding: '12px',
                          border: paidDealFormData.type === 'Admin' ? '2px solid var(--green-600)' : '1px solid var(--border)',
                          borderRadius: 'var(--r)',
                          fontSize: '13px',
                          backgroundColor: paidDealFormData.type === 'Admin' ? 'var(--green-50)' : 'var(--surface)',
                          color: 'var(--text)',
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.2s'
                        }}
                      >
                        Create Admin Account
                      </div>
                      <div
                        onClick={() => setPaidDealFormData({ ...paidDealFormData, type: 'Partner' })}
                        style={{
                          padding: '12px',
                          border: paidDealFormData.type === 'Partner' ? '2px solid var(--green-600)' : '1px solid var(--border)',
                          borderRadius: 'var(--r)',
                          fontSize: '13px',
                          backgroundColor: paidDealFormData.type === 'Partner' ? 'var(--green-50)' : 'var(--surface)',
                          color: 'var(--text)',
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.2s'
                        }}
                      >
                        Create Partner Account
                      </div>
                      <div
                        onClick={() => setPaidDealFormData({ ...paidDealFormData, type: 'Whilelable' })}
                        style={{
                          padding: '12px',
                          border: paidDealFormData.type === 'Whilelable' ? '2px solid var(--green-600)' : '1px solid var(--border)',
                          borderRadius: 'var(--r)',
                          fontSize: '13px',
                          backgroundColor: paidDealFormData.type === 'Whilelable' ? 'var(--green-50)' : 'var(--surface)',
                          color: 'var(--text)',
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.2s'
                        }}
                      >
                        Whilelable Client
                      </div>
                      <div
                        onClick={() => setPaidDealFormData({ ...paidDealFormData, type: 'Api' })}
                        style={{
                          padding: '12px',
                          border: paidDealFormData.type === 'Api' ? '2px solid var(--green-600)' : '1px solid var(--border)',
                          borderRadius: 'var(--r)',
                          fontSize: '13px',
                          backgroundColor: paidDealFormData.type === 'Api' ? 'var(--green-50)' : 'var(--surface)',
                          color: 'var(--text)',
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.2s'
                        }}
                      >
                        API Creation
                      </div>
                      <div
                        onClick={() => setPaidDealFormData({ ...paidDealFormData, type: 'Other Project' })}
                        style={{
                          padding: '12px',
                          border: paidDealFormData.type === 'Other Project' ? '2px solid var(--green-600)' : '1px solid var(--border)',
                          borderRadius: 'var(--r)',
                          fontSize: '13px',
                          backgroundColor: paidDealFormData.type === 'Other Project' ? 'var(--green-50)' : 'var(--surface)',
                          color: 'var(--text)',
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.2s',
                          gridColumn: 'span 2'
                        }}
                      >
                        Other Project
                      </div>
                    </div>
                  </div>
                  {paidDealFormData.type === 'Admin' && (
                    <>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Admin Name <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.adminName}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, adminName: e.target.value })}
                          placeholder="Enter admin name"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Admin Number <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.adminNumber}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, adminNumber: e.target.value })}
                          placeholder="Enter admin number"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Farmer Name <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.farmerName}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, farmerName: e.target.value })}
                          placeholder="Enter farmer name"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Farmer Number <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.farmerNumber}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, farmerNumber: e.target.value })}
                          placeholder="Enter farmer number"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Plan & Acres <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text)', minWidth: '70px' }}>1 month:</span>
                            <input
                              type="number"
                              value={paidDealFormData.plan1MonthAcres || ''}
                              onChange={(e) => setPaidDealFormData({ ...paidDealFormData, plan1MonthAcres: e.target.value })}
                              placeholder="Enter acres"
                              min="0"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                outline: 'none',
                                backgroundColor: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text)', minWidth: '70px' }}>6 months:</span>
                            <input
                              type="number"
                              value={paidDealFormData.plan6MonthsAcres || ''}
                              onChange={(e) => setPaidDealFormData({ ...paidDealFormData, plan6MonthsAcres: e.target.value })}
                              placeholder="Enter acres"
                              min="0"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                outline: 'none',
                                backgroundColor: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text)', minWidth: '70px' }}>12 months:</span>
                            <input
                              type="number"
                              value={paidDealFormData.plan12MonthsAcres || ''}
                              onChange={(e) => setPaidDealFormData({ ...paidDealFormData, plan12MonthsAcres: e.target.value })}
                              placeholder="Enter acres"
                              min="0"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                outline: 'none',
                                backgroundColor: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                  {paidDealFormData.type === 'Partner' && (
                    <>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Partner Name <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.partnerName}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, partnerName: e.target.value })}
                          placeholder="Enter partner name"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Partner Number <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.partnerNumber}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, partnerNumber: e.target.value })}
                          placeholder="Enter partner number"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Plan & Acres <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text)', minWidth: '70px' }}>1 month:</span>
                            <input
                              type="number"
                              value={paidDealFormData.plan1MonthAcres || ''}
                              onChange={(e) => setPaidDealFormData({ ...paidDealFormData, plan1MonthAcres: e.target.value })}
                              placeholder="Enter acres"
                              min="0"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                outline: 'none',
                                backgroundColor: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text)', minWidth: '70px' }}>6 months:</span>
                            <input
                              type="number"
                              value={paidDealFormData.plan6MonthsAcres || ''}
                              onChange={(e) => setPaidDealFormData({ ...paidDealFormData, plan6MonthsAcres: e.target.value })}
                              placeholder="Enter acres"
                              min="0"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                outline: 'none',
                                backgroundColor: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text)', minWidth: '70px' }}>12 months:</span>
                            <input
                              type="number"
                              value={paidDealFormData.plan12MonthsAcres || ''}
                              onChange={(e) => setPaidDealFormData({ ...paidDealFormData, plan12MonthsAcres: e.target.value })}
                              placeholder="Enter acres"
                              min="0"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                outline: 'none',
                                backgroundColor: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                  {paidDealFormData.type === 'Whilelable' && (
                    <>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Register Number <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.registerNumber}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, registerNumber: e.target.value })}
                          placeholder="Enter register number"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Mail ID <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="email"
                          value={paidDealFormData.mailId}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, mailId: e.target.value })}
                          placeholder="Enter mail id"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Application Name <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.applicationName}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, applicationName: e.target.value })}
                          placeholder="Enter application name"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Website
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.website}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, website: e.target.value })}
                          placeholder="Enter website (optional)"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Plan & Acres <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text)', minWidth: '70px' }}>1 month:</span>
                            <input
                              type="number"
                              value={paidDealFormData.plan1MonthAcres || ''}
                              onChange={(e) => setPaidDealFormData({ ...paidDealFormData, plan1MonthAcres: e.target.value })}
                              placeholder="Enter acres"
                              min="0"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                outline: 'none',
                                backgroundColor: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text)', minWidth: '70px' }}>6 months:</span>
                            <input
                              type="number"
                              value={paidDealFormData.plan6MonthsAcres || ''}
                              onChange={(e) => setPaidDealFormData({ ...paidDealFormData, plan6MonthsAcres: e.target.value })}
                              placeholder="Enter acres"
                              min="0"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                outline: 'none',
                                backgroundColor: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text)', minWidth: '70px' }}>12 months:</span>
                            <input
                              type="number"
                              value={paidDealFormData.plan12MonthsAcres || ''}
                              onChange={(e) => setPaidDealFormData({ ...paidDealFormData, plan12MonthsAcres: e.target.value })}
                              placeholder="Enter acres"
                              min="0"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                outline: 'none',
                                backgroundColor: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                  {paidDealFormData.type === 'Api' && (
                    <>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Admin Name <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.adminName}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, adminName: e.target.value })}
                          placeholder="Enter admin name"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Admin Number <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.adminNumber}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, adminNumber: e.target.value })}
                          placeholder="Enter admin number"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Farmer Name <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.farmerName}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, farmerName: e.target.value })}
                          placeholder="Enter farmer name"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Farmer Number <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          value={paidDealFormData.farmerNumber}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, farmerNumber: e.target.value })}
                          placeholder="Enter farmer number"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Plan & Acres <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text)', minWidth: '70px' }}>1 month:</span>
                            <input
                              type="number"
                              value={paidDealFormData.plan1MonthAcres || ''}
                              onChange={(e) => setPaidDealFormData({ ...paidDealFormData, plan1MonthAcres: e.target.value })}
                              placeholder="Enter acres"
                              min="0"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                outline: 'none',
                                backgroundColor: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text)', minWidth: '70px' }}>6 months:</span>
                            <input
                              type="number"
                              value={paidDealFormData.plan6MonthsAcres || ''}
                              onChange={(e) => setPaidDealFormData({ ...paidDealFormData, plan6MonthsAcres: e.target.value })}
                              placeholder="Enter acres"
                              min="0"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                outline: 'none',
                                backgroundColor: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text)', minWidth: '70px' }}>12 months:</span>
                            <input
                              type="number"
                              value={paidDealFormData.plan12MonthsAcres || ''}
                              onChange={(e) => setPaidDealFormData({ ...paidDealFormData, plan12MonthsAcres: e.target.value })}
                              placeholder="Enter acres"
                              min="0"
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                outline: 'none',
                                backgroundColor: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                  {paidDealFormData.type === 'Other Project' && (
                    <>
                      <div>
                        <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                          Total Acres <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="number"
                          value={paidDealFormData.totalAcres}
                          onChange={(e) => setPaidDealFormData({ ...paidDealFormData, totalAcres: e.target.value })}
                          placeholder="Enter total acres"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)' }}
                        />
                      </div>
                    </>
                  )}
                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500' }}>
                      Description
                    </label>
                    <textarea
                      value={paidDealFormData.description}
                      onChange={(e) => setPaidDealFormData({ ...paidDealFormData, description: e.target.value })}
                      placeholder="Enter description (optional)"
                      rows={4}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--r)',
                        fontSize: '13px',
                        outline: 'none',
                        resize: 'vertical',
                        backgroundColor: 'var(--surface)',
                        color: 'var(--text)',
                        fontFamily: 'inherit'
                      }}
                    />
                  </div>
                </div>
                <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                  <button
                    onClick={() => { setShowPaidDealForm(false); setPaidDealFormData({ type: '', adminNumber: '', farmerNumber: '', totalAcres: '', plan: '', adminName: '', farmerName: '', description: '', partnerName: '', partnerNumber: '', registerNumber: '', mailId: '', applicationName: '', website: '', plan1MonthAcres: '', plan6MonthsAcres: '', plan12MonthsAcres: '' }); }}
                    style={{ backgroundColor: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 'var(--r)', padding: '8px 16px', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handlePaidDealFormSubmit}
                    style={{ backgroundColor: 'var(--green-600)', color: 'white', border: 'none', borderRadius: 'var(--r)', padding: '8px 16px', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}
                  >
                    Submit
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Green Team Assignment Details Modal */}
          {showGreenTeamAssignmentDetails && greenTeamAssignmentDetails && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1001 }}>
              <div style={{ backgroundColor: 'var(--surface)', borderRadius: 'var(--r)', maxWidth: '700px', width: '92%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
                {/* Modal header */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '24px 24px 16px',
                  borderBottom: '1px solid var(--border)'
                }}>
                  <h2 style={{
                    margin: 0,
                    fontSize: '20px',
                    fontWeight: '700',
                    color: 'var(--text)',
                    fontFamily: 'var(--font-display)'
                  }}>
                    Green Team Assignment Details
                  </h2>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      onClick={() => {
                        setShowGreenTeamAssignmentDetails(false);
                        setGreenTeamAssignmentDetails(null);
                        setIsEditingGreenTeamDetails(false);
                        setEditingGreenTeamDetails({});
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-3)',
                        cursor: 'pointer',
                        padding: '4px'
                      }}
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>

                {/* Modal body */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>


                  {/* Assignment Details Section */}
                  <div style={{
                    padding: '16px',
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r)'
                  }}>
                    <h3 style={{
                      margin: '0 0 16px 0',
                      color: 'var(--text)',
                      fontSize: '14px',
                      fontWeight: '600',
                      borderBottom: '1px solid var(--border-soft)',
                      paddingBottom: '8px'
                    }}>
                      Assignment Details
                    </h3>

                    {/* Type-specific display logic */}
                    {(greenTeamAssignmentDetails.type === 'Admin' || greenTeamAssignmentDetails.type === 'Api') ? (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Type</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)',
                            textTransform: 'capitalize'
                          }}>{greenTeamAssignmentDetails.type || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Assigned Date</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.assigned_date || greenTeamAssignmentDetails.created_at ? formatDateSafe(greenTeamAssignmentDetails.assigned_date || greenTeamAssignmentDetails.created_at) : '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Admin Name</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.admin_name || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Admin Number</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.admin_number || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Farmer Name</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.farmer_name || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Farmer Number</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.farmer_number || '-'}</div>
                        </div>
                        {greenTeamAssignmentDetails.plan_1_month_acres && (
                          <div>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan 1 Month Acres</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              color: 'var(--text)'
                            }}>{greenTeamAssignmentDetails.plan_1_month_acres}</div>
                          </div>
                        )}
                        {greenTeamAssignmentDetails.plan_6_months_acres && (
                          <div>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan 6 Months Acres</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              color: 'var(--text)'
                            }}>{greenTeamAssignmentDetails.plan_6_months_acres}</div>
                          </div>
                        )}
                        {greenTeamAssignmentDetails.plan_12_months_acres && (
                          <div style={{ gridColumn: '1 / -1' }}>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan 12 Months Acres</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              color: 'var(--text)'
                            }}>{greenTeamAssignmentDetails.plan_12_months_acres}</div>
                          </div>
                        )}
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Description</label>
                          <div style={{
                            padding: '12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)',
                            lineHeight: '1.5',
                            minHeight: '80px',
                            whiteSpace: 'pre-wrap',
                            wordWrap: 'break-word'
                          }}>{greenTeamAssignmentDetails.description || 'No description provided'}</div>
                        </div>
                      </div>
                    ) : greenTeamAssignmentDetails.type === 'Partner' ? (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Type</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)',
                            textTransform: 'capitalize'
                          }}>{greenTeamAssignmentDetails.type || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Assigned Date</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.assigned_date || greenTeamAssignmentDetails.created_at ? formatDateSafe(greenTeamAssignmentDetails.assigned_date || greenTeamAssignmentDetails.created_at) : '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Partner Name</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.partner_name || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Partner Number</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.partner_number || '-'}</div>
                        </div>
                        {greenTeamAssignmentDetails.plan_1_month_acres && (
                          <div>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan 1 Month Acres</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              color: 'var(--text)'
                            }}>{greenTeamAssignmentDetails.plan_1_month_acres}</div>
                          </div>
                        )}
                        {greenTeamAssignmentDetails.plan_6_months_acres && (
                          <div>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan 6 Months Acres</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              color: 'var(--text)'
                            }}>{greenTeamAssignmentDetails.plan_6_months_acres}</div>
                          </div>
                        )}
                        {greenTeamAssignmentDetails.plan_12_months_acres && (
                          <div style={{ gridColumn: '1 / -1' }}>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan 12 Months Acres</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              color: 'var(--text)'
                            }}>{greenTeamAssignmentDetails.plan_12_months_acres}</div>
                          </div>
                        )}
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Description</label>
                          <div style={{
                            padding: '12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)',
                            lineHeight: '1.5',
                            minHeight: '80px',
                            whiteSpace: 'pre-wrap',
                            wordWrap: 'break-word'
                          }}>{greenTeamAssignmentDetails.description || 'No description provided'}</div>
                        </div>
                      </div>
                    ) : greenTeamAssignmentDetails.type === 'Whilelable' ? (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Type</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)',
                            textTransform: 'capitalize'
                          }}>{greenTeamAssignmentDetails.type || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Assigned Date</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.assigned_date || greenTeamAssignmentDetails.created_at ? formatDateSafe(greenTeamAssignmentDetails.assigned_date || greenTeamAssignmentDetails.created_at) : '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Register Number</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.register_number || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Email ID</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.mail_id || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Application Name</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.application_name || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Website</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.website || '-'}</div>
                        </div>
                        {greenTeamAssignmentDetails.plan_1_month_acres && (
                          <div>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan 1 Month Acres</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              color: 'var(--text)'
                            }}>{greenTeamAssignmentDetails.plan_1_month_acres}</div>
                          </div>
                        )}
                        {greenTeamAssignmentDetails.plan_6_months_acres && (
                          <div>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan 6 Months Acres</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              color: 'var(--text)'
                            }}>{greenTeamAssignmentDetails.plan_6_months_acres}</div>
                          </div>
                        )}
                        {greenTeamAssignmentDetails.plan_12_months_acres && (
                          <div style={{ gridColumn: '1 / -1' }}>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan 12 Months Acres</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              color: 'var(--text)'
                            }}>{greenTeamAssignmentDetails.plan_12_months_acres}</div>
                          </div>
                        )}
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Description</label>
                          <div style={{
                            padding: '12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)',
                            lineHeight: '1.5',
                            minHeight: '80px',
                            whiteSpace: 'pre-wrap',
                            wordWrap: 'break-word'
                          }}>{greenTeamAssignmentDetails.description || 'No description provided'}</div>
                        </div>
                      </div>
                    ) : (
                      /* For other types, show all fields */
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Type</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)',
                            textTransform: 'capitalize'
                          }}>{greenTeamAssignmentDetails.type || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Assigned Date</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.assigned_date || greenTeamAssignmentDetails.created_at ? formatDateSafe(greenTeamAssignmentDetails.assigned_date || greenTeamAssignmentDetails.created_at) : '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Total Acres</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.total_acres ? `${greenTeamAssignmentDetails.total_acres} acres` : '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.plan || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Admin Number</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.admin_number || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Farmer Number</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.farmer_number || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Admin Name</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.admin_name || '-'}</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Farmer Name</label>
                          <div style={{
                            padding: '8px 12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)'
                          }}>{greenTeamAssignmentDetails.farmer_name || '-'}</div>
                        </div>
                        {greenTeamAssignmentDetails.plan_1_month_acres && (
                          <div>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan 1 Month Acres</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              color: 'var(--text)'
                            }}>{greenTeamAssignmentDetails.plan_1_month_acres}</div>
                          </div>
                        )}
                        {greenTeamAssignmentDetails.plan_6_months_acres && (
                          <div>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan 6 Months Acres</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              color: 'var(--text)'
                            }}>{greenTeamAssignmentDetails.plan_6_months_acres}</div>
                          </div>
                        )}
                        {greenTeamAssignmentDetails.plan_12_months_acres && (
                          <div style={{ gridColumn: '1 / -1' }}>
                            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Plan 12 Months Acres</label>
                            <div style={{
                              padding: '8px 12px',
                              background: 'var(--gray-100)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              color: 'var(--text)'
                            }}>{greenTeamAssignmentDetails.plan_12_months_acres}</div>
                          </div>
                        )}
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-3)', fontSize: '12px' }}>Description</label>
                          <div style={{
                            padding: '12px',
                            background: 'var(--gray-100)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            fontSize: '13px',
                            color: 'var(--text)',
                            lineHeight: '1.5',
                            minHeight: '80px',
                            whiteSpace: 'pre-wrap',
                            wordWrap: 'break-word'
                          }}>{greenTeamAssignmentDetails.description || 'No description provided'}</div>
                        </div>
                      </div>
                    )}
                  </div>

                </div>

                {/* Modal footer */}
                <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                  <button
                    onClick={() => {
                      setShowGreenTeamAssignmentDetails(false);
                      setGreenTeamAssignmentDetails(null);
                      setIsEditingGreenTeamDetails(false);
                      setEditingGreenTeamDetails({});
                    }}
                    style={{
                      backgroundColor: 'var(--surface)',
                      color: 'var(--text)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r)',
                      padding: '8px 16px',
                      fontSize: '13px',
                      fontWeight: '500',
                      cursor: 'pointer'
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── Create Task Modal ── */}
          {showCreateTaskModal && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1002 }}>
              <div style={{ position: 'relative', background: 'var(--surface)', borderRadius: '12px', width: '450px', maxWidth: '90%', boxShadow: '0 20px 25px rgba(0,0,0,0.15)', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: 'var(--text)' }}>Create Task</h3>
                  <button onClick={() => setShowCreateTaskModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', padding: '4px' }}>
                    <X size={20} />
                  </button>
                </div>
                <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500', marginBottom: '6px' }}>
                      Task Type <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <select
                      value={taskName}
                      onChange={(e) => setTaskName(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)', cursor: 'pointer' }}
                    >
                      <option value="">Select task type</option>
                      <option value="mail">Mail</option>
                      <option value="call">Call</option>
                      <option value="meet">Meet</option>
                      <option value="follow-up">Follow Up</option>
                      <option value="payment follow-up">Payment Follow Up</option>
                    </select>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500', marginBottom: '6px' }}>
                        Due Date <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <Calendar size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-3)', pointerEvents: 'none' }} />
                        <input
                          type="date"
                          value={taskDueDate}
                          onClick={(e) => { try { e.target.showPicker(); } catch (err) { } }}
                          onChange={(e) => { setTaskDueDate(e.target.value); e.target.blur(); }}
                          style={{ width: '100%', padding: '8px 12px 8px 36px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)', fontFamily: 'inherit', cursor: 'pointer' }}
                        />
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500', marginBottom: '6px' }}>
                        Due Time <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <Clock size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-3)', pointerEvents: 'none' }} />
                        <input
                          type="time"
                          value={taskDueTime}
                          onClick={(e) => { try { e.target.showPicker(); } catch (err) { } }}
                          onChange={(e) => { setTaskDueTime(e.target.value); e.target.blur(); }}
                          style={{ width: '100%', padding: '8px 12px 8px 36px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)', fontFamily: 'inherit', cursor: 'pointer' }}
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500', marginBottom: '6px' }}>
                      Status <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <select
                      value={taskStatus}
                      onChange={(e) => setTaskStatus(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--surface)', color: 'var(--text)', cursor: 'pointer' }}
                    >
                      <option value="">Choose a Task Stage</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', color: 'var(--text-3)', fontSize: '12px', fontWeight: '500', marginBottom: '6px' }}>Task Owner</label>
                    <input type="text" value={getApiUserName(user)} readOnly style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--r)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--gray-100)', color: 'var(--text-3)', cursor: 'not-allowed' }} />
                  </div>
                </div>
                <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '12px', backgroundColor: 'var(--surface)', flexShrink: 0 }}>
                  <button onClick={() => { setShowCreateTaskModal(false); setTaskName(''); setTaskDueDate(''); setTaskDueTime('23:59'); setTaskStatus(''); }} style={{ backgroundColor: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 'var(--r)', padding: '8px 16px', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>Cancel</button>
                  <button onClick={handleAddTask} disabled={addingTask} style={{ background: 'var(--green-600)', color: '#fff', border: 'none', borderRadius: 'var(--r)', padding: '8px 20px', fontSize: '13px', fontWeight: '500', cursor: addingTask ? 'not-allowed' : 'pointer' }}>{addingTask ? 'Saving...' : 'Save'}</button>
                </div>
              </div>
            </div>
          )}

          {/* â”€â”€ Edit Task Modal â”€â”€ */}
          {showEditTaskModal && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1002 }}>
              <div style={{ backgroundColor: '#fff', borderRadius: '16px', maxWidth: '450px', width: '90%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
                <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: '#1e293b' }}>{editTaskField === 'task_name' ? 'Edit Task Name' : editTaskField === 'due_date' ? 'Edit Due Date' : editTaskField === 'status' ? 'Edit Status' : 'Edit Task'}</h3>
                  <button onClick={() => { setShowEditTaskModal(false); setEditingTask(null); setTaskName(''); setTaskDueDate(''); setTaskStatus('Pending'); }} style={{ backgroundColor: '#f1f5f9', border: 'none', color: '#64748b', cursor: 'pointer', padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center' }}>
                    <X size={18} />
                  </button>
                </div>
                <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {(!editTaskField || editTaskField === 'task_name') && (
                    <div>
                      <label style={{ display: 'block', color: '#334155', fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>
                        Task Type <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <select
                        value={taskName}
                        onChange={(e) => setTaskName(e.target.value)}
                        style={{ width: '100%', padding: '10px 14px', border: '2px solid #e2e8f0', borderRadius: '8px', fontSize: '14px', outline: 'none', backgroundColor: '#fafbfc', color: '#1e293b', cursor: 'pointer' }}
                      >
                        <option value="">Select task type</option>
                        <option value="mail">Mail</option>
                        <option value="call">Call</option>
                        <option value="meet">Meet</option>
                        <option value="follow-up">Follow Up</option>
                        <option value="payment follow-up">Payment Follow Up</option>
                      </select>
                    </div>
                  )}
                  {(!editTaskField || editTaskField === 'due_date') && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', color: '#334155', fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>
                          Due Date <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                          <Calendar size={16} style={{ position: 'absolute', left: '12px', color: '#64748b', pointerEvents: 'none' }} />
                          <input
                            type="date"
                            value={taskDueDate}
                            onClick={(e) => { try { e.target.showPicker(); } catch (err) { } }}
                            onChange={(e) => { setTaskDueDate(e.target.value); e.target.blur(); }}
                            style={{ width: '100%', padding: '10px 12px 10px 36px', border: '2px solid #e2e8f0', borderRadius: '8px', fontSize: '14px', outline: 'none', backgroundColor: '#fafbfc', color: '#1e293b', fontFamily: 'inherit', cursor: 'pointer' }}
                          />
                        </div>
                      </div>
                      <div>
                        <label style={{ display: 'block', color: '#334155', fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>
                          Due Time <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                          <Clock size={16} style={{ position: 'absolute', left: '12px', color: '#64748b', pointerEvents: 'none' }} />
                          <input
                            type="time"
                            value={taskDueTime}
                            onClick={(e) => { try { e.target.showPicker(); } catch (err) { } }}
                            onChange={(e) => { setTaskDueTime(e.target.value); e.target.blur(); }}
                            style={{ width: '100%', padding: '10px 12px 10px 36px', border: '2px solid #e2e8f0', borderRadius: '8px', fontSize: '14px', outline: 'none', backgroundColor: '#fafbfc', color: '#1e293b', fontFamily: 'inherit', cursor: 'pointer' }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                  {(!editTaskField || editTaskField === 'status') && (
                    <div>
                      <label style={{ display: 'block', color: '#334155', fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>
                        Status <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <select
                        value={taskStatus}
                        onChange={(e) => setTaskStatus(e.target.value)}
                        style={{ width: '100%', padding: '10px 14px', border: '2px solid #e2e8f0', borderRadius: '8px', fontSize: '14px', outline: 'none', backgroundColor: '#fafbfc', color: '#1e293b', cursor: 'pointer' }}
                      >
                        <option value="">Choose a Task Stage</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </div>
                  )}
                </div>
                <div style={{ padding: '16px 24px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end', gap: '12px', backgroundColor: '#fafbfc', borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px' }}>
                  <button onClick={() => { setShowEditTaskModal(false); setEditingTask(null); setTaskName(''); setTaskDueDate(''); setTaskStatus(''); }} style={{ backgroundColor: '#fff', color: '#475569', border: '2px solid #e2e8f0', borderRadius: '8px', padding: '8px 20px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
                  <button onClick={handleUpdateTask} disabled={addingTask} style={{ background: addingTask ? 'linear-gradient(135deg, #9ca3af 0%, #6b7280 100%)' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 24px', fontSize: '14px', fontWeight: '600', cursor: addingTask ? 'not-allowed' : 'pointer' }}>{addingTask ? 'Updating...' : 'Update'}</button>
                </div>
              </div>
            </div>
          )}
        </>

        {/* Filter Sidebar */}
        {filterSidebarOpen && (
          <>
            <div
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0, 0, 0, 0.25)',
                zIndex: 990
              }}
              onClick={() => setFilterSidebarOpen(false)}
            />
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              bottom: 0,
              width: '320px',
              maxWidth: '100vw',
              background: 'var(--surface)',
              borderRight: '1px solid var(--border)',
              zIndex: 995,
              overflowY: 'auto'
            }}>
              <div style={{
                padding: '20px',
                borderBottom: '1px solid var(--border)'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <h3 style={{ margin: 0, color: 'var(--text)', fontSize: '16px', fontWeight: '600' }}>Filters</h3>
                  <button
                    onClick={() => setFilterSidebarOpen(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text)',
                      cursor: 'pointer',
                      padding: '4px'
                    }}
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div style={{ padding: '20px' }}>
                {isFetchingFilterOptions && (
                  <div style={{
                    padding: '20px 16px',
                    borderRadius: '10px',
                    background: 'var(--gray-50, #f9fafb)',
                    border: '1px solid var(--border)',
                    marginTop: '4px'
                  }}>
                    <style>{`@keyframes filterSpin { to { transform: rotate(360deg); } }`}</style>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                      <div style={{
                        width: '16px', height: '16px', flexShrink: 0,
                        border: '2px solid #3b82f6',
                        borderTopColor: 'transparent',
                        borderRadius: '50%',
                        animation: 'filterSpin 0.7s linear infinite'
                      }} />
                      <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text)', flex: 1 }}>
                        Loading filters...
                      </span>
                      <span style={{
                        fontSize: '12px',
                        fontWeight: '700',
                        color: '#3b82f6',
                        minWidth: '36px',
                        textAlign: 'right'
                      }}>
                        {filterFetchProgress}%
                      </span>
                    </div>
                    <div style={{
                      height: '5px',
                      background: 'var(--border, #e5e7eb)',
                      borderRadius: '99px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        height: '100%',
                        width: `${filterFetchProgress}%`,
                        background: 'linear-gradient(90deg, #3b82f6, #6366f1)',
                        borderRadius: '99px',
                        transition: 'width 0.4s ease'
                      }} />
                    </div>
                  </div>
                )}
                {!isFetchingFilterOptions && (
                  <>
                    <div style={{ marginBottom: '24px' }}>
                      <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text)', fontSize: '14px', fontWeight: '500' }}>Property</label>
                      <select
                        value={currentProperty}
                        onChange={(e) => {
                          const property = e.target.value;
                          if (property && !selectedProperties.find(p => p.property === property)) {
                            const newProperty = {
                              property,
                              value: property === 'task' ? 'with_task' : '',
                              operator: (property === 'contact_name' || property === 'created_by' || property === 'modified_by' || property === 'mailing_city' || property === 'mailing_state' || property === 'mailing_country' || property === 'description') ? 'is' : ''
                            };

                            if (property === 'created_time' || property === 'modified_time') {
                              newProperty.dateOperator = 'on';
                            }

                            setSelectedProperties([...selectedProperties, newProperty]);
                          }
                          setCurrentProperty('');
                        }}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--r)',
                          fontSize: '13px',
                          background: 'var(--surface)',
                          color: 'var(--text)'
                        }}
                      >
                        <option value="">Choose Property</option>
                        <option value="task">Task</option>
                        <option value="contact_owner">Contact Owner</option>
                        <option value="account_type">Account Type</option>
                        <option value="industry">Industry</option>
                        <option value="tag">Tags</option>
                        <option value="created_time">Created Time</option>
                        <option value="modified_time">Modified Time</option>
                        <option value="mailing_country">Mailing Country</option>
                        <option value="mailing_state">Mailing State</option>
                        <option value="mailing_city">Mailing City</option>
                        <option value="created_by">Created By</option>
                        <option value="modified_by">Modified By</option>
                      </select>
                    </div>


                    {selectedProperties.map((prop, index) => (
                      <div key={index} style={{ marginBottom: '24px', position: 'relative' }}>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '8px'
                        }}>
                          <label style={{ color: 'var(--text)', fontSize: '14px', fontWeight: '500' }}>
                            {prop.property.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </label>
                          <button
                            onClick={() => {
                              setSelectedProperties(selectedProperties.filter((_, i) => i !== index));
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--text-3)',
                              cursor: 'pointer',
                              padding: '2px',
                              borderRadius: 'var(--r)'
                            }}
                            title="Remove filter"
                          >
                            <X size={16} />
                          </button>
                        </div>

                        {prop.property === 'task' && (
                          <div>
                            <select
                              value={prop.value || 'with_task'}
                              onChange={(e) => {
                                const updated = [...selectedProperties];
                                updated[index].value = e.target.value;
                                setSelectedProperties(updated);
                              }}
                              style={{
                                width: '100%',
                                padding: '8px 12px',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--r)',
                                fontSize: '13px',
                                background: 'var(--surface)',
                                color: 'var(--text)'
                              }}
                            >
                              <option value="with_task">With Task</option>
                              <option value="without_task">Without Task</option>
                            </select>
                          </div>
                        )}

                        {prop.property === 'contact_owner' && (
                          <div style={{ display: 'flex', gap: '12px' }}>
                            <div style={{ minWidth: '80px' }}>
                              <select
                                value={prop.operator || 'is'}
                                onChange={(e) => {
                                  const updated = [...selectedProperties];
                                  updated[index].operator = e.target.value;
                                  setSelectedProperties(updated);
                                }}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  border: '1px solid var(--border)',
                                  borderRadius: 'var(--r)',
                                  fontSize: '13px',
                                  background: 'var(--surface)',
                                  color: 'var(--text)'
                                }}
                              >
                                <option value="is">is</option>
                                <option value="isn't">isn't</option>
                              </select>
                            </div>
                            <div style={{ flex: 1 }}>
                              <div className="filter-property-dropdown-container" data-accounts-index={index} style={{ position: 'relative' }}>
                                <input
                                  type="text"
                                  placeholder="Search contact owners..."
                                  value={prop.searchTerm || ''}
                                  onChange={(e) => {
                                    const updated = [...selectedProperties];
                                    updated[index].searchTerm = e.target.value;
                                    setSelectedProperties(updated);
                                  }}
                                  onFocus={() => {
                                    const updated = [...selectedProperties];
                                    updated[index].dropdownOpen = true;
                                    setSelectedProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                />
                                {prop.dropdownOpen && (
                                  <div style={{
                                    position: 'absolute',
                                    top: '100%',
                                    left: 0,
                                    right: 0,
                                    background: 'var(--surface)',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                    zIndex: 10,
                                    maxHeight: '200px',
                                    overflowY: 'auto',
                                    marginTop: '4px'
                                  }}>
                                    {getUniqueValues(prop.property)
                                      .filter(owner => !prop.searchTerm || owner.toLowerCase().includes(prop.searchTerm.toLowerCase()))
                                      .map(owner => (
                                        <div
                                          key={owner}
                                          onClick={() => {
                                            const updated = [...selectedProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];

                                            if (currentValues.includes(owner)) {
                                              const indexToRemove = currentValues.indexOf(owner);
                                              currentValues.splice(indexToRemove, 1);
                                            } else {
                                              currentValues.push(owner);
                                            }

                                            updated[index].value = currentValues.join(',');
                                            updated[index].dropdownOpen = false;
                                            updated[index].searchTerm = '';
                                            setSelectedProperties(updated);
                                          }}
                                          style={{
                                            padding: '8px 12px',
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            color: 'var(--text)',
                                            borderBottom: '1px solid var(--border-soft)',
                                            backgroundColor: prop.value && prop.value.includes(owner) ? 'var(--blue-600)15' : 'transparent'
                                          }}
                                          onMouseEnter={(e) => {
                                            e.currentTarget.style.background = 'var(--gray-100)';
                                          }}
                                          onMouseLeave={(e) => {
                                            e.currentTarget.style.background = prop.value && prop.value.includes(owner) ? 'var(--blue-600)15' : 'transparent';
                                          }}
                                        >
                                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <span>{owner}</span>
                                            {prop.value && prop.value.includes(owner) && (
                                              <Check size={14} style={{ color: 'var(--blue-600)' }} />
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                  </div>
                                )}
                              </div>
                              {prop.value && (
                                <div style={{
                                  marginTop: '8px',
                                  fontSize: '12px',
                                  color: 'var(--text-3)',
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  gap: '4px'
                                }}>
                                  {prop.value.split(',').map((owner, i) => (
                                    <span key={i} style={{
                                      background: 'var(--blue-600)15',
                                      color: 'var(--blue-600)',
                                      padding: '2px 6px',
                                      borderRadius: 'var(--r)',
                                      fontSize: '11px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '4px'
                                    }}>
                                      {owner}
                                      <button
                                        onClick={() => {
                                          const updated = [...selectedProperties];
                                          const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                          const indexToRemove = currentValues.indexOf(owner);
                                          if (indexToRemove > -1) {
                                            currentValues.splice(indexToRemove, 1);
                                            updated[index].value = currentValues.join(',');
                                            setSelectedProperties(updated);
                                          }
                                        }}
                                        style={{
                                          background: 'none',
                                          border: 'none',
                                          color: 'var(--blue-600)',
                                          cursor: 'pointer',
                                          padding: '0',
                                          fontSize: '12px',
                                          lineHeight: '1',
                                          borderRadius: '50%',
                                          width: '14px',
                                          height: '14px',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center'
                                        }}
                                        title={`Remove ${owner}`}
                                      >
                                        <X size={12} />
                                      </button>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {prop.property === 'mailing_city' && (
                          <div>
                            <div style={{ display: 'flex', gap: '12px' }}>
                              <div style={{ minWidth: '100px' }}>
                                <select
                                  value={prop.operator || 'is'}
                                  onChange={(e) => {
                                    const updated = [...selectedProperties];
                                    updated[index].operator = e.target.value;
                                    if (e.target.value === 'contains' && prop.searchTerm) {
                                      updated[index].value = prop.searchTerm.trim();
                                    }
                                    setSelectedProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="is">Is</option>
                                  <option value="is not">Is Not</option>
                                  <option value="contains">Contains</option>
                                </select>
                              </div>
                              <div style={{ flex: 1 }}>
                                <div className="filter-property-dropdown-container" data-accounts-index={index} style={{ position: 'relative' }}>
                                  <input
                                    type="text"
                                    placeholder={prop.operator === 'contains' ? "Enter or search city..." : "Search cities..."}
                                    value={prop.searchTerm !== undefined ? prop.searchTerm : (prop.operator === 'contains' ? (prop.value || '') : '')}
                                    onChange={(e) => {
                                      const updated = [...selectedProperties];
                                      updated[index].searchTerm = e.target.value;
                                      if (updated[index].operator === 'contains') {
                                        updated[index].value = e.target.value;
                                      }
                                      setSelectedProperties(updated);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        const customVal = (prop.searchTerm || '').trim();
                                        if (customVal) {
                                          const updated = [...selectedProperties];
                                          if (prop.operator === 'contains') {
                                            updated[index].value = customVal;
                                            updated[index].dropdownOpen = false;
                                            updated[index].searchTerm = '';
                                            setSelectedProperties(updated);
                                          } else {
                                            const matched = getUniqueValues(prop.property).find(c => c.toLowerCase() === customVal.toLowerCase());
                                            if (matched) {
                                              const currentValues = updated[index].value ? updated[index].value.split(',').map(s => s.trim()).filter(Boolean) : [];
                                              if (!currentValues.includes(matched)) {
                                                currentValues.push(matched);
                                              }
                                              updated[index].value = currentValues.join(',');
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedProperties(updated);
                                            }
                                          }
                                        }
                                      }
                                    }}
                                    onFocus={() => {
                                      const updated = [...selectedProperties];
                                      updated[index].dropdownOpen = true;
                                      setSelectedProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                  {prop.dropdownOpen && (
                                    <div style={{
                                      position: 'absolute',
                                      top: '100%',
                                      left: 0,
                                      right: 0,
                                      background: 'var(--surface)',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                      zIndex: 10,
                                      maxHeight: '200px',
                                      overflowY: 'auto',
                                      marginTop: '4px'
                                    }}>
                                      {prop.operator === 'contains' && prop.searchTerm && prop.searchTerm.trim() !== '' && !getUniqueValues(prop.property).some(city => city.toLowerCase() === prop.searchTerm.trim().toLowerCase()) && (
                                        <div
                                          onClick={() => {
                                            const updated = [...selectedProperties];
                                            const customVal = prop.searchTerm.trim();
                                            updated[index].value = customVal;
                                            updated[index].dropdownOpen = false;
                                            updated[index].searchTerm = '';
                                            setSelectedProperties(updated);
                                          }}
                                          style={{
                                            padding: '9px 12px',
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            color: '#15803d',
                                            fontWeight: 500,
                                            borderBottom: '1px solid var(--border-soft)',
                                            backgroundColor: '#f0fdf4',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            transition: 'background 0.15s ease'
                                          }}
                                          onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor = '#dcfce7';
                                          }}
                                          onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor = '#f0fdf4';
                                          }}
                                        >
                                          <Search size={13} style={{ color: '#16a34a', flexShrink: 0 }} />
                                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            Search for &ldquo;<strong>{prop.searchTerm.trim()}</strong>&rdquo;
                                          </span>
                                        </div>
                                      )}
                                      {getUniqueValues(prop.property)
                                        .filter(city => !prop.searchTerm || city.toLowerCase().includes(prop.searchTerm.toLowerCase()))
                                        .slice(0, 200)
                                        .map(city => (
                                          <div
                                            key={city}
                                            onClick={() => {
                                              const updated = [...selectedProperties];
                                              if (prop.operator === 'contains') {
                                                updated[index].value = city;
                                              } else {
                                                const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                                if (currentValues.includes(city)) {
                                                  const indexToRemove = currentValues.indexOf(city);
                                                  currentValues.splice(indexToRemove, 1);
                                                } else {
                                                  currentValues.push(city);
                                                }
                                                updated[index].value = currentValues.join(',');
                                              }
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedProperties(updated);
                                            }}
                                            style={{
                                              padding: '8px 12px',
                                              cursor: 'pointer',
                                              fontSize: '13px',
                                              color: 'var(--text)',
                                              borderBottom: '1px solid var(--border-soft)',
                                              backgroundColor: prop.value && prop.value.split(',').includes(city) ? 'rgba(22, 163, 74, 0.12)' : 'transparent'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.background = 'var(--gray-100)';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.background = prop.value && prop.value.split(',').includes(city) ? 'rgba(22, 163, 74, 0.12)' : 'transparent';
                                            }}
                                          >
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                              <span>{city}</span>
                                              {prop.value && prop.value.split(',').includes(city) && (
                                                <Check size={14} style={{ color: 'var(--green-600)' }} />
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      {getUniqueValues(prop.property).filter(city => !prop.searchTerm || city.toLowerCase().includes(prop.searchTerm.toLowerCase())).length === 0 && (
                                        <div style={{ padding: '10px 12px', fontSize: '12px', color: 'var(--text-3)', textAlign: 'center' }}>
                                          No matching cities
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                                {prop.value && (
                                  <div style={{
                                    marginTop: '8px',
                                    fontSize: '12px',
                                    color: 'var(--text-3)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '4px'
                                  }}>
                                    {prop.value.split(',').filter(Boolean).map((city, i) => (
                                      <span key={i} style={{
                                        background: 'rgba(22, 163, 74, 0.12)',
                                        color: 'var(--green-600)',
                                        padding: '2px 8px',
                                        borderRadius: 'var(--r)',
                                        fontSize: '11px',
                                        fontWeight: 500,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}>
                                        {city}
                                        <button
                                          onClick={() => {
                                            const updated = [...selectedProperties];
                                            if (prop.operator === 'contains') {
                                              updated[index].value = '';
                                              updated[index].searchTerm = '';
                                            } else {
                                              const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                              const indexToRemove = currentValues.indexOf(city);
                                              if (indexToRemove > -1) {
                                                currentValues.splice(indexToRemove, 1);
                                                updated[index].value = currentValues.join(',');
                                              }
                                            }
                                            setSelectedProperties(updated);
                                          }}
                                          style={{
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--green-600)',
                                            cursor: 'pointer',
                                            padding: '0',
                                            fontSize: '12px',
                                            lineHeight: '1',
                                            borderRadius: '50%',
                                            width: '14px',
                                            height: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                          }}
                                          title={`Remove ${city}`}
                                        >
                                          <X size={12} />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {prop.property === 'created_by' && (
                          <div>
                            <div style={{ display: 'flex', gap: '12px' }}>
                              <div style={{ minWidth: '100px' }}>
                                <select
                                  value={prop.operator || 'is'}
                                  onChange={(e) => {
                                    const updated = [...selectedProperties];
                                    updated[index].operator = e.target.value;
                                    setSelectedProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="is">Is</option>
                                  <option value="is not">Is Not</option>
                                </select>
                              </div>
                              <div style={{ flex: 1 }}>
                                <AccountMultiSelect
                                  value={prop.value}
                                  options={getCreatedByOptions()}
                                  onChange={(newValue) => {
                                    const updated = [...selectedProperties];
                                    updated[index].value = newValue;
                                    setSelectedProperties(updated);
                                  }}
                                  placeholder="Search created by..."
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {prop.property === 'modified_by' && (
                          <div style={{ display: 'flex', gap: '12px' }}>
                            <div style={{ minWidth: '80px' }}>
                              <select
                                value={prop.operator || 'is'}
                                onChange={(e) => {
                                  const updated = [...selectedProperties];
                                  updated[index].operator = e.target.value;
                                  setSelectedProperties(updated);
                                }}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  border: '1px solid var(--border)',
                                  borderRadius: 'var(--r)',
                                  fontSize: '13px',
                                  background: 'var(--surface)',
                                  color: 'var(--text)'
                                }}
                              >
                                <option value="is">is</option>
                                <option value="isn't">isn't</option>
                              </select>
                            </div>
                            <div style={{ flex: 1 }}>
                              <div className="filter-property-dropdown-container" data-accounts-index={index} style={{ position: 'relative' }}>
                                <input
                                  type="text"
                                  placeholder="Search users..."
                                  value={prop.searchTerm || ''}
                                  onChange={(e) => {
                                    const updated = [...selectedProperties];
                                    updated[index].searchTerm = e.target.value;
                                    updated[index].dropdownOpen = true;
                                    setSelectedProperties(updated);
                                  }}
                                  onFocus={() => {
                                    const updated = [...selectedProperties];
                                    updated[index].dropdownOpen = true;
                                    setSelectedProperties(updated);
                                  }}
                                  onClick={() => {
                                    const updated = [...selectedProperties];
                                    updated[index].dropdownOpen = true;
                                    setSelectedProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                />
                                {prop.dropdownOpen && (
                                  <div style={{
                                    position: 'absolute',
                                    top: '100%',
                                    left: 0,
                                    right: 0,
                                    background: 'var(--surface)',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                    zIndex: 10,
                                    maxHeight: '200px',
                                    overflowY: 'auto',
                                    marginTop: '4px'
                                  }}>
                                    {getModifiedByOptions()
                                      .filter(owner => !prop.searchTerm || owner.toLowerCase().includes(prop.searchTerm.toLowerCase()))
                                      .map(owner => (
                                        <div
                                          key={owner}
                                          onMouseDown={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            const updated = [...selectedProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];

                                            if (currentValues.includes(owner)) {
                                              const indexToRemove = currentValues.indexOf(owner);
                                              currentValues.splice(indexToRemove, 1);
                                            } else {
                                              currentValues.push(owner);
                                            }

                                            updated[index].value = currentValues.join(',');
                                            updated[index].dropdownOpen = false;
                                            updated[index].searchTerm = '';
                                            setSelectedProperties(updated);
                                          }}
                                          style={{
                                            padding: '8px 12px',
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            color: 'var(--text)',
                                            borderBottom: '1px solid var(--border-soft)',
                                            backgroundColor: prop.value && prop.value.includes(owner) ? 'var(--blue-600)15' : 'transparent'
                                          }}
                                          onMouseEnter={(e) => {
                                            e.currentTarget.style.background = 'var(--gray-100)';
                                          }}
                                          onMouseLeave={(e) => {
                                            e.currentTarget.style.background = prop.value && prop.value.includes(owner) ? 'var(--blue-600)15' : 'transparent';
                                          }}
                                        >
                                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <span>{owner}</span>
                                            {prop.value && prop.value.includes(owner) && (
                                              <Check size={14} style={{ color: 'var(--blue-600)' }} />
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                  </div>
                                )}
                              </div>
                              {prop.value && (
                                <div style={{
                                  marginTop: '8px',
                                  fontSize: '12px',
                                  color: 'var(--text-3)',
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  gap: '4px'
                                }}>
                                  {prop.value.split(',').map((owner, i) => (
                                    <span key={i} style={{
                                      background: 'var(--blue-600)15',
                                      color: 'var(--blue-600)',
                                      padding: '2px 6px',
                                      borderRadius: 'var(--r)',
                                      fontSize: '11px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '4px'
                                    }}>
                                      {owner}
                                      <button
                                        onClick={() => {
                                          const updated = [...selectedProperties];
                                          const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                          const indexToRemove = currentValues.indexOf(owner);
                                          if (indexToRemove > -1) {
                                            currentValues.splice(indexToRemove, 1);
                                            updated[index].value = currentValues.join(',');
                                            setSelectedProperties(updated);
                                          }
                                        }}
                                        style={{
                                          background: 'none',
                                          border: 'none',
                                          color: 'var(--blue-600)',
                                          cursor: 'pointer',
                                          padding: '0',
                                          fontSize: '12px',
                                          lineHeight: '1',
                                          borderRadius: '50%',
                                          width: '14px',
                                          height: '14px',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center'
                                        }}
                                        title={`Remove ${owner}`}
                                      >
                                        <X size={12} />
                                      </button>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {prop.property === 'created_time' && (
                          <div>
                            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                              <select
                                value={prop.dateOperator || 'on'}
                                onChange={(e) => {
                                  const updated = [...selectedProperties];
                                  updated[index].dateOperator = e.target.value;
                                  updated[index].value = '';
                                  updated[index].fromDate = '';
                                  updated[index].toDate = '';
                                  setSelectedProperties(updated);
                                }}
                                style={{
                                  flex: 1,
                                  padding: '8px 12px',
                                  border: '1px solid var(--border)',
                                  borderRadius: 'var(--r)',
                                  fontSize: '13px',
                                  background: 'var(--surface)',
                                  color: 'var(--text)'
                                }}
                              >
                                <option value="on">On</option>
                                <option value="before">Before</option>
                                <option value="after">After</option>
                                <option value="between">Between</option>
                              </select>
                            </div>

                            {['on', 'before', 'after'].includes(prop.dateOperator) && (
                              <input
                                type="date"
                                value={prop.value || ''}
                                onChange={(e) => {
                                  const updated = [...selectedProperties];
                                  updated[index].value = e.target.value;
                                  setSelectedProperties(updated);
                                }}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  border: '1px solid var(--border)',
                                  borderRadius: 'var(--r)',
                                  fontSize: '13px',
                                  background: 'var(--surface)',
                                  color: 'var(--text)'
                                }}
                              />
                            )}

                            {prop.dateOperator === 'between' && (
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-3)' }}>From Date</label>
                                  <input
                                    type="date"
                                    value={prop.fromDate || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedProperties];
                                      updated[index].fromDate = e.target.value;
                                      setSelectedProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-3)' }}>To Date</label>
                                  <input
                                    type="date"
                                    value={prop.toDate || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedProperties];
                                      updated[index].toDate = e.target.value;
                                      setSelectedProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {prop.property === 'modified_time' && (
                          <div>
                            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                              <select
                                value={prop.dateOperator || 'on'}
                                onChange={(e) => {
                                  const updated = [...selectedProperties];
                                  updated[index].dateOperator = e.target.value;
                                  updated[index].value = '';
                                  updated[index].fromDate = '';
                                  updated[index].toDate = '';
                                  setSelectedProperties(updated);
                                }}
                                style={{
                                  flex: 1,
                                  padding: '8px 12px',
                                  border: '1px solid var(--border)',
                                  borderRadius: 'var(--r)',
                                  fontSize: '13px',
                                  background: 'var(--surface)',
                                  color: 'var(--text)'
                                }}
                              >
                                <option value="on">On</option>
                                <option value="before">Before</option>
                                <option value="after">After</option>
                                <option value="between">Between</option>
                              </select>
                            </div>

                            {['on', 'before', 'after'].includes(prop.dateOperator) && (
                              <input
                                type="date"
                                value={prop.value || ''}
                                onChange={(e) => {
                                  const updated = [...selectedProperties];
                                  updated[index].value = e.target.value;
                                  setSelectedProperties(updated);
                                }}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  border: '1px solid var(--border)',
                                  borderRadius: 'var(--r)',
                                  fontSize: '13px',
                                  background: 'var(--surface)',
                                  color: 'var(--text)'
                                }}
                              />
                            )}

                            {prop.dateOperator === 'between' && (
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-3)' }}>From Date</label>
                                  <input
                                    type="date"
                                    value={prop.fromDate || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedProperties];
                                      updated[index].fromDate = e.target.value;
                                      setSelectedProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-3)' }}>To Date</label>
                                  <input
                                    type="date"
                                    value={prop.toDate || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedProperties];
                                      updated[index].toDate = e.target.value;
                                      setSelectedProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {prop.property === 'account_type' && (
                          <div>
                            <div style={{ display: 'flex', gap: '12px' }}>
                              <div style={{ width: '100px', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                <select
                                  value={prop.operator || 'is'}
                                  onChange={(e) => {
                                    const updated = [...selectedProperties];
                                    updated[index].operator = e.target.value;
                                    setSelectedProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="is">Is</option>
                                  <option value="is not">Is Not</option>
                                </select>
                              </div>
                              <div style={{ flex: 1 }}>
                                <select
                                  value={prop.value}
                                  onChange={(e) => {
                                    const updated = [...selectedProperties];
                                    updated[index].value = e.target.value;
                                    setSelectedProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="">All Account Types</option>
                                  {getUniqueValues(prop.property).map(type => (
                                    <option key={type} value={type}>{type}</option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        )}

                        {prop.property === 'industry' && (
                          <div>
                            <div style={{ display: 'flex', gap: '12px' }}>
                              <div style={{ minWidth: '80px' }}>
                                <select
                                  value={prop.operator || 'is'}
                                  onChange={(e) => {
                                    const updated = [...selectedProperties];
                                    updated[index].operator = e.target.value;
                                    setSelectedProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="is">Is</option>
                                  <option value="is not">Is Not</option>
                                </select>
                              </div>
                              <div style={{ flex: 1 }}>
                                <div className="filter-property-dropdown-container" data-accounts-index={index} style={{ position: 'relative' }}>
                                  <input
                                    type="text"
                                    placeholder="Search industries..."
                                    value={prop.searchTerm || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedProperties];
                                      updated[index].searchTerm = e.target.value;
                                      setSelectedProperties(updated);
                                    }}
                                    onFocus={() => {
                                      const updated = [...selectedProperties];
                                      updated[index].dropdownOpen = true;
                                      setSelectedProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                  {prop.dropdownOpen && (
                                    <div style={{
                                      position: 'absolute',
                                      top: '100%',
                                      left: 0,
                                      right: 0,
                                      background: 'var(--surface)',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                      zIndex: 10,
                                      maxHeight: '200px',
                                      overflowY: 'auto',
                                      marginTop: '4px'
                                    }}>
                                      {getUniqueValues(prop.property)
                                        .filter(ind => !prop.searchTerm || ind.toLowerCase().includes(prop.searchTerm.toLowerCase()))
                                        .map(ind => (
                                          <div
                                            key={ind}
                                            onClick={() => {
                                              const updated = [...selectedProperties];
                                              const currentValues = updated[index].value ? updated[index].value.split(',') : [];

                                              if (currentValues.includes(ind)) {
                                                const indexToRemove = currentValues.indexOf(ind);
                                                currentValues.splice(indexToRemove, 1);
                                              } else {
                                                currentValues.push(ind);
                                              }

                                              updated[index].value = currentValues.join(',');
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedProperties(updated);
                                            }}
                                            style={{
                                              padding: '8px 12px',
                                              cursor: 'pointer',
                                              fontSize: '13px',
                                              color: 'var(--text)',
                                              borderBottom: '1px solid var(--border-soft)',
                                              backgroundColor: prop.value && prop.value.includes(ind) ? 'var(--blue-600)15' : 'transparent'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.background = 'var(--gray-100)';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.background = prop.value && prop.value.includes(ind) ? 'var(--blue-600)15' : 'transparent';
                                            }}
                                          >
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                              <span>{ind}</span>
                                              {prop.value && prop.value.includes(ind) && (
                                                <Check size={14} style={{ color: 'var(--blue-600)' }} />
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                    </div>
                                  )}
                                </div>
                                {prop.value && (
                                  <div style={{
                                    marginTop: '8px',
                                    fontSize: '12px',
                                    color: 'var(--text-3)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '4px'
                                  }}>
                                    {prop.value.split(',').map((ind, i) => (
                                      <span key={i} style={{
                                        background: 'var(--blue-600)15',
                                        color: 'var(--blue-600)',
                                        padding: '2px 6px',
                                        borderRadius: 'var(--r)',
                                        fontSize: '11px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}>
                                        {ind}
                                        <button
                                          onClick={() => {
                                            const updated = [...selectedProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                            const indexToRemove = currentValues.indexOf(ind);
                                            if (indexToRemove > -1) {
                                              currentValues.splice(indexToRemove, 1);
                                              updated[index].value = currentValues.join(',');
                                              setSelectedProperties(updated);
                                            }
                                          }}
                                          style={{
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--blue-600)',
                                            cursor: 'pointer',
                                            padding: '0',
                                            fontSize: '12px',
                                            lineHeight: '1',
                                            borderRadius: '50%',
                                            width: '14px',
                                            height: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                          }}
                                          title={`Remove ${ind}`}
                                        ><X size={12} /></button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {prop.property === 'tag' && (
                          <div>
                            <div style={{ display: 'flex', gap: '12px' }}>
                              <div style={{ minWidth: '80px' }}>
                                <select
                                  value={prop.operator || 'is'}
                                  onChange={(e) => {
                                    const updated = [...selectedProperties];
                                    updated[index].operator = e.target.value;
                                    setSelectedProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="is">Is</option>
                                  <option value="is not">Is Not</option>
                                </select>
                              </div>
                              <div style={{ flex: 1 }}>
                                <div className="filter-property-dropdown-container" data-accounts-index={index} style={{ position: 'relative' }}>
                                  <input
                                    type="text"
                                    placeholder="Search tags..."
                                    value={prop.searchTerm || ''}
                                    onChange={(e) => {
                                      const updated = [...selectedProperties];
                                      updated[index].searchTerm = e.target.value;
                                      setSelectedProperties(updated);
                                    }}
                                    onFocus={() => {
                                      const updated = [...selectedProperties];
                                      updated[index].dropdownOpen = true;
                                      setSelectedProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                  {prop.dropdownOpen && (
                                    <div style={{
                                      position: 'absolute',
                                      top: '100%',
                                      left: 0,
                                      right: 0,
                                      background: 'var(--surface)',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                      zIndex: 10,
                                      maxHeight: '200px',
                                      overflowY: 'auto',
                                      marginTop: '4px'
                                    }}>
                                      {getUniqueValues(prop.property).filter(tag => !prop.searchTerm || tag.toLowerCase().includes(prop.searchTerm.toLowerCase()))
                                        .map(tag => (
                                          <div
                                            key={tag}
                                            onClick={() => {
                                              const updated = [...selectedProperties];
                                              const currentValues = updated[index].value ? updated[index].value.split(',') : [];

                                              if (currentValues.includes(tag)) {
                                                const indexToRemove = currentValues.indexOf(tag);
                                                currentValues.splice(indexToRemove, 1);
                                              } else {
                                                currentValues.push(tag);
                                              }

                                              updated[index].value = currentValues.join(',');
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedProperties(updated);
                                            }}
                                            style={{
                                              padding: '8px 12px',
                                              cursor: 'pointer',
                                              fontSize: '13px',
                                              color: 'var(--text)',
                                              borderBottom: '1px solid var(--border-soft)',
                                              backgroundColor: prop.value && prop.value.includes(tag) ? 'var(--blue-600)15' : 'transparent'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.background = 'var(--gray-100)';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.background = prop.value && prop.value.includes(tag) ? 'var(--blue-600)15' : 'transparent';
                                            }}
                                          >
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                              <span>{tag}</span>
                                              {prop.value && prop.value.includes(tag) && (
                                                <Check size={14} style={{ color: 'var(--blue-600)' }} />
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                    </div>
                                  )}
                                </div>
                                {prop.value && (
                                  <div style={{
                                    marginTop: '8px',
                                    fontSize: '12px',
                                    color: 'var(--text-3)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '4px'
                                  }}>
                                    {prop.value.split(',').map((tag, i) => (
                                      <span key={i} style={{
                                        background: 'var(--blue-600)15',
                                        color: 'var(--blue-600)',
                                        padding: '2px 6px',
                                        borderRadius: 'var(--r)',
                                        fontSize: '11px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}>
                                        {tag}
                                        <button
                                          onClick={() => {
                                            const updated = [...selectedProperties];
                                            const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                            const indexToRemove = currentValues.indexOf(tag);
                                            if (indexToRemove > -1) {
                                              currentValues.splice(indexToRemove, 1);
                                              updated[index].value = currentValues.join(',');
                                              setSelectedProperties(updated);
                                            }
                                          }}
                                          style={{
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--blue-600)',
                                            cursor: 'pointer',
                                            padding: '0',
                                            fontSize: '12px',
                                            lineHeight: '1',
                                            borderRadius: '50%',
                                            width: '14px',
                                            height: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                          }}
                                          title={`Remove ${tag}`}
                                        >
                                          <X size={12} />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {prop.property === 'mailing_country' && (
                          <div>
                            <div style={{ display: 'flex', gap: '12px' }}>
                              <div style={{ minWidth: '100px' }}>
                                <select
                                  value={prop.operator || 'is'}
                                  onChange={(e) => {
                                    const updated = [...selectedProperties];
                                    updated[index].operator = e.target.value;
                                    if (e.target.value === 'contains' && prop.searchTerm) {
                                      updated[index].value = prop.searchTerm.trim();
                                    }
                                    setSelectedProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="is">Is</option>
                                  <option value="is not">Is Not</option>
                                  <option value="contains">Contains</option>
                                </select>
                              </div>
                              <div style={{ flex: 1 }}>
                                <div className="filter-property-dropdown-container" data-accounts-index={index} style={{ position: 'relative' }}>
                                  <input
                                    type="text"
                                    placeholder={prop.operator === 'contains' ? "Enter or search country..." : "Search countries..."}
                                    value={prop.searchTerm !== undefined ? prop.searchTerm : (prop.operator === 'contains' ? (prop.value || '') : '')}
                                    onChange={(e) => {
                                      const updated = [...selectedProperties];
                                      updated[index].searchTerm = e.target.value;
                                      if (updated[index].operator === 'contains') {
                                        updated[index].value = e.target.value;
                                      }
                                      setSelectedProperties(updated);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        const customVal = (prop.searchTerm || '').trim();
                                        if (customVal) {
                                          const updated = [...selectedProperties];
                                          if (prop.operator === 'contains') {
                                            updated[index].value = customVal;
                                            updated[index].dropdownOpen = false;
                                            updated[index].searchTerm = '';
                                            setSelectedProperties(updated);
                                          } else {
                                            const matched = getUniqueValues(prop.property).find(c => c.toLowerCase() === customVal.toLowerCase());
                                            if (matched) {
                                              const currentValues = updated[index].value ? updated[index].value.split(',').map(s => s.trim()).filter(Boolean) : [];
                                              if (!currentValues.includes(matched)) {
                                                currentValues.push(matched);
                                              }
                                              updated[index].value = currentValues.join(',');
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedProperties(updated);
                                            }
                                          }
                                        }
                                      }
                                    }}
                                    onFocus={() => {
                                      const updated = [...selectedProperties];
                                      updated[index].dropdownOpen = true;
                                      setSelectedProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                  {prop.dropdownOpen && (
                                    <div style={{
                                      position: 'absolute',
                                      top: '100%',
                                      left: 0,
                                      right: 0,
                                      background: 'var(--surface)',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                      zIndex: 10,
                                      maxHeight: '200px',
                                      overflowY: 'auto',
                                      marginTop: '4px'
                                    }}>
                                      {prop.operator === 'contains' && prop.searchTerm && prop.searchTerm.trim() !== '' && !getUniqueValues(prop.property).some(country => country.toLowerCase() === prop.searchTerm.trim().toLowerCase()) && (
                                        <div
                                          onClick={() => {
                                            const updated = [...selectedProperties];
                                            const customVal = prop.searchTerm.trim();
                                            updated[index].value = customVal;
                                            updated[index].dropdownOpen = false;
                                            updated[index].searchTerm = '';
                                            setSelectedProperties(updated);
                                          }}
                                          style={{
                                            padding: '9px 12px',
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            color: '#15803d',
                                            fontWeight: 500,
                                            borderBottom: '1px solid var(--border-soft)',
                                            backgroundColor: '#f0fdf4',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            transition: 'background 0.15s ease'
                                          }}
                                          onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor = '#dcfce7';
                                          }}
                                          onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor = '#f0fdf4';
                                          }}
                                        >
                                          <Search size={13} style={{ color: '#16a34a', flexShrink: 0 }} />
                                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            Search for &ldquo;<strong>{prop.searchTerm.trim()}</strong>&rdquo;
                                          </span>
                                        </div>
                                      )}
                                      {getUniqueValues(prop.property)
                                        .filter(country => !prop.searchTerm || country.toLowerCase().includes(prop.searchTerm.toLowerCase()))
                                        .slice(0, 200)
                                        .map(country => (
                                          <div
                                            key={country}
                                            onClick={() => {
                                              const updated = [...selectedProperties];
                                              if (prop.operator === 'contains') {
                                                updated[index].value = country;
                                              } else {
                                                const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                                if (currentValues.includes(country)) {
                                                  const indexToRemove = currentValues.indexOf(country);
                                                  currentValues.splice(indexToRemove, 1);
                                                } else {
                                                  currentValues.push(country);
                                                }
                                                updated[index].value = currentValues.join(',');
                                              }
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedProperties(updated);
                                            }}
                                            style={{
                                              padding: '8px 12px',
                                              cursor: 'pointer',
                                              fontSize: '13px',
                                              color: 'var(--text)',
                                              borderBottom: '1px solid var(--border-soft)',
                                              backgroundColor: prop.value && prop.value.split(',').includes(country) ? 'rgba(22, 163, 74, 0.12)' : 'transparent'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.background = 'var(--gray-100)';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.background = prop.value && prop.value.split(',').includes(country) ? 'rgba(22, 163, 74, 0.12)' : 'transparent';
                                            }}
                                          >
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                              <span>{country}</span>
                                              {prop.value && prop.value.split(',').includes(country) && (
                                                <Check size={14} style={{ color: 'var(--green-600)' }} />
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      {getUniqueValues(prop.property).filter(country => !prop.searchTerm || country.toLowerCase().includes(prop.searchTerm.toLowerCase())).length === 0 && (
                                        <div style={{ padding: '10px 12px', fontSize: '12px', color: 'var(--text-3)', textAlign: 'center' }}>
                                          No matching countries
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                                {prop.value && (
                                  <div style={{
                                    marginTop: '8px',
                                    fontSize: '12px',
                                    color: 'var(--text-3)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '4px'
                                  }}>
                                    {prop.value.split(',').filter(Boolean).map((country, i) => (
                                      <span key={i} style={{
                                        background: 'rgba(22, 163, 74, 0.12)',
                                        color: 'var(--green-600)',
                                        padding: '2px 8px',
                                        borderRadius: 'var(--r)',
                                        fontSize: '11px',
                                        fontWeight: 500,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}>
                                        {country}
                                        <button
                                          onClick={() => {
                                            const updated = [...selectedProperties];
                                            if (prop.operator === 'contains') {
                                              updated[index].value = '';
                                              updated[index].searchTerm = '';
                                            } else {
                                              const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                              const indexToRemove = currentValues.indexOf(country);
                                              if (indexToRemove > -1) {
                                                currentValues.splice(indexToRemove, 1);
                                                updated[index].value = currentValues.join(',');
                                              }
                                            }
                                            setSelectedProperties(updated);
                                          }}
                                          style={{
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--green-600)',
                                            cursor: 'pointer',
                                            padding: '0',
                                            fontSize: '12px',
                                            lineHeight: '1',
                                            borderRadius: '50%',
                                            width: '14px',
                                            height: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                          }}
                                          title={`Remove ${country}`}
                                        >
                                          <X size={12} />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {prop.property === 'mailing_state' && (
                          <div>
                            <div style={{ display: 'flex', gap: '12px' }}>
                              <div style={{ minWidth: '100px' }}>
                                <select
                                  value={prop.operator || 'is'}
                                  onChange={(e) => {
                                    const updated = [...selectedProperties];
                                    updated[index].operator = e.target.value;
                                    if (e.target.value === 'contains' && prop.searchTerm) {
                                      updated[index].value = prop.searchTerm.trim();
                                    }
                                    setSelectedProperties(updated);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--r)',
                                    fontSize: '13px',
                                    background: 'var(--surface)',
                                    color: 'var(--text)'
                                  }}
                                >
                                  <option value="is">Is</option>
                                  <option value="is not">Is Not</option>
                                  <option value="contains">Contains</option>
                                </select>
                              </div>
                              <div style={{ flex: 1 }}>
                                <div className="filter-property-dropdown-container" data-accounts-index={index} style={{ position: 'relative' }}>
                                  <input
                                    type="text"
                                    placeholder={prop.operator === 'contains' ? "Enter or search state..." : "Search states..."}
                                    value={prop.searchTerm !== undefined ? prop.searchTerm : (prop.operator === 'contains' ? (prop.value || '') : '')}
                                    onChange={(e) => {
                                      const updated = [...selectedProperties];
                                      updated[index].searchTerm = e.target.value;
                                      if (updated[index].operator === 'contains') {
                                        updated[index].value = e.target.value;
                                      }
                                      setSelectedProperties(updated);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        const customVal = (prop.searchTerm || '').trim();
                                        if (customVal) {
                                          const updated = [...selectedProperties];
                                          if (prop.operator === 'contains') {
                                            updated[index].value = customVal;
                                            updated[index].dropdownOpen = false;
                                            updated[index].searchTerm = '';
                                            setSelectedProperties(updated);
                                          } else {
                                            const matched = getUniqueValues(prop.property).find(s => s.toLowerCase() === customVal.toLowerCase());
                                            if (matched) {
                                              const currentValues = updated[index].value ? updated[index].value.split(',').map(s => s.trim()).filter(Boolean) : [];
                                              if (!currentValues.includes(matched)) {
                                                currentValues.push(matched);
                                              }
                                              updated[index].value = currentValues.join(',');
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedProperties(updated);
                                            }
                                          }
                                        }
                                      }
                                    }}
                                    onFocus={() => {
                                      const updated = [...selectedProperties];
                                      updated[index].dropdownOpen = true;
                                      setSelectedProperties(updated);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 12px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      fontSize: '13px',
                                      background: 'var(--surface)',
                                      color: 'var(--text)'
                                    }}
                                  />
                                  {prop.dropdownOpen && (
                                    <div style={{
                                      position: 'absolute',
                                      top: '100%',
                                      left: 0,
                                      right: 0,
                                      background: 'var(--surface)',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--r)',
                                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                      zIndex: 10,
                                      maxHeight: '200px',
                                      overflowY: 'auto',
                                      marginTop: '4px'
                                    }}>
                                      {prop.operator === 'contains' && prop.searchTerm && prop.searchTerm.trim() !== '' && !getUniqueValues(prop.property).some(state => state.toLowerCase() === prop.searchTerm.trim().toLowerCase()) && (
                                        <div
                                          onClick={() => {
                                            const updated = [...selectedProperties];
                                            const customVal = prop.searchTerm.trim();
                                            updated[index].value = customVal;
                                            updated[index].dropdownOpen = false;
                                            updated[index].searchTerm = '';
                                            setSelectedProperties(updated);
                                          }}
                                          style={{
                                            padding: '9px 12px',
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            color: '#15803d',
                                            fontWeight: 500,
                                            borderBottom: '1px solid var(--border-soft)',
                                            backgroundColor: '#f0fdf4',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            transition: 'background 0.15s ease'
                                          }}
                                          onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor = '#dcfce7';
                                          }}
                                          onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor = '#f0fdf4';
                                          }}
                                        >
                                          <Search size={13} style={{ color: '#16a34a', flexShrink: 0 }} />
                                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            Search for &ldquo;<strong>{prop.searchTerm.trim()}</strong>&rdquo;
                                          </span>
                                        </div>
                                      )}
                                      {getUniqueValues(prop.property)
                                        .filter(state => !prop.searchTerm || state.toLowerCase().includes(prop.searchTerm.toLowerCase()))
                                        .slice(0, 200)
                                        .map(state => (
                                          <div
                                            key={state}
                                            onClick={() => {
                                              const updated = [...selectedProperties];
                                              if (prop.operator === 'contains') {
                                                updated[index].value = state;
                                              } else {
                                                const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                                if (currentValues.includes(state)) {
                                                  const indexToRemove = currentValues.indexOf(state);
                                                  currentValues.splice(indexToRemove, 1);
                                                } else {
                                                  currentValues.push(state);
                                                }
                                                updated[index].value = currentValues.join(',');
                                              }
                                              updated[index].dropdownOpen = false;
                                              updated[index].searchTerm = '';
                                              setSelectedProperties(updated);
                                            }}
                                            style={{
                                              padding: '8px 12px',
                                              cursor: 'pointer',
                                              fontSize: '13px',
                                              color: 'var(--text)',
                                              borderBottom: '1px solid var(--border-soft)',
                                              backgroundColor: prop.value && prop.value.split(',').includes(state) ? 'rgba(22, 163, 74, 0.12)' : 'transparent'
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.background = 'var(--gray-100)';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.background = prop.value && prop.value.split(',').includes(state) ? 'rgba(22, 163, 74, 0.12)' : 'transparent';
                                            }}
                                          >
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                              <span>{state}</span>
                                              {prop.value && prop.value.split(',').includes(state) && (
                                                <Check size={14} style={{ color: 'var(--green-600)' }} />
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      {getUniqueValues(prop.property).filter(state => !prop.searchTerm || state.toLowerCase().includes(prop.searchTerm.toLowerCase())).length === 0 && (
                                        <div style={{ padding: '10px 12px', fontSize: '12px', color: 'var(--text-3)', textAlign: 'center' }}>
                                          No matching states
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                                {prop.value && (
                                  <div style={{
                                    marginTop: '8px',
                                    fontSize: '12px',
                                    color: 'var(--text-3)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '4px'
                                  }}>
                                    {prop.value.split(',').filter(Boolean).map((state, i) => (
                                      <span key={i} style={{
                                        background: 'rgba(22, 163, 74, 0.12)',
                                        color: 'var(--green-600)',
                                        padding: '2px 8px',
                                        borderRadius: 'var(--r)',
                                        fontSize: '11px',
                                        fontWeight: 500,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}>
                                        {state}
                                        <button
                                          onClick={() => {
                                            const updated = [...selectedProperties];
                                            if (prop.operator === 'contains') {
                                              updated[index].value = '';
                                              updated[index].searchTerm = '';
                                            } else {
                                              const currentValues = updated[index].value ? updated[index].value.split(',') : [];
                                              const indexToRemove = currentValues.indexOf(state);
                                              if (indexToRemove > -1) {
                                                currentValues.splice(indexToRemove, 1);
                                                updated[index].value = currentValues.join(',');
                                              }
                                            }
                                            setSelectedProperties(updated);
                                          }}
                                          style={{
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--green-600)',
                                            cursor: 'pointer',
                                            padding: '0',
                                            fontSize: '12px',
                                            lineHeight: '1',
                                            borderRadius: '50%',
                                            width: '14px',
                                            height: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                          }}
                                          title={`Remove ${state}`}
                                        >
                                          <X size={12} />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {prop.property !== 'contact_name' && prop.property !== 'contact_owner' && prop.property !== 'tag' && prop.property !== 'mailing_country' && prop.property !== 'mailing_state' && prop.property !== 'mailing_city' && prop.property !== 'created_time' && prop.property !== 'modified_time' && prop.property !== 'industry' && prop.property !== 'account_type' && prop.property !== 'created_by' && prop.property !== 'modified_by' && prop.property !== 'description' && prop.property !== 'task' && (
                          <input
                            type="text"
                            value={prop.value}
                            onChange={(e) => {
                              const updated = [...selectedProperties];
                              updated[index].value = e.target.value;
                              setSelectedProperties(updated);
                            }}
                            placeholder="Enter value"
                            style={{
                              width: '100%',
                              padding: '8px 12px',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--r)',
                              fontSize: '13px',
                              background: 'var(--surface)',
                              color: 'var(--text)'
                            }}
                          />
                        )}
                      </div>
                    ))}

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => {
                          setSelectedProperties([]);
                          setCurrentProperty('');
                        }}
                        style={{
                          flex: 1,
                          padding: '8px 16px',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--r)',
                          background: 'var(--surface)',
                          color: 'var(--text)',
                          cursor: 'pointer',
                          fontSize: '13px'
                        }}
                      >
                        Clear Filters
                      </button>
                      <button
                        disabled={isApplyingAccountsFilters || accountsFiltersSuccess}
                        onClick={() => {
                          if (isApplyingAccountsFilters || accountsFiltersSuccess) return;
                          const activeFilters = selectedProperties.filter(prop => {
                            if (!prop.property) return false;
                            if (prop.property === 'task') return true;
                            if (['created_time', 'createdTime', 'modified_time', 'modifiedTime', 'closing_date', 'closingDate'].includes(prop.property)) {
                              return Boolean(prop.value || prop.date || (prop.fromDate && prop.toDate) || prop.dateOperator === 'in_the_last');
                            }
                            return Boolean(prop.value && String(prop.value).trim() !== '');
                          });
                          if (activeFilters.length > 0) {
                            setFilterSidebarOpen(false);
                            handleCombinedFilters(activeFilters);
                          } else {
                            setIsApplyingAccountsFilters(false);
                            setIsFilterApplied(false);
                            setCurrentFilterCriteria('');
                            setFilterSidebarOpen(false);
                            if (defaultDealTotalsRef.current.with_deals > 0 || defaultDealTotalsRef.current.without_deals > 0) {
                              setApiDealTotals(defaultDealTotalsRef.current);
                            }
                            fetchDealTotals(true);
                            fetchOpportunities();
                          }
                        }}
                        style={{
                          flex: 1,
                          padding: '8px 16px',
                          border: accountsFiltersSuccess ? '1px solid #10b981' : '1px solid var(--blue-600)',
                          borderRadius: 'var(--r)',
                          background: accountsFiltersSuccess ? '#10b981' : isApplyingAccountsFilters ? '#2563eb' : 'var(--blue-600)',
                          color: 'white',
                          cursor: (isApplyingAccountsFilters || accountsFiltersSuccess) ? 'not-allowed' : 'pointer',
                          fontSize: '13px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          opacity: isApplyingAccountsFilters ? 0.85 : 1,
                          transition: 'all 0.2s ease'
                        }}
                      >
                        {accountsFiltersSuccess ? (
                          <>
                            <Check size={14} /> Applied!
                          </>
                        ) : isApplyingAccountsFilters ? (
                          <>
                            <div style={{
                              width: '13px',
                              height: '13px',
                              border: '2px solid rgba(255,255,255,0.4)',
                              borderTopColor: '#ffffff',
                              borderRadius: '50%',
                              animation: 'satyuktSpin 0.7s linear infinite'
                            }} />
                            Applying...
                          </>
                        ) : (
                          'Apply Filters'
                        )}
                      </button>
                    </div>
                  </>)}
              </div>
            </div>

            <div
              onClick={() => setFilterSidebarOpen(false)}
              style={{
                position: 'absolute',
                top: 0,
                left: '320px',
                right: 0,
                bottom: 0,
                background: 'rgba(0, 0, 0, 0.3)',
                zIndex: 999
              }}
            />
          </>
        )}

      </div>

      {/* Edit Dialog */}
      {showEditDialog && (
        <div
          onClick={closeEditDialog}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'white',
              borderRadius: '8px',
              padding: '24px',
              minWidth: '400px',
              maxWidth: '500px',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)'
            }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '600', color: '#111827' }}>
              Edit {editDialogField.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim()}
            </h3>

            {showEditDialogCustomInput ? (
              <div style={{ marginBottom: '16px' }}>
                <input
                  type="text"
                  value={editDialogCustomValue}
                  onChange={(e) => setEditDialogCustomValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleEditDialogSave(); if (e.key === 'Escape') closeEditDialog(); }}
                  placeholder={`Enter custom ${editDialogField.replace(/([A-Z])/g, ' $1').toLowerCase().trim()}...`}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '14px',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                  autoFocus
                />
              </div>
            ) : isFieldWithDropdown(editDialogField) ? (
              <div style={{ position: 'relative', marginBottom: '16px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '10px 12px',
                    background: 'white',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    color: editDialogValue ? '#111827' : '#6b7280'
                  }}
                  onClick={() => setEditDialogDropdownOpen(!editDialogDropdownOpen)}
                >
                  <span>{editDialogValue || `Select ${editDialogField.replace(/([A-Z])/g, ' $1').toLowerCase().trim()}...`}</span>
                  <ChevronDown size={16} style={{ transition: 'transform 0.2s ease', transform: editDialogDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
                </div>
                {editDialogDropdownOpen && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    background: 'white',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    zIndex: 10,
                    marginTop: '4px',
                    maxHeight: '200px',
                    overflowY: 'auto'
                  }}>
                    {getFieldOptions(editDialogField).map(option => (
                      <button
                        key={option}
                        onClick={() => handleEditDialogOptionSelect(option)}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          background: 'none',
                          border: 'none',
                          textAlign: 'left',
                          cursor: 'pointer',
                          fontSize: '14px',
                          color: '#111827',
                          borderBottom: '1px solid #e5e7eb'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#f3f4f6'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                      >
                        {editDialogField === 'leadStatus' ? statusConfig[option]?.label || option : option}
                      </button>
                    ))}
                    {(user?.role?.toLowerCase().trim() === 'operation' || user?.role?.toLowerCase().trim() === 'operations') && (
                      <button
                        onClick={handleEditDialogCustomInput}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          background: 'none',
                          border: 'none',
                          textAlign: 'left',
                          cursor: 'pointer',
                          fontSize: '14px',
                          fontWeight: '500',
                          color: '#10b981'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#ecfdf5'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                      >
                        + Custom
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <input
                type="text"
                value={editDialogValue}
                onChange={(e) => setEditDialogValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleEditDialogSave(); if (e.key === 'Escape') closeEditDialog(); }}
                placeholder={`Enter ${editDialogField.replace(/([A-Z])/g, ' $1').toLowerCase().trim()}...`}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '14px',
                  marginBottom: '16px',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
                autoFocus
              />
            )}

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={closeEditDialog}
                style={{
                  padding: '8px 16px',
                  background: '#f3f4f6',
                  color: '#374151',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleEditDialogSave}
                style={{
                  padding: '8px 16px',
                  background: '#3b82f6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Details Dialog */}
      {showInvoiceDialog && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
            borderRadius: '16px',
            padding: '32px',
            maxWidth: '520px',
            width: '90%',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.05)',
            animation: 'slideUp 0.3s ease-out'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', paddingBottom: '16px', borderBottom: '2px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 6px -1px rgba(16, 185, 129, 0.3)'
                }}>
                  <FileText size={24} style={{ color: 'white' }} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#1e293b', letterSpacing: '-0.5px' }}>
                    Invoice Details
                  </h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b', fontWeight: '500' }}>
                    Please enter the invoice information
                  </p>
                </div>
              </div>
              <button
                onClick={closeInvoiceDialog}
                style={{
                  background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '10px',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)'; e.currentTarget.style.transform = 'scale(1.05)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)'; e.currentTarget.style.transform = 'scale(1)'; }}
              >
                <X size={20} style={{ color: '#64748b' }} />
              </button>
            </div>

            {/* Form */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Invoice Date */}
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: '#334155', fontSize: '14px', fontWeight: '600' }}>
                  <Calendar size={16} style={{ color: '#10b981' }} />
                  Invoice Date <span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="datetime-local"
                    value={invoiceReceivedTime}
                    onChange={(e) => setInvoiceReceivedTime(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e2e8f0',
                      borderRadius: '10px',
                      fontSize: '14px',
                      outline: 'none',
                      background: '#ffffff',
                      color: '#1e293b',
                      fontWeight: '500',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)'
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = '#10b981'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)'; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.05)'; }}
                  />
                </div>
              </div>

              {/* Tax Amount */}
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: '#334155', fontSize: '14px', fontWeight: '600' }}>
                  <Receipt size={16} style={{ color: '#10b981' }} />
                  Tax Amount <span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <span style={{
                    position: 'absolute',
                    left: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#64748b',
                    fontSize: '15px',
                    fontWeight: '600',
                    pointerEvents: 'none'
                  }}>₹</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={invoiceTaxAmount}
                    onChange={(e) => setInvoiceTaxAmount(e.target.value)}
                    placeholder="Enter tax amount"
                    style={{
                      width: '100%',
                      padding: '12px 16px 12px 36px',
                      border: '2px solid #e2e8f0',
                      borderRadius: '10px',
                      fontSize: '14px',
                      outline: 'none',
                      background: '#ffffff',
                      color: '#1e293b',
                      fontWeight: '500',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)'
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = '#10b981'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)'; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.05)'; }}
                  />
                </div>
              </div>

              {/* Edit Invoice Amount Checkbox */}
              <div style={{
                padding: '16px',
                background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                borderRadius: '12px',
                border: '2px solid #bbf7d0'
              }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={editInvoiceAmount}
                    onChange={(e) => {
                      setEditInvoiceAmount(e.target.checked);
                      if (e.target.checked) {
                        setInvoiceAmount(currentInvoiceAmount);
                      }
                    }}
                    style={{
                      cursor: 'pointer',
                      width: '20px',
                      height: '20px',
                      marginTop: '2px',
                      accentColor: '#10b981'
                    }}
                  />
                  <div>
                    <span style={{ color: '#166534', fontSize: '15px', fontWeight: '600', display: 'block' }}>
                      Do you want to edit the invoice amount?
                    </span>
                    {!editInvoiceAmount && currentInvoiceAmount && (
                      <div style={{ marginTop: '10px', padding: '10px 14px', background: '#ffffff', borderRadius: '8px', fontSize: '13px', color: '#166534', fontWeight: '500', border: '1px solid #bbf7d0' }}>
                        Current Invoice Amount: <span style={{ fontWeight: '700', color: '#059669', fontSize: '14px' }}>₹{parseFloat(currentInvoiceAmount).toLocaleString('en-IN')}</span>
                      </div>
                    )}
                  </div>
                </label>
              </div>

              {/* Invoice Amount Input */}
              {editInvoiceAmount && (
                <div style={{
                  padding: '20px',
                  background: 'linear-gradient(135deg, #fefce8 0%, #fef9c3 100%)',
                  borderRadius: '12px',
                  border: '2px solid #fde047',
                  animation: 'slideDown 0.2s ease-out'
                }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', color: '#854d0e', fontSize: '14px', fontWeight: '600' }}>
                    <DollarSign size={16} style={{ color: '#ca8a04' }} />
                    Invoice Amount <span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <span style={{
                      position: 'absolute',
                      left: '16px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#854d0e',
                      fontSize: '16px',
                      fontWeight: '600',
                      pointerEvents: 'none'
                    }}>₹</span>
                    <input
                      type="number"
                      value={invoiceAmount}
                      onChange={(e) => setInvoiceAmount(e.target.value)}
                      placeholder="Enter invoice amount"
                      style={{
                        width: '100%',
                        padding: '12px 16px 12px 36px',
                        border: '2px solid #fde047',
                        borderRadius: '10px',
                        fontSize: '16px',
                        outline: 'none',
                        background: '#ffffff',
                        color: '#1e293b',
                        fontWeight: '600',
                        transition: 'all 0.2s ease',
                        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)'
                      }}
                      onFocus={(e) => { e.currentTarget.style.borderColor = '#ca8a04'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(202, 138, 4, 0.1)'; }}
                      onBlur={(e) => { e.currentTarget.style.borderColor = '#fde047'; e.currentTarget.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.05)'; }}
                    />
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '12px', marginTop: '8px', paddingTop: '8px' }}>
                <button
                  onClick={closeInvoiceDialog}
                  disabled={isSubmittingInvoice}
                  style={{
                    flex: 1,
                    padding: '14px 20px',
                    background: isSubmittingInvoice ? '#f1f5f9' : 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
                    color: '#64748b',
                    border: '2px solid #cbd5e1',
                    borderRadius: '12px',
                    fontSize: '15px',
                    fontWeight: '600',
                    cursor: isSubmittingInvoice ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)'
                  }}
                  onMouseEnter={(e) => { if (!isSubmittingInvoice) { e.currentTarget.style.background = 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)'; e.currentTarget.style.transform = 'translateY(-1px)'; } }}
                  onMouseLeave={(e) => { if (!isSubmittingInvoice) { e.currentTarget.style.background = 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)'; e.currentTarget.style.transform = 'translateY(0)'; } }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleInvoiceDialogSubmit}
                  disabled={isSubmittingInvoice}
                  style={{
                    flex: 1,
                    padding: '14px 20px',
                    background: isSubmittingInvoice ? '#cbd5e1' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    fontSize: '15px',
                    fontWeight: '700',
                    cursor: isSubmittingInvoice ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    transition: 'all 0.2s ease',
                    boxShadow: isSubmittingInvoice ? 'none' : '0 4px 6px -1px rgba(16, 185, 129, 0.4)'
                  }}
                  onMouseEnter={(e) => { if (!isSubmittingInvoice) { e.currentTarget.style.background = 'linear-gradient(135deg, #059669 0%, #047857 100%)'; e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 8px -1px rgba(16, 185, 129, 0.5)'; } }}
                  onMouseLeave={(e) => { if (!isSubmittingInvoice) { e.currentTarget.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'; e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(16, 185, 129, 0.4)'; } }}
                >
                  {isSubmittingInvoice ? (
                    <>
                      <div style={{
                        width: '18px',
                        height: '18px',
                        border: '3px solid rgba(255, 255, 255, 0.3)',
                        borderTopColor: 'white',
                        borderRadius: '50%',
                        animation: 'spin 0.6s linear infinite'
                      }} />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Check size={18} />
                      <span>Submit</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Details Dialog */}
      {showPaymentDialog && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
            borderRadius: '16px',
            padding: '32px',
            maxWidth: '520px',
            width: '90%',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.05)',
            animation: 'slideUp 0.3s ease-out'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', paddingBottom: '16px', borderBottom: '2px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 6px -1px rgba(139, 92, 246, 0.3)'
                }}>
                  <CreditCard size={24} style={{ color: 'white' }} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#1e293b', letterSpacing: '-0.5px' }}>
                    Payment Details
                  </h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b', fontWeight: '500' }}>
                    Please enter the payment information
                  </p>
                </div>
              </div>
              <button
                onClick={closePaymentDialog}
                style={{
                  background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '10px',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)'; e.currentTarget.style.transform = 'scale(1.05)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)'; e.currentTarget.style.transform = 'scale(1)'; }}
              >
                <X size={20} style={{ color: '#64748b' }} />
              </button>
            </div>

            {/* Form */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Payment Date */}
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: '#334155', fontSize: '14px', fontWeight: '600' }}>
                  <Calendar size={16} style={{ color: '#8b5cf6' }} />
                  Payment Date <span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="datetime-local"
                    value={paymentReceivedTime}
                    onChange={(e) => setPaymentReceivedTime(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e2e8f0',
                      borderRadius: '10px',
                      fontSize: '14px',
                      outline: 'none',
                      background: '#ffffff',
                      color: '#1e293b',
                      fontWeight: '500',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)'
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = '#8b5cf6'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(139, 92, 246, 0.1)'; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.05)'; }}
                  />
                </div>
              </div>

              {/* Info Box */}
              <div style={{
                padding: '16px',
                background: 'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%)',
                borderRadius: '12px',
                border: '2px solid #c4b5fd'
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Clock size={18} style={{ color: 'white' }} />
                  </div>
                  <div>
                    <span style={{ color: '#5b21b6', fontSize: '14px', fontWeight: '600', display: 'block', marginBottom: '4px' }}>
                      Payment Approval Workflow
                    </span>
                    <span style={{ color: '#6d28d9', fontSize: '13px', fontWeight: '500', display: 'block', lineHeight: '1.5' }}>
                      After submitting, the payment will go to the approval queue for operation team review.
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '12px', marginTop: '8px', paddingTop: '8px' }}>
                <button
                  onClick={closePaymentDialog}
                  disabled={isSubmittingPayment}
                  style={{
                    flex: 1,
                    padding: '14px 20px',
                    background: isSubmittingPayment ? '#f1f5f9' : 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
                    color: '#64748b',
                    border: '2px solid #cbd5e1',
                    borderRadius: '12px',
                    fontSize: '15px',
                    fontWeight: '600',
                    cursor: isSubmittingPayment ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)'
                  }}
                  onMouseEnter={(e) => { if (!isSubmittingPayment) { e.currentTarget.style.background = 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)'; e.currentTarget.style.transform = 'translateY(-1px)'; } }}
                  onMouseLeave={(e) => { if (!isSubmittingPayment) { e.currentTarget.style.background = 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)'; e.currentTarget.style.transform = 'translateY(0)'; } }}
                >
                  Cancel
                </button>
                <button
                  onClick={handlePaymentDialogSubmit}
                  disabled={isSubmittingPayment}
                  style={{
                    flex: 1,
                    padding: '14px 20px',
                    background: isSubmittingPayment ? '#cbd5e1' : 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    fontSize: '15px',
                    fontWeight: '700',
                    cursor: isSubmittingPayment ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    transition: 'all 0.2s ease',
                    boxShadow: isSubmittingPayment ? 'none' : '0 4px 6px -1px rgba(139, 92, 246, 0.4)'
                  }}
                  onMouseEnter={(e) => { if (!isSubmittingPayment) { e.currentTarget.style.background = 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)'; e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 8px -1px rgba(139, 92, 246, 0.5)'; } }}
                  onMouseLeave={(e) => { if (!isSubmittingPayment) { e.currentTarget.style.background = 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'; e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(139, 92, 246, 0.4)'; } }}
                >
                  {isSubmittingPayment ? (
                    <>
                      <div style={{
                        width: '18px',
                        height: '18px',
                        border: '3px solid rgba(255, 255, 255, 0.3)',
                        borderTopColor: 'white',
                        borderRadius: '50%',
                        animation: 'spin 0.6s linear infinite'
                      }} />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Check size={18} />
                      <span>Submit</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>

      {/* Payment Approval Sidebar with Tabs - UPDATED */}
      {paymentApprovalSidebarOpen && (isOperationRole || isAccountsUser) && (
        <>
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.25)',
              zIndex: 9999
            }}
            onClick={() => setPaymentApprovalSidebarOpen(false)}
          />
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              bottom: 0,
              width: '400px',
              maxWidth: '100vw',
              background: 'var(--surface)',
              borderLeft: '1px solid var(--border)',
              zIndex: 10000,
              overflowY: 'auto'
            }}>
            <div style={{
              padding: '20px',
              borderBottom: '1px solid var(--border)',
              background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <h3 style={{ margin: 0, color: 'white', fontSize: '18px', fontWeight: '600' }}>
                  Approvals
                </h3>
                <button
                  onClick={() => setPaymentApprovalSidebarOpen(false)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    border: 'none',
                    color: 'white',
                    cursor: 'pointer',
                    padding: '6px',
                    borderRadius: '50%'
                  }}
                >
                  <X size={20} />
                </button>
              </div>
              <p style={{ margin: '8px 0 0 0', color: 'rgba(255, 255, 255, 0.9)', fontSize: '13px' }}>
                {pendingPaymentApprovals.length + pendingInvoiceApprovals.length} approval(s) pending
              </p>

              {/* Tabs */}
              <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                <button
                  onClick={() => setApprovalActiveTab('payment')}
                  style={{
                    padding: '8px 16px',
                    background: approvalActiveTab === 'payment' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.1)',
                    color: 'white',
                    border: approvalActiveTab === 'payment' ? '1px solid rgba(255, 255, 255, 0.5)' : '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: 'var(--r)',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span style={{ fontSize: '16px' }}>₹</span>
                  Payment
                  {pendingPaymentApprovals.length > 0 && (
                    <span style={{
                      background: '#10b981',
                      color: 'white',
                      fontSize: '10px',
                      fontWeight: '600',
                      minWidth: '18px',
                      height: '18px',
                      borderRadius: '9px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 6px'
                    }}>
                      {pendingPaymentApprovals.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setApprovalActiveTab('invoice')}
                  style={{
                    padding: '8px 16px',
                    background: approvalActiveTab === 'invoice' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.1)',
                    color: 'white',
                    border: approvalActiveTab === 'invoice' ? '1px solid rgba(255, 255, 255, 0.5)' : '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: 'var(--r)',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span style={{ fontSize: '16px' }}>📄</span>
                  Invoice
                  {pendingInvoiceApprovals.length > 0 && (
                    <span style={{
                      background: '#06b6d4',
                      color: 'white',
                      fontSize: '10px',
                      fontWeight: '600',
                      minWidth: '18px',
                      height: '18px',
                      borderRadius: '9px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 6px'
                    }}>
                      {pendingInvoiceApprovals.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div style={{ padding: '20px' }}>
              {approvalActiveTab === 'payment' ? (
                <>
                  {loadingPaymentApprovals ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                      <div style={{
                        width: '32px',
                        height: '32px',
                        border: '3px solid #8b5cf6',
                        borderTopColor: 'transparent',
                        borderRadius: '50%',
                        animation: 'spin 0.7s linear infinite',
                        margin: '0 auto 16px'
                      }} />
                      <p style={{ color: 'var(--text-3)', fontSize: '14px' }}>Loading pending payment approvals...</p>
                    </div>
                  ) : pendingPaymentApprovals.length === 0 ? (
                    <div style={{
                      textAlign: 'center',
                      padding: '40px 20px',
                      background: 'var(--gray-50)',
                      borderRadius: '12px',
                      border: '1px dashed var(--border)'
                    }}>
                      <span style={{ fontSize: '48px', color: '#10b981', marginBottom: '12px', display: 'block' }}>₹</span>
                      <p style={{ color: 'var(--text-3)', fontSize: '14px', margin: 0 }}>
                        No pending payment approvals
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {pendingPaymentApprovals.map((deal) => (
                        <div
                          key={deal.deal_id || deal.id}
                          style={{
                            background: 'white',
                            border: '1px solid var(--border)',
                            borderRadius: '12px',
                            padding: '16px',
                            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)'
                          }}
                        >
                          <div style={{ marginBottom: '12px' }}>
                            <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: '600', color: 'var(--text)' }}>
                              {deal.deal_name || 'Unnamed Deal'}
                            </h4>
                            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-3)' }}>
                              {deal.account_number || 'No Account Number'}
                            </p>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px', fontSize: '13px' }}>
                            <div>
                              <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>Current Stage:</span>
                              <span style={{ color: deal.current_stage === null ? '#6b7280' : 'var(--text)', fontWeight: '500', marginLeft: '4px' }}>
                                {deal.current_stage === null ? 'null' : (deal.current_stage || 'Invoiced')}
                              </span>
                            </div>
                            <div>
                              <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>Requested Stage:</span>
                              <span style={{ color: '#10b981', fontWeight: '500', marginLeft: '4px' }}>
                                {deal.requested_stage || 'Paid'}
                              </span>
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px', fontSize: '13px' }}>
                            <div>
                              <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>Amount:</span>
                              <span style={{ color: 'var(--text)', fontWeight: '500', marginLeft: '4px' }}>
                                {deal.deal_amount ? `₹${deal.deal_amount}` : '-'}
                              </span>
                            </div>
                            <div>
                              <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>Deal Owner:</span>
                              <span style={{ color: 'var(--text)', fontWeight: '500', marginLeft: '4px' }}>
                                {deal.deal_owner || '-'}
                              </span>
                            </div>
                          </div>

                          <div style={{ marginBottom: '12px', fontSize: '13px' }}>
                            <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>Payment Date:</span>
                            <span style={{ color: 'var(--text)', fontWeight: '500', marginLeft: '4px' }}>
                              {deal.payment_received_time || '-'}
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              onClick={() => handleApprovePayment(deal.deal_id || deal.id)}
                              style={{
                                flex: 1,
                                padding: '10px 16px',
                                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px'
                              }}
                            >
                              <Check size={16} /> Approve
                            </button>
                            <button
                              onClick={() => handleDeclinePayment(deal.deal_id || deal.id, deal.current_stage)}
                              style={{
                                flex: 1,
                                padding: '10px 16px',
                                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px'
                              }}
                            >
                              <X size={16} /> Decline
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  {loadingInvoiceApprovals ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                      <div style={{
                        width: '32px',
                        height: '32px',
                        border: '3px solid #06b6d4',
                        borderTopColor: 'transparent',
                        borderRadius: '50%',
                        animation: 'spin 0.7s linear infinite',
                        margin: '0 auto 16px'
                      }} />
                      <p style={{ color: 'var(--text-3)', fontSize: '14px' }}>Loading pending invoice approvals...</p>
                    </div>
                  ) : pendingInvoiceApprovals.length === 0 ? (
                    <div style={{
                      textAlign: 'center',
                      padding: '40px 20px',
                      background: 'var(--gray-50)',
                      borderRadius: '12px',
                      border: '1px dashed var(--border)'
                    }}>
                      <span style={{ fontSize: '48px', color: '#06b6d4', marginBottom: '12px', display: 'block' }}>📄</span>
                      <p style={{ color: 'var(--text-3)', fontSize: '14px', margin: 0 }}>
                        No pending invoice approvals
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {pendingInvoiceApprovals.map((deal) => (
                        <div
                          key={deal.deal_id || deal.id}
                          style={{
                            background: 'white',
                            border: '1px solid var(--border)',
                            borderRadius: '12px',
                            padding: '16px',
                            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)'
                          }}
                        >
                          <div style={{ marginBottom: '12px' }}>
                            <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: '600', color: 'var(--text)' }}>
                              {deal.deal_name || 'Unnamed Deal'}
                            </h4>
                            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-3)' }}>
                              {deal.account_number || 'No Account Number'}
                            </p>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px', fontSize: '13px' }}>
                            <div>
                              <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>Current Stage:</span>
                              <span style={{ color: 'var(--text)', fontWeight: '500', marginLeft: '4px' }}>
                                {deal.current_stage || 'Proposal'}
                              </span>
                            </div>
                            <div>
                              <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>Requested Stage:</span>
                              <span style={{ color: '#06b6d4', fontWeight: '500', marginLeft: '4px' }}>
                                {deal.requested_stage || 'Invoiced'}
                              </span>
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px', fontSize: '13px' }}>
                            <div>
                              <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>Amount:</span>
                              <span style={{ color: 'var(--text)', fontWeight: '500', marginLeft: '4px' }}>
                                {deal.deal_amount ? `₹${deal.deal_amount}` : '-'}
                              </span>
                            </div>
                            <div>
                              <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>Deal Owner:</span>
                              <span style={{ color: 'var(--text)', fontWeight: '500', marginLeft: '4px' }}>
                                {deal.deal_owner || '-'}
                              </span>
                            </div>
                          </div>

                          <div style={{ marginBottom: '12px', fontSize: '13px' }}>
                            <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>Invoice Date:</span>
                            <span style={{ color: 'var(--text)', fontWeight: '500', marginLeft: '4px' }}>
                              {deal.invoice_received_time || '-'}
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              onClick={() => handleApproveInvoice(deal.deal_id || deal.id)}
                              style={{
                                flex: 1,
                                padding: '10px 16px',
                                background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px'
                              }}
                            >
                              <Check size={16} /> Approve
                            </button>
                            <button
                              onClick={() => handleDeclineInvoice(deal.deal_id || deal.id, deal.current_stage)}
                              style={{
                                flex: 1,
                                padding: '10px 16px',
                                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px'
                              }}
                            >
                              <X size={16} /> Decline
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
