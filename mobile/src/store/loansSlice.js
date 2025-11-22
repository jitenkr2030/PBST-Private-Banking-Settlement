import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { loanAPI } from '../services/api';

export const fetchLoans = createAsyncThunk(
  'loans/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const response = await loanAPI.getLoans();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { message: 'Failed to fetch loans' });
    }
  }
);

export const fetchLoanDetails = createAsyncThunk(
  'loans/fetchDetails',
  async (id, { rejectWithValue }) => {
    try {
      const response = await loanAPI.getLoanDetails(id);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { message: 'Failed to fetch loan details' });
    }
  }
);

export const createLoan = createAsyncThunk(
  'loans/create',
  async (data, { rejectWithValue }) => {
    try {
      const response = await loanAPI.createLoan(data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { message: 'Failed to create loan' });
    }
  }
);

const loansSlice = createSlice({
  name: 'loans',
  initialState: {
    list: [],
    selectedLoan: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearLoans: (state) => {
      state.list = [];
      state.error = null;
    },
    clearSelectedLoan: (state) => {
      state.selectedLoan = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch all loans
      .addCase(fetchLoans.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLoans.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.loans || [];
      })
      .addCase(fetchLoans.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to load loans';
      })
      
      // Fetch loan details
      .addCase(fetchLoanDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLoanDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedLoan = action.payload;
      })
      .addCase(fetchLoanDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to load loan details';
      })
      
      // Create loan
      .addCase(createLoan.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createLoan.fulfilled, (state, action) => {
        state.loading = false;
        state.list.unshift(action.payload);
      })
      .addCase(createLoan.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to create loan';
      });
  },
});

export const { clearLoans, clearSelectedLoan } = loansSlice.actions;
export default loansSlice.reducer;
