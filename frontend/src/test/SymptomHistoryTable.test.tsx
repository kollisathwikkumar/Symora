import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SymptomHistoryTable } from '../components/SymptomHistoryTable';
import { apiService } from '../services/api';
import { Symptom } from '../types';

const mockSymptoms: Symptom[] = [
  {
    id: 'sym-1',
    patient_id: '00000000-0000-0000-0000-000000000001',
    timestamp: '2026-03-01T10:30:00Z',
    created_at: '2026-03-01T10:30:00Z',
    symptom_description: 'Severe migraine with light sensitivity',
    severity: 8,
    original_transcript: 'Chala ekkuva talanoppi ga undi',
    detected_language: 'te',
    medications: [
      { id: 'med-1', symptom_id: 'sym-1', created_at: '2026-03-01T10:30:00Z', name: 'Sumatriptan', dosage: '50mg', frequency: 'as needed' },
    ],
    updates: [
      {
        id: 'upd-1',
        symptom_id: 'sym-1',
        timestamp: '2026-03-01T12:00:00Z',
        created_at: '2026-03-01T12:00:00Z',
        health_state: 'improving',
        severity: 4,
        notes: 'Pain reduced after medication',
      },
    ],
  },
  {
    id: 'sym-2',
    patient_id: '00000000-0000-0000-0000-000000000001',
    timestamp: '2026-03-02T14:15:00Z',
    created_at: '2026-03-02T14:15:00Z',
    symptom_description: 'Mild dry cough and throat tickle',
    severity: 2,
    original_transcript: null,
    detected_language: null,
    medications: [],
    updates: [],
  },
  {
    id: 'sym-3',
    patient_id: '00000000-0000-0000-0000-000000000001',
    timestamp: '2026-03-03T09:00:00Z',
    created_at: '2026-03-03T09:00:00Z',
    symptom_description: 'Moderate back stiffness',
    severity: 5,
    original_transcript: null,
    detected_language: null,
    medications: [],
    updates: [],
  },
];

describe('SymptomHistoryTable Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders loading indicator initially then loads and displays symptoms', async () => {
    vi.spyOn(apiService, 'getSymptoms').mockResolvedValue(mockSymptoms);

    render(<SymptomHistoryTable patientId="00000000-0000-0000-0000-000000000001" />);

    expect(screen.getByText('Loading history records...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Severe migraine with light sensitivity')).toBeInTheDocument();
      expect(screen.getByText('Mild dry cough and throat tickle')).toBeInTheDocument();
      expect(screen.getByText('Moderate back stiffness')).toBeInTheDocument();
    });

    expect(screen.getByText('3 of 3 logs')).toBeInTheDocument();
  });

  it('filters symptoms by text search query', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getSymptoms').mockResolvedValue(mockSymptoms);

    render(<SymptomHistoryTable patientId="00000000-0000-0000-0000-000000000001" />);

    await waitFor(() => {
      expect(screen.getByText('Severe migraine with light sensitivity')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search symptoms by description...');
    await user.type(searchInput, 'cough');

    expect(screen.getByText('Mild dry cough and throat tickle')).toBeInTheDocument();
    expect(screen.queryByText('Severe migraine with light sensitivity')).not.toBeInTheDocument();
    expect(screen.getByText('1 of 3 logs')).toBeInTheDocument();
  });

  it('filters symptoms by severity selection (mild, moderate, severe)', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getSymptoms').mockResolvedValue(mockSymptoms);

    render(<SymptomHistoryTable patientId="00000000-0000-0000-0000-000000000001" />);

    await waitFor(() => {
      expect(screen.getByText('Severe migraine with light sensitivity')).toBeInTheDocument();
    });

    const filterSelect = screen.getByDisplayValue('All Severities');

    // Filter to Severe (7-10)
    await user.selectOptions(filterSelect, 'severe');
    expect(screen.getByText('Severe migraine with light sensitivity')).toBeInTheDocument();
    expect(screen.queryByText('Mild dry cough and throat tickle')).not.toBeInTheDocument();
    expect(screen.queryByText('Moderate back stiffness')).not.toBeInTheDocument();

    // Filter to Mild (1-3)
    await user.selectOptions(filterSelect, 'mild');
    expect(screen.getByText('Mild dry cough and throat tickle')).toBeInTheDocument();
    expect(screen.queryByText('Severe migraine with light sensitivity')).not.toBeInTheDocument();

    // Filter to Moderate (4-6)
    await user.selectOptions(filterSelect, 'moderate');
    expect(screen.getByText('Moderate back stiffness')).toBeInTheDocument();
    expect(screen.queryByText('Mild dry cough and throat tickle')).not.toBeInTheDocument();
  });

  it('renders language badge and original transcript when present', async () => {
    vi.spyOn(apiService, 'getSymptoms').mockResolvedValue(mockSymptoms);

    render(<SymptomHistoryTable patientId="00000000-0000-0000-0000-000000000001" />);

    await waitFor(() => {
      expect(screen.getByText('Telugu')).toBeInTheDocument();
      expect(screen.getByText(/Chala ekkuva talanoppi ga undi/)).toBeInTheDocument();
    });
  });

  it('renders medication pills when medications are logged', async () => {
    vi.spyOn(apiService, 'getSymptoms').mockResolvedValue(mockSymptoms);

    render(<SymptomHistoryTable patientId="00000000-0000-0000-0000-000000000001" />);

    await waitFor(() => {
      expect(screen.getByText('Sumatriptan')).toBeInTheDocument();
      expect(screen.getByText('50mg')).toBeInTheDocument();
    });
  });

  it('renders latest update status badge on row', async () => {
    vi.spyOn(apiService, 'getSymptoms').mockResolvedValue(mockSymptoms);

    render(<SymptomHistoryTable patientId="00000000-0000-0000-0000-000000000001" />);

    await waitFor(() => {
      expect(screen.getByText(/improving/i)).toBeInTheDocument();
      expect(screen.getByText('(4)')).toBeInTheDocument();
    });
  });

  it('displays empty state when no symptoms match or list is empty', async () => {
    vi.spyOn(apiService, 'getSymptoms').mockResolvedValue([]);

    render(<SymptomHistoryTable patientId="00000000-0000-0000-0000-000000000001" />);

    await waitFor(() => {
      expect(screen.getByText('No symptom records found')).toBeInTheDocument();
      expect(screen.getByText('No symptoms have been logged yet for this patient.')).toBeInTheDocument();
    });
  });

  it('displays error notice and allows retrying when API fails', async () => {
    const user = userEvent.setup();
    const getSymptomsSpy = vi.spyOn(apiService, 'getSymptoms');
    getSymptomsSpy.mockRejectedValueOnce(new Error('Network error loading history'));

    render(<SymptomHistoryTable patientId="00000000-0000-0000-0000-000000000001" />);

    await waitFor(() => {
      expect(screen.getByText('Network error loading history')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });

    getSymptomsSpy.mockResolvedValueOnce(mockSymptoms);
    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByText('Severe migraine with light sensitivity')).toBeInTheDocument();
    });
  });

  it('calls onOpenReport callback when report button is clicked', async () => {
    const user = userEvent.setup();
    const onOpenReportMock = vi.fn();
    vi.spyOn(apiService, 'getSymptoms').mockResolvedValue(mockSymptoms);

    render(
      <SymptomHistoryTable
        patientId="00000000-0000-0000-0000-000000000001"
        onOpenReport={onOpenReportMock}
      />
    );

    await waitFor(() => {
      expect(screen.getByTitle('Download report')).toBeInTheDocument();
    });

    await user.click(screen.getByTitle('Download report'));
    expect(onOpenReportMock).toHaveBeenCalled();
  });
});
