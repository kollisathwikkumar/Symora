import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MicrophoneButton } from '../components/MicrophoneButton';
import { apiService } from '../services/api';

let mockStartShouldFail = false;
let mockStartError: any = null;

vi.mock('../services/audioRecorder', () => {
  class MockAudioRecorder {
    setOnAudioLevel = vi.fn();
    start = vi.fn().mockImplementation(async () => {
      if (mockStartShouldFail) {
        throw mockStartError;
      }
    });
    stop = vi.fn().mockResolvedValue(new Blob(['fake-audio-wav'], { type: 'audio/wav' }));
  }

  return {
    AudioRecorder: MockAudioRecorder,
  };
});

describe('MicrophoneButton Component (Recording State Machine)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStartShouldFail = false;
    mockStartError = null;
  });

  it('renders initially in idle state with Voice Input button', () => {
    render(<MicrophoneButton onTranscript={vi.fn()} />);
    expect(screen.getByRole('button', { name: /voice input/i })).toBeInTheDocument();
  });

  it('disables the button when disabled prop is true', () => {
    render(<MicrophoneButton onTranscript={vi.fn()} disabled={true} />);
    const btn = screen.getByRole('button', { name: /voice input/i });
    expect(btn).toBeDisabled();
  });

  it('transitions to recording state when clicked', async () => {
    const user = userEvent.setup();
    render(<MicrophoneButton onTranscript={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /voice input/i }));

    await waitFor(() => {
      expect(screen.getByText(/stop recording/i)).toBeInTheDocument();
      expect(screen.getByText('16kHz')).toBeInTheDocument();
      expect(screen.getByTitle('Cancel recording')).toBeInTheDocument();
    });
  });

  it('stops recording, calls transcribeVoice, and invokes onTranscript callback on success', async () => {
    const user = userEvent.setup();
    const onTranscriptMock = vi.fn();

    vi.spyOn(apiService, 'transcribeVoice').mockResolvedValue({
      success: true,
      transcript: 'Teevra talanoppi mariyu jwaram',
      translated_transcript: 'Severe headache and fever',
      detected_language: 'te',
    });

    render(<MicrophoneButton onTranscript={onTranscriptMock} />);

    // Start recording
    await user.click(screen.getByRole('button', { name: /voice input/i }));
    await waitFor(() => {
      expect(screen.getByText(/stop recording/i)).toBeInTheDocument();
    });

    // Stop recording
    await user.click(screen.getByText(/stop recording/i));

    await waitFor(() => {
      expect(apiService.transcribeVoice).toHaveBeenCalled();
      expect(onTranscriptMock).toHaveBeenCalledWith(
        'Teevra talanoppi mariyu jwaram',
        'Severe headache and fever',
        'te'
      );
      expect(screen.getByText(/transcript inserted/i)).toBeInTheDocument();
    });
  });

  it('handles permission denied error cleanly and displays helpful instructions', async () => {
    const user = userEvent.setup();

    // Mock start to reject with NotAllowedError
    const error = new Error('Permission denied');
    error.name = 'NotAllowedError';
    mockStartShouldFail = true;
    mockStartError = error;

    render(<MicrophoneButton onTranscript={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /voice input/i }));

    await waitFor(() => {
      expect(screen.getByText(/microphone permission was denied/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /retry voice/i })).toBeInTheDocument();
      expect(screen.getByText('Dismiss')).toBeInTheDocument();
    });

    // Clicking dismiss returns to idle
    await user.click(screen.getByText('Dismiss'));
    expect(screen.getByRole('button', { name: /voice input/i })).toBeInTheDocument();
  });

  it('cancels recording and resets to idle without calling transcribeVoice', async () => {
    const user = userEvent.setup();
    const transcribeSpy = vi.spyOn(apiService, 'transcribeVoice');

    render(<MicrophoneButton onTranscript={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /voice input/i }));
    await waitFor(() => {
      expect(screen.getByTitle('Cancel recording')).toBeInTheDocument();
    });

    await user.click(screen.getByTitle('Cancel recording'));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /voice input/i })).toBeInTheDocument();
      expect(transcribeSpy).not.toHaveBeenCalled();
    });
  });

  it('handles transcription failure and shows error message', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'transcribeVoice').mockResolvedValue({
      success: false,
      transcript: '',
      message: 'No speech recognized. Please try speaking closer to the microphone.',
    });

    render(<MicrophoneButton onTranscript={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /voice input/i }));
    await waitFor(() => {
      expect(screen.getByText(/stop recording/i)).toBeInTheDocument();
    });

    await user.click(screen.getByText(/stop recording/i));

    await waitFor(() => {
      expect(screen.getByText(/no speech recognized/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /retry voice/i })).toBeInTheDocument();
    });
  });
});
