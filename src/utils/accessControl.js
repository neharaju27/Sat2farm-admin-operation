/**
 * User Access Control Configuration
 * 
 * This file centralizes all user-specific access control rules for the application.
 * Add or modify user permissions here to apply restrictions across the application.
 * 
 * USAGE:
 * 1. Add usernames to the appropriate arrays below to apply restrictions
 * 2. Import and use the helper functions in your components
 * 3. Configuration is case-insensitive (usernames are normalized to lowercase)
 */

// ── USER ACCESS CONTROL CONFIGURATION ────────────────────────────────────────
export const USER_ACCESS_CONTROL = {
  // Users who can view operation data when applying contact_owner filter
  // When these users apply a contact_owner filter, they will see data as if they were the 'operation' user
  usersWithOperationViewAccess: [
    // Add more users here as needed, e.g., 'john', 'jane'
  ],

  // Users who can only edit/add/delete leads where they are the contact_owner
  // These users cannot modify leads owned by others
  usersRestrictedToOwnLeads: [
    // Add more users here as needed, e.g., 'john', 'jane'
  ],

  // Contact owner options to hide for specific users
  // Format: { username: ['option1', 'option2', ...] }
  // These options will be hidden from dropdowns for the specified users
  hiddenContactOwnerOptions: {
    // Add more users and their hidden options, e.g.:
    // 'john': ['operation', 'Sat', 'Admin'],
    // 'jane': ['operation']
  }
};

// ── HELPER FUNCTIONS ──────────────────────────────────────────────────────────

/**
 * Normalizes username to lowercase for comparison
 * @param {string} userName - The username to normalize
 * @returns {string} Normalized lowercase username
 */
const normalizeUserName = (userName) => {
  return String(userName || '').toLowerCase().trim();
};

/**
 * Checks if a user has operation view access
 * @param {string} userName - The username to check
 * @returns {boolean} True if user can view operation data when filtering
 */
export const hasOperationViewAccess = (userName) => {
  return USER_ACCESS_CONTROL.usersWithOperationViewAccess.includes(
    normalizeUserName(userName)
  );
};

/**
 * Checks if a user is restricted to their own leads only
 * @param {string} userName - The username to check
 * @returns {boolean} True if user can only modify their own leads
 */
export const isRestrictedToOwnLeads = (userName) => {
  return USER_ACCESS_CONTROL.usersRestrictedToOwnLeads.includes(
    normalizeUserName(userName)
  );
};

/**
 * Gets the list of contact owner options to hide for a specific user
 * @param {string} userName - The username to check
 * @returns {string[]} Array of contact owner options to hide
 */
export const getHiddenContactOwnerOptions = (userName) => {
  const normalizedName = normalizeUserName(userName);
  return USER_ACCESS_CONTROL.hiddenContactOwnerOptions[normalizedName] || [];
};

/**
 * Filters a list of contact owner options by removing hidden options for a user
 * @param {string[]} options - The list of contact owner options to filter
 * @param {string} userName - The username to check against
 * @returns {string[]} Filtered list of contact owner options
 */
export const filterContactOwnerOptions = (options, userName) => {
  const hiddenOptions = getHiddenContactOwnerOptions(userName);
  
  if (hiddenOptions.length === 0) {
    return options;
  }

  return options.filter(owner => {
    const ownerLower = normalizeUserName(owner);
    return !hiddenOptions.some(hidden => ownerLower === normalizeUserName(hidden));
  });
};

/**
 * Checks if a user can modify a lead based on contact owner
 * @param {string} userName - The username to check
 * @param {string} leadContactOwner - The contact owner of the lead
 * @returns {boolean} True if user can modify the lead
 */
export const canModifyLead = (userName, leadContactOwner) => {
  // If user is not restricted, they can modify any lead
  if (!isRestrictedToOwnLeads(userName)) {
    return true;
  }

  // If restricted, user can only modify leads where they are the contact owner
  return normalizeUserName(leadContactOwner) === normalizeUserName(userName);
};

/**
 * Checks if a user has sales role
 * @param {string} userRole - The user role to check
 * @returns {boolean} True if user is sales
 */
export const isSalesRole = (userRole) => {
  const normalizedRole = String(userRole || '').toLowerCase().trim();
  return normalizedRole === 'sales';
};

/**
 * Checks if a user is the operation role
 * @param {string} userName - The username to check
 * @returns {boolean} True if user is operation
 */
export const isOperationUser = (userName) => {
  const normalized = normalizeUserName(userName);
  return normalized === 'operation' || normalized.includes('operation');
};
