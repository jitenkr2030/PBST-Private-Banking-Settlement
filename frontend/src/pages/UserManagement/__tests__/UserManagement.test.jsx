import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import UserManagement from '../UserManagement';

// Mock fetch API
global.fetch = jest.fn();

describe('UserManagement Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders User Management page correctly', () => {
    render(<UserManagement />);
    
    expect(screen.getByText('User Management')).toBeInTheDocument();
    expect(screen.getByText('Manage system users, roles, and permissions')).toBeInTheDocument();
  });

  test('displays statistics cards', async () => {
    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText('Total Users')).toBeInTheDocument();
      expect(screen.getByText('Active Users')).toBeInTheDocument();
      expect(screen.getByText('Inactive Users')).toBeInTheDocument();
      expect(screen.getByText('Administrators')).toBeInTheDocument();
    });
  });

  test('filters users by search term', async () => {
    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText('John Smith')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search users...');
    fireEvent.change(searchInput, { target: { value: 'John' } });

    expect(screen.getByText('John Smith')).toBeInTheDocument();
  });

  test('filters users by role', async () => {
    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText('All Roles')).toBeInTheDocument();
    });

    const roleFilter = screen.getByRole('combobox', { name: /role/i });
    fireEvent.change(roleFilter, { target: { value: 'admin' } });

    // Verify filtering logic
    expect(roleFilter.value).toBe('admin');
  });

  test('opens create user modal when Add User button is clicked', async () => {
    render(<UserManagement />);

    const addButton = screen.getByText('Add User');
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(screen.getByText('Create New User')).toBeInTheDocument();
    });
  });

  test('opens edit modal when edit button is clicked', async () => {
    render(<UserManagement />);

    await waitFor(() => {
      const editButtons = screen.getAllByTitle('Edit User');
      fireEvent.click(editButtons[0]);
    });

    await waitFor(() => {
      expect(screen.getByText('Edit User')).toBeInTheDocument();
    });
  });

  test('creates a new user successfully', async () => {
    render(<UserManagement />);

    // Open create modal
    const addButton = screen.getByText('Add User');
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(screen.getByText('Create New User')).toBeInTheDocument();
    });

    // Fill in form
    fireEvent.change(screen.getByLabelText('First Name'), {
      target: { value: 'Test' }
    });
    fireEvent.change(screen.getByLabelText('Last Name'), {
      target: { value: 'User' }
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'test.user@bank.com' }
    });
    fireEvent.change(screen.getByLabelText('Phone'), {
      target: { value: '+1-555-0199' }
    });

    // Submit form
    const createButton = screen.getByText('Create User');
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(screen.queryByText('Create New User')).not.toBeInTheDocument();
    });
  });

  test('toggles user status when status button is clicked', async () => {
    render(<UserManagement />);

    await waitFor(() => {
      const statusButtons = screen.getAllByText('active');
      expect(statusButtons.length).toBeGreaterThan(0);
    });

    const statusButton = screen.getAllByText('active')[0];
    fireEvent.click(statusButton);

    // Status should toggle
    await waitFor(() => {
      expect(screen.getByText('inactive')).toBeInTheDocument();
    });
  });

  test('handles user deletion confirmation', async () => {
    // Mock window.confirm
    window.confirm = jest.fn(() => true);

    render(<UserManagement />);

    await waitFor(() => {
      const deleteButtons = screen.getAllByTitle('Delete User');
      expect(deleteButtons.length).toBeGreaterThan(0);
    });

    const deleteButton = screen.getAllByTitle('Delete User')[0];
    fireEvent.click(deleteButton);

    expect(window.confirm).toHaveBeenCalledWith('Are you sure you want to delete this user?');
  });

  test('validates form inputs', async () => {
    render(<UserManagement />);

    const addButton = screen.getByText('Add User');
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(screen.getByText('Create New User')).toBeInTheDocument();
    });

    // Try to submit empty form
    const createButton = screen.getByText('Create User');
    fireEvent.click(createButton);

    // Form should not submit without required fields
    expect(screen.getByText('Create New User')).toBeInTheDocument();
  });

  test('handles permission changes', async () => {
    render(<UserManagement />);

    const addButton = screen.getByText('Add User');
    fireEvent.click(addButton);

    await waitFor(() => {
      const viewAccountsCheckbox = screen.getByLabelText('View Accounts');
      expect(viewAccountsCheckbox).toBeInTheDocument();
      
      fireEvent.click(viewAccountsCheckbox);
      expect(viewAccountsCheckbox).toBeChecked();
    });
  });

  test('displays user data correctly in table', async () => {
    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText('John Smith')).toBeInTheDocument();
      expect(screen.getByText('john.smith@bank.com')).toBeInTheDocument();
      expect(screen.getByText('Administrator')).toBeInTheDocument();
      expect(screen.getByText('IT')).toBeInTheDocument();
    });
  });

  test('handles working days selection', async () => {
    render(<UserManagement />);

    const addButton = screen.getByText('Add User');
    fireEvent.click(addButton);

    await waitFor(() => {
      // Check if form renders
      expect(screen.getByText('Create New User')).toBeInTheDocument();
    });
  });

  test('closes modal when cancel button is clicked', async () => {
    render(<UserManagement />);

    const addButton = screen.getByText('Add User');
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(screen.getByText('Create New User')).toBeInTheDocument();
    });

    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByText('Create New User')).not.toBeInTheDocument();
    });
  });

  test('displays 2FA status correctly', async () => {
    render(<UserManagement />);

    await waitFor(() => {
      const twoFactorIcons = screen.getAllByTitle(/enabled|disabled/i);
      expect(twoFactorIcons.length).toBeGreaterThan(0);
    });
  });

  test('handles role selection in form', async () => {
    render(<UserManagement />);

    const addButton = screen.getByText('Add User');
    fireEvent.click(addButton);

    await waitFor(() => {
      const roleSelect = screen.getByLabelText('Role');
      fireEvent.change(roleSelect, { target: { value: 'manager' } });
      expect(roleSelect.value).toBe('manager');
    });
  });

  test('displays correct statistics based on user data', async () => {
    render(<UserManagement />);

    await waitFor(() => {
      // Verify stats are calculated correctly
      const totalUsers = screen.getByText('Total Users');
      expect(totalUsers.parentElement).toHaveTextContent('6');
    });
  });
});
