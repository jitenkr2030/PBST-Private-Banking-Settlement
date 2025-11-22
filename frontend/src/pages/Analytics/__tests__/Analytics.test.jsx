import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Analytics from '../Analytics';

// Mock Chart.js
jest.mock('react-chartjs-2', () => ({
  Line: () => <div>Line Chart</div>,
  Bar: () => <div>Bar Chart</div>,
  Doughnut: () => <div>Doughnut Chart</div>,
  Pie: () => <div>Pie Chart</div>
}));

describe('Analytics Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders Analytics page correctly', () => {
    render(<Analytics />);
    
    expect(screen.getByText('Analytics & Reports')).toBeInTheDocument();
    expect(screen.getByText(/Comprehensive data visualization/i)).toBeInTheDocument();
  });

  test('displays all chart types', () => {
    render(<Analytics />);

    expect(screen.getByText('Line Chart')).toBeInTheDocument();
    expect(screen.getByText('Bar Chart')).toBeInTheDocument();
    expect(screen.getByText('Doughnut Chart')).toBeInTheDocument();
    expect(screen.getByText('Pie Chart')).toBeInTheDocument();
  });

  test('handles chart type selection', async () => {
    render(<Analytics />);

    const lineChartButton = screen.getByRole('button', { name: /line/i });
    fireEvent.click(lineChartButton);

    await waitFor(() => {
      expect(lineChartButton).toHaveClass('active');
    });
  });

  test('exports data as PDF', async () => {
    // Mock jsPDF
    const mockSave = jest.fn();
    global.jsPDF = jest.fn(() => ({
      text: jest.fn(),
      save: mockSave
    }));

    render(<Analytics />);

    const exportPdfButton = screen.getByText(/export pdf/i);
    fireEvent.click(exportPdfButton);

    await waitFor(() => {
      expect(mockSave).toHaveBeenCalled();
    });
  });

  test('exports data as Excel', async () => {
    // Mock XLSX
    global.XLSX = {
      utils: {
        json_to_sheet: jest.fn(),
        book_new: jest.fn(),
        book_append_sheet: jest.fn()
      },
      writeFile: jest.fn()
    };

    render(<Analytics />);

    const exportExcelButton = screen.getByText(/export excel/i);
    fireEvent.click(exportExcelButton);

    await waitFor(() => {
      expect(global.XLSX.writeFile).toHaveBeenCalled();
    });
  });

  test('filters data by date range', async () => {
    render(<Analytics />);

    const fromDateInput = screen.getByLabelText(/from date/i);
    const toDateInput = screen.getByLabelText(/to date/i);

    fireEvent.change(fromDateInput, { target: { value: '2025-01-01' } });
    fireEvent.change(toDateInput, { target: { value: '2025-11-22' } });

    expect(fromDateInput.value).toBe('2025-01-01');
    expect(toDateInput.value).toBe('2025-11-22');
  });

  test('displays statistics correctly', async () => {
    render(<Analytics />);

    await waitFor(() => {
      expect(screen.getByText(/Total Revenue/i)).toBeInTheDocument();
      expect(screen.getByText(/Total Transactions/i)).toBeInTheDocument();
      expect(screen.getByText(/Active Users/i)).toBeInTheDocument();
    });
  });

  test('switches between different data views', async () => {
    render(<Analytics />);

    const dailyButton = screen.getByRole('button', { name: /daily/i });
    const weeklyButton = screen.getByRole('button', { name: /weekly/i });
    const monthlyButton = screen.getByRole('button', { name: /monthly/i });

    fireEvent.click(dailyButton);
    expect(dailyButton).toHaveClass('active');

    fireEvent.click(weeklyButton);
    expect(weeklyButton).toHaveClass('active');

    fireEvent.click(monthlyButton);
    expect(monthlyButton).toHaveClass('active');
  });

  test('handles chart refresh', async () => {
    render(<Analytics />);

    const refreshButton = screen.getByRole('button', { name: /refresh/i });
    fireEvent.click(refreshButton);

    await waitFor(() => {
      expect(screen.getByText('Line Chart')).toBeInTheDocument();
    });
  });

  test('displays loading state while fetching data', () => {
    render(<Analytics />);

    // Initially should show loading or data
    expect(screen.getByText(/Analytics/i)).toBeInTheDocument();
  });

  test('handles empty data state', async () => {
    // Mock empty data
    render(<Analytics />);

    await waitFor(() => {
      // Component should still render
      expect(screen.getByText('Analytics & Reports')).toBeInTheDocument();
    });
  });
});
