import React, { useState, useEffect } from 'react';
import { Send, Check, X, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

const CoOwnerApproval = ({
  coOwner,
  leadId,
  onApprovalSent,
  currentUserName,
  userRole,
  accountName
}) => {
  const [isSending, setIsSending] = useState(false);
  const [approvalStatus, setApprovalStatus] = useState(null); // 'pending', 'approved', 'rejected'

  // Load saved approval status from localStorage when leadId changes
  useEffect(() => {
    if (leadId) {
      const saved = localStorage.getItem(`coOwnerApproval_${leadId}`);
      if (saved) {
        setApprovalStatus(JSON.parse(saved));
      }
    }
  }, [leadId]);

  // Clear approval status when co-owner changes (allows resubmission after rejection)
  useEffect(() => {
    if (coOwner) {
      setApprovalStatus(null);
      localStorage.removeItem(`coOwnerApproval_${leadId}`);
    }
  }, [coOwner, leadId]);

  const handleSendApproval = async () => {
    if (!accountName) {
      toast.error('Please enter account name first');
      return;
    }

    if (!coOwner) {
      toast.error('Please select an account owner first');
      return;
    }

    if (!leadId) {
      toast.error('No lead selected');
      return;
    }

    if (!currentUserName) {
      toast.error('User not authenticated');
      return;
    }

    setIsSending(true);

    // Check if user is sales role - if so, call API
    const isSales = String(userRole || '').toLowerCase().trim() === 'sales';

    if (isSales) {
      try {
        // Call the convert API directly for sales role
        const apiUrl = `${import.meta.env.VITE_LEAD_MOVE_TO_ACCOUNT_API_URL}?id=${leadId}&user=${encodeURIComponent(currentUserName)}&account_name=${encodeURIComponent(accountName)}&co_owners=${encodeURIComponent(coOwner)}`;

        const response = await fetch(apiUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        const notificationData = {
          id: Date.now(),
          lead_id: String(leadId),
          co_owner: coOwner,
          requested_by: currentUserName,
          status: 'pending',
          created_at: new Date().toISOString()
        };

        toast.success('Approval request sent successfully');
        setApprovalStatus('pending');

        // Save approval status to localStorage
        localStorage.setItem(`coOwnerApproval_${leadId}`, JSON.stringify('pending'));

        if (onApprovalSent) {
          onApprovalSent(notificationData);
        }
      } catch (error) {
        console.error('Error converting lead to account:', error);
        toast.error('Failed to convert lead to account');
      } finally {
        setIsSending(false);
      }
    } else {
      // For non-sales roles, use the simulated approach
      setTimeout(() => {
        const notificationData = {
          id: Date.now(),
          lead_id: String(leadId),
          co_owner: coOwner,
          requested_by: currentUserName,
          status: 'pending',
          created_at: new Date().toISOString()
        };

        toast.success('Approval request sent successfully');
        setApprovalStatus('pending');

        // Save approval status to localStorage
        localStorage.setItem(`coOwnerApproval_${leadId}`, JSON.stringify('pending'));

        if (onApprovalSent) {
          onApprovalSent(notificationData);
        }

        setIsSending(false);
      }, 500);
    }
  };

  const getStatusIcon = () => {
    switch (approvalStatus) {
      case 'pending':
        return <Clock	size={14} style={{ color: '#f59e0b' }} />;
      case 'approved':
        return <Check size={14} style={{ color: '#10b981' }} />;
      case 'rejected':
        return <X size={14} style={{ color: '#ef4444' }} />;
      default:
        return null;
    }
  };

  const getStatusText = () => {
    switch (approvalStatus) {
      case 'pending':
        return 'Approval Pending';
      case 'approved':
        return 'Approved';
      case 'rejected':
        return 'Rejected';
      default:
        return '';
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      {approvalStatus ? (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 12px',
          borderRadius: 'var(--r)',
          fontSize: '12px',
          fontWeight: '500',
          background: approvalStatus === 'pending' 
            ? '#fef3c7' 
            : approvalStatus === 'approved' 
            ? '#d1fae5' 
            : '#fee2e2',
          color: approvalStatus === 'pending' 
            ? '#92400e' 
            : approvalStatus === 'approved' 
            ? '#065f46' 
            : '#991b1b'
        }}>
          {getStatusIcon()}
          {getStatusText()}
        </div>
      ) : (
        <button
          onClick={handleSendApproval}
          disabled={isSending || !coOwner}
          style={{
            padding: '8px 16px',
            background: isSending || !coOwner ? 'var(--gray-400)' : 'var(--blue-600)',
            color: 'white',
            border: 'none',
            borderRadius: 'var(--r)',
            cursor: isSending || !coOwner ? 'not-allowed' : 'pointer',
            fontSize: '13px',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            opacity: isSending || !coOwner ? 0.6 : 1
          }}
        >
          <Send size={14} />
          {isSending ? 'Sending...' : 'Send Approval Request'}
        </button>
      )}
    </div>
  );
};

export default CoOwnerApproval;
