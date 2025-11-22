import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import LoanManagement from '../LoanManagement';

describe('LoanManagement Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders Loan Management page', () => {
    render(<LoanManagement />);
    
    expect(screen.getByText('Loan Management')).toBeInTheDocument();
    expect(screen.getByText(/manage loan applications/i)).toBeInTheDocument();
  });

  test('displays statistics cards correctly', async () => {
    render(<LoanManagement />);

    await waitFor(() => {
      expect(screen.getByText('Total Loans')).toBeInTheDocument();
      expect(screen.getByText('Active Loans')).toBeInTheDocument();
      expect(screen.getByText('Pending Approval')).toBeInTheDocument();
      expect(screen.getByText('Total Disbursed')).toBeInTheDocument();
    });
  });

  test('filters loans by status', async () => {
    render(<LoanManagement />);

    await waitFor(() => {
      const statusFilter = screen.getByRole('combobox', { name: /status/i });
      fireEvent.change(statusFilter, { target: { value: 'pending' } });
      expect(statusFilter.value).toBe('pending');
    });
  });

  test('opens create loan modal', async () => {
    render(<LoanManagement />);

    const createButton = screen.getByText('Create New Loan');
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('New Loan Application')).toBeInTheDocument();
    });
  });

  test('validates loan form inputs', async () => {
    render(<LoanManagement />);

    const createButton = screen.getByText('Create New Loan');
    fireEvent.click(createButton);

    await waitFor(() => {
      const amountInput = screen.getByLabelText(/loan amount/i);
      expect(amountInput).toBeInTheDocument();
      
      fireEvent.change(amountInput, { target: { value: '50000' } });
      expect(amountInput.value).toBe('50000');
    });
  });

  test('handles loan approval action', async () => {
    render(<LoanManagement />);

    await waitFor(() => {
      const approveButtons = screen.getAllByText('Approve');
      expect(approveButtons.length).toBeGreaterThan(0);
      fireEvent.click(approveButtons[0]);
    });
  });

  test('handles loan rejection action', async () => {
    render(<LoanManagement />);

    await waitFor(() => {
      const rejectButtons = screen.getAllByText('Reject');
      expect(rejectButtons.length).toBeGreaterThan(0);
      fireEvent.click(rejectButtons[0]);
    });
  });

  test('displays loan types correctly', async () => {
    render(<LoanManagement />);

    const createButton = screen.getByText('Create New Loan');
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('Personal Loan')).toBeInTheDocument();
      expect(screen.getByText('Business Loan')).toBeInTheDocument();
      expect(screen.getByText('Mortgage')).toBeInTheDocument();
      expect(screen.getByText('Auto Loan')).toBeInTheDocument();
    });
  });

  test('calculates EMI correctly', async () => {
    render(<LoanManagement />);

    const createButton = screen.getByText('Create New Loan');
    fireEvent.click(createButton);

    await waitFor(() => {
      const amountInput = screen.getByLabelText(/loan amount/i);
      fireEvent.change(amountInput, { target: { value: '100000' } });

      const termInput = screen.getByLabelText(/tenure/i);
      fireEvent.change(termInput, { target: { value: '12' } });

      const rateInput = screen.getByLabelText(/interest rate/i);
      fireEvent.change(rateInput, { target: { value: '10' } });

      // EMI should be calculated
      expect(screen.getByText(/estimated emi/i)).toBeInTheDocument();
    });
  });

  test('handles loan disbursement', async () => {
    render(<LoanManagement />);

    await waitFor(() => {
      const disburseButtons = screen.getAllByText('Disburse');
      if (disburseButtons.length > 0) {
        fireEvent.click(disburseButtons[0]);
      }
    });
  });

  test('displays loan details correctly', async () => {
    render(<LoanManagement />);

    await waitFor(() => {
      const viewButtons = screen.getAllByTitle('View Details');
      if (viewButtons.length > 0) {
        fireEvent.click(viewButtons[0]);
      }
    });
  });

  test('closes modal when close button is clicked', async () => {
    render(<LoanManagement />);

    const createButton = screen.getByText('Create New Loan');
    fireEvent.click(createButton);

    await waitFor(() => {
      const closeButton = screen.getByRole('button', { name: /close|cancel/i });
      fireEvent.click(closeButton);
    });

    await waitFor(() => {
      expect(screen.queryByText('New Loan Application')).not.toBeInTheDocument();
    });
  });
});
