import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PatientSelector, PatientHeaderControl } from '../components/PatientSelector';
import { apiService } from '../services/api';
import { Patient } from '../types';

const mockPatients: Patient[] = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Rajesh Kumar',
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    name: 'Priya Sharma',
    created_at: '2026-01-02T00:00:00Z',
  },
];

describe('PatientSelector Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('Role-based Controls & Tenant Isolation', () => {
    it('shows Custom ID button when user role is clinician or admin', () => {
      render(
        <PatientSelector
          patients={mockPatients}
          selectedPatientId={mockPatients[0].id}
          onSelectPatient={vi.fn()}
          userRole="clinician"
        />
      );

      expect(screen.getByRole('button', { name: /custom id/i })).toBeInTheDocument();
    });

    it('hides Custom ID button when user role is patient (tenant isolation UI)', () => {
      render(
        <PatientSelector
          patients={mockPatients}
          selectedPatientId={mockPatients[0].id}
          onSelectPatient={vi.fn()}
          userRole="patient"
        />
      );

      expect(screen.queryByRole('button', { name: /custom id/i })).not.toBeInTheDocument();
    });

    it('allows clinician to apply a valid UUID and calls onSelectPatient', async () => {
      const user = userEvent.setup();
      const onSelectPatientMock = vi.fn();
      render(
        <PatientSelector
          patients={mockPatients}
          selectedPatientId={mockPatients[0].id}
          onSelectPatient={onSelectPatientMock}
          userRole="clinician"
        />
      );

      await user.click(screen.getByRole('button', { name: /custom id/i }));
      const input = screen.getByPlaceholderText('00000000-0000-0000-0000-000000000001');
      await user.type(input, '12345678-1234-1234-1234-123456789abc');

      await user.click(screen.getByRole('button', { name: /apply/i }));
      expect(onSelectPatientMock).toHaveBeenCalledWith('12345678-1234-1234-1234-123456789abc');
    });

    it('rejects invalid UUID format with an informative error message', async () => {
      const user = userEvent.setup();
      const onSelectPatientMock = vi.fn();
      render(
        <PatientSelector
          patients={mockPatients}
          selectedPatientId={mockPatients[0].id}
          onSelectPatient={onSelectPatientMock}
          userRole="clinician"
        />
      );

      await user.click(screen.getByRole('button', { name: /custom id/i }));
      const input = screen.getByPlaceholderText('00000000-0000-0000-0000-000000000001');
      await user.type(input, 'not-a-valid-uuid');

      await user.click(screen.getByRole('button', { name: /apply/i }));
      expect(onSelectPatientMock).not.toHaveBeenCalled();
      expect(screen.getByText(/invalid uuid format/i)).toBeInTheDocument();
    });
  });

  describe('Active Patient Card & Copying', () => {
    it('displays active patient name and ID', () => {
      render(
        <PatientSelector
          patients={mockPatients}
          selectedPatientId={mockPatients[0].id}
          onSelectPatient={vi.fn()}
        />
      );

      expect(screen.getByText('Rajesh Kumar')).toBeInTheDocument();
      expect(screen.getByText(mockPatients[0].id)).toBeInTheDocument();
    });

    it('copies patient ID to clipboard when copy button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <PatientSelector
          patients={mockPatients}
          selectedPatientId={mockPatients[0].id}
          onSelectPatient={vi.fn()}
        />
      );

      const writeTextSpy = vi.spyOn(navigator.clipboard, 'writeText');
      const copyBtn = screen.getByTitle('Copy patient ID');
      await user.click(copyBtn);
      expect(writeTextSpy).toHaveBeenCalledWith(mockPatients[0].id);
    });
  });

  describe('New Patient Registration', () => {
    it('shows error if patient name is submitted empty', async () => {
      const user = userEvent.setup();
      render(
        <PatientSelector
          patients={mockPatients}
          selectedPatientId={mockPatients[0].id}
          onSelectPatient={vi.fn()}
        />
      );

      await user.click(screen.getByRole('button', { name: /new patient/i }));
      await user.click(screen.getByRole('button', { name: /register/i }));

      expect(screen.getByText('Patient name cannot be empty.')).toBeInTheDocument();
    });

    it('creates patient via apiService, calls onRefreshPatients and selects new ID', async () => {
      const user = userEvent.setup();
      const onSelectPatientMock = vi.fn();
      const onRefreshMock = vi.fn().mockResolvedValue(undefined);

      const newPatient: Patient = {
        id: '99999999-9999-9999-9999-999999999999',
        name: 'Amit Patel',
        created_at: '2026-01-03T00:00:00Z',
      };
      vi.spyOn(apiService, 'createPatient').mockResolvedValue(newPatient);

      render(
        <PatientSelector
          patients={mockPatients}
          selectedPatientId={mockPatients[0].id}
          onSelectPatient={onSelectPatientMock}
          onRefreshPatients={onRefreshMock}
        />
      );

      await user.click(screen.getByRole('button', { name: /new patient/i }));
      const input = screen.getByPlaceholderText('Full Patient Name');
      await user.type(input, 'Amit Patel');

      await user.click(screen.getByRole('button', { name: /register/i }));

      await waitFor(() => {
        expect(apiService.createPatient).toHaveBeenCalledWith('Amit Patel');
        expect(onRefreshMock).toHaveBeenCalled();
        expect(onSelectPatientMock).toHaveBeenCalledWith(newPatient.id);
      });
    });
  });

  describe('Compact Mode', () => {
    it('renders select element directly when compact is true', () => {
      render(
        <PatientSelector
          patients={mockPatients}
          selectedPatientId={mockPatients[1].id}
          onSelectPatient={vi.fn()}
          compact={true}
        />
      );

      const select = screen.getByRole('combobox');
      expect(select).toBeInTheDocument();
      expect(select).toHaveValue(mockPatients[1].id);
    });
  });

  describe('PatientHeaderControl', () => {
    it('opens modal when Manage Patients is clicked or option selected', async () => {
      const user = userEvent.setup();
      render(
        <PatientHeaderControl
          patients={mockPatients}
          selectedPatientId={mockPatients[0].id}
          onSelectPatient={vi.fn()}
        />
      );

      const addBtn = screen.getByTitle('Add or manage patients');
      await user.click(addBtn);

      expect(screen.getByText('Select or Register Patient')).toBeInTheDocument();
    });
  });
});
