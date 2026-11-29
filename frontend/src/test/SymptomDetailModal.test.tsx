import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SymptomDetailModal } from '../components/SymptomDetailModal';
import { apiService } from '../services/api';
import { Symptom, SymptomUpdate } from '../types';

const mockSymptom: Symptom = {
  id: 'sym-101',
  patient_id: '00000000-0000-0000-0000-000000000001',
  timestamp: '2026-03-01T10:30:00Z',
  created_at: '2026-03-01T10:30:00Z',
  symptom_description: 'Severe throbbing temple pain with nausea',
  severity: 8,
  original_transcript: 'Kanta talanoppi mariyu vaanthi vachedi ga undi',
  detected_language: 'te',
  medications: [
    {
      id: 'med-1',
      symptom_id: 'sym-101',
      created_at: '2026-03-01T10:30:00Z',
      name: 'Ibuprofen',
      dosage: '400mg',
      frequency: 'twice daily',
      duration: '3 days',
    },
  ],
  updates: [
    {
      id: 'upd-1',
      symptom_id: 'sym-101',
      timestamp: '2026-03-01T12:00:00Z',
      created_at: '2026-03-01T12:00:00Z',
      health_state: 'improving',
      severity: 5,
      notes: 'Nausea resolved, headache reduced.',
      medication_name: 'Antacid',
      medication_dosage: '1 tablet',
    },
  ],
};

describe('SymptomDetailModal Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders nothing when isOpen is false or symptom is null', () => {
    const { container, rerender } = render(
      <SymptomDetailModal symptom={mockSymptom} isOpen={false} onClose={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();

    rerender(<SymptomDetailModal symptom={null} isOpen={true} onClose={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders symptom details, transcript, and medication info when open', () => {
    render(<SymptomDetailModal symptom={mockSymptom} isOpen={true} onClose={vi.fn()} />);

    expect(screen.getByText('Symptom Details & Progress')).toBeInTheDocument();
    expect(screen.getByText('Severe throbbing temple pain with nausea')).toBeInTheDocument();
    expect(screen.getByText(/Transcribed in Telugu/)).toBeInTheDocument();
    expect(screen.getByText(/Kanta talanoppi mariyu vaanthi vachedi ga undi/)).toBeInTheDocument();
    expect(screen.getByText('Ibuprofen')).toBeInTheDocument();
    expect(screen.getByText('400mg')).toBeInTheDocument();
    expect(screen.getByText('twice daily')).toBeInTheDocument();
  });

  it('closes modal when close button is clicked', async () => {
    const user = userEvent.setup();
    const onCloseMock = vi.fn();
    render(<SymptomDetailModal symptom={mockSymptom} isOpen={true} onClose={onCloseMock} />);

    const closeBtn = screen.getByTitle('Close');
    await user.click(closeBtn);
    expect(onCloseMock).toHaveBeenCalled();
  });

  it('renders existing updates and allows submitting a new follow-up update', async () => {
    const user = userEvent.setup();
    const onUpdateAddedMock = vi.fn();

    const createdUpdate: SymptomUpdate = {
      id: 'upd-2',
      symptom_id: 'sym-101',
      timestamp: '2026-03-01T15:00:00Z',
      created_at: '2026-03-01T15:00:00Z',
      health_state: 'resolved',
      severity: 1,
      notes: 'Completely headache free now.',
    };

    vi.spyOn(apiService, 'addSymptomUpdate').mockResolvedValue({
      success: true,
      message: 'Update recorded',
      data: createdUpdate,
    });

    render(
      <SymptomDetailModal
        symptom={mockSymptom}
        isOpen={true}
        onClose={vi.fn()}
        onUpdateAdded={onUpdateAddedMock}
      />
    );

    expect(screen.getByText('Nausea resolved, headache reduced.')).toBeInTheDocument();

    // Click Add Update to reveal the form
    await user.click(screen.getByRole('button', { name: /add update/i }));
    expect(screen.getByText('New Follow-up Update')).toBeInTheDocument();

    // Select 'Resolved' health state (auto-sets severity to 1)
    await user.click(screen.getByRole('button', { name: 'Resolved' }));

    // Type notes
    const notesInput = screen.getByPlaceholderText(/e\.g\. Headache lessened/i);
    await user.type(notesInput, 'Completely headache free now.');

    // Save Update
    await user.click(screen.getByRole('button', { name: /save update/i }));

    await waitFor(() => {
      expect(apiService.addSymptomUpdate).toHaveBeenCalledWith(
        'sym-101',
        expect.objectContaining({
          health_state: 'resolved',
          severity: 1,
          notes: 'Completely headache free now.',
        }),
        '00000000-0000-0000-0000-000000000001'
      );
      expect(onUpdateAddedMock).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'sym-101',
          updates: expect.arrayContaining([expect.objectContaining({ id: 'upd-2' })]),
        })
      );
      expect(screen.getByText(/Health update saved \(RESOLVED, Sev: 1\/10\)/)).toBeInTheDocument();
    });
  });

  it('handles delete confirmation flow: opens confirmation prompt and confirms deletion', async () => {
    const user = userEvent.setup();
    const onDeleteMock = vi.fn().mockResolvedValue(undefined);
    const onCloseMock = vi.fn();

    render(
      <SymptomDetailModal
        symptom={mockSymptom}
        isOpen={true}
        onClose={onCloseMock}
        onDelete={onDeleteMock}
      />
    );

    // Initial Delete Button
    await user.click(screen.getByRole('button', { name: /delete symptom/i }));

    // Confirmation UI appears
    expect(screen.getByText('Permanently delete this record?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();

    // Confirm deletion
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(onDeleteMock).toHaveBeenCalledWith('sym-101');
      expect(onCloseMock).toHaveBeenCalled();
    });
  });

  it('cancels deletion when Cancel button is clicked in delete prompt', async () => {
    const user = userEvent.setup();
    const onDeleteMock = vi.fn();

    render(
      <SymptomDetailModal
        symptom={mockSymptom}
        isOpen={true}
        onClose={vi.fn()}
        onDelete={onDeleteMock}
      />
    );

    await user.click(screen.getByRole('button', { name: /delete symptom/i }));
    expect(screen.getByText('Permanently delete this record?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel/i }));

    // Confirmation dismissed, back to initial buttons
    expect(screen.queryByText('Permanently delete this record?')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete symptom/i })).toBeInTheDocument();
    expect(onDeleteMock).not.toHaveBeenCalled();
  });
});
