import React, { useState, useEffect } from 'react';
import { Send, Check, X, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

const CoOwnerApproval = ({ 
  coOwner, 
  leadId, 
  onApprovalSent,
  currentUserName 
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

  const handleSendApproval = () => {
    if (!coOwner) {
      toast.error('Please select a co-owner first');
      return;
    }

    if (!leadId) {
      toast.error('No lead selected');
      return;
    }

    setIsSending(true);

    // Simulate sending - just trigger callback with notification data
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
