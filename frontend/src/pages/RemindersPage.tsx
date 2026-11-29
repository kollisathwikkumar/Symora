import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { Patient, DEFAULT_PATIENT_ID, Reminder, ReminderCreateInput } from '../types';
import { PatientHeaderControl } from '../components/PatientSelector';
import { apiService } from '../services/api';

interface RemindersPageProps {
  onNavigate: (page: 'landing' | 'dashboard' | 'form' | 'history' | 'reminders') => void;
  selectedPatientId?: string;
  onSelectPatient?: (patientId: string) => void;
  patients?: Patient[];
  onRefreshPatients?: () => void;
}

export const RemindersPage: React.FC<RemindersPageProps> = ({
  onNavigate,
  selectedPatientId = DEFAULT_PATIENT_ID,
  onSelectPatient = () => {},
  patients = [],
  onRefreshPatients,
}) => {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form State
  const [medicineName, setMedicineName] = useState('');
  const [dosage, setDosage] = useState('');
  const [reminderTime, setReminderTime] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    const tzOffset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
  });
  const [frequency, setFrequency] = useState('daily');
  const [instructions, setInstructions] = useState('');

  // QR Modal State
  const [selectedReminderForQr, setSelectedReminderForQr] = useState<Reminder | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);
  const [qrMode, setQrMode] = useState<'vevent' | 'gcal'>('vevent');

  // Scanner Modal State
  const [scannerOpen, setScannerOpen] = useState<boolean>(false);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const fetchReminders = async () => {
    try {
      setLoading(true);
      const data = await apiService.getReminders(selectedPatientId);
      setReminders(data);
    } catch (err: any) {
      console.error('Failed to load medication reminders:', err);
      setFeedback({ type: 'error', message: err.message || 'Could not load reminders.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReminders();
  }, [selectedPatientId]);

  // Check URL parameters for QR scan auto-import on mount / hash change
  useEffect(() => {
    const handleUrlParams = async () => {
      const fullHash = window.location.hash;
      const qIndex = fullHash.indexOf('?');
      if (qIndex === -1) return;

      const queryString = fullHash.slice(qIndex + 1);
      const params = new URLSearchParams(queryString);
      const action = params.get('action');

      if (action === 'set_reminder') {
        const med = params.get('medicine') || params.get('medicine_name');
        if (!med) return;

        const payload: ReminderCreateInput = {
          patient_id: selectedPatientId,
          medicine_name: med,
          dosage: params.get('dosage') || undefined,
          reminder_time: params.get('time') || new Date().toISOString(),
          frequency: params.get('frequency') || 'once',
          instructions: params.get('instructions') || undefined,
          is_active: true,
        };

        try {
          await apiService.createReminder(payload);
          setFeedback({
            type: 'success',
            message: `Scanned QR code: Reminder automatically set for ${payload.medicine_name}${
              payload.dosage ? ` (${payload.dosage})` : ''
            }!`,
          });
          // Clean hash
          window.location.hash = 'reminders';
          await fetchReminders();
        } catch (err: any) {
          console.error('Failed to auto-import reminder from QR:', err);
          setFeedback({ type: 'error', message: err.message || 'Failed to auto-set reminder from QR.' });
        }
      }
    };

    handleUrlParams();
    window.addEventListener('hashchange', handleUrlParams);
    return () => window.removeEventListener('hashchange', handleUrlParams);
  }, [selectedPatientId]);

  const toIcsUtcDate = (iso: string, addMinutes = 0): string => {
    const d = new Date(iso);
    if (addMinutes) d.setMinutes(d.getMinutes() + addMinutes);
    return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };

  const escapeIcsText = (str: string): string =>
    str.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

  const buildVEventPayload = (reminder: Reminder): string => {
    const dtStart = toIcsUtcDate(reminder.reminder_time);
    const dtEnd = toIcsUtcDate(reminder.reminder_time, 15);
    const dtStamp = toIcsUtcDate(new Date().toISOString());
    const summary = escapeIcsText(
      `Medication: ${reminder.medicine_name}${reminder.dosage ? ` (${reminder.dosage})` : ''}`
    );
    const descParts = [`Take ${reminder.medicine_name}`];
    if (reminder.dosage) descParts.push(`Dosage: ${reminder.dosage}`);
    if (reminder.instructions) descParts.push(`Instructions: ${reminder.instructions}`);
    const description = escapeIcsText(descParts.join('. '));

    let rrule = '';
    const freq = reminder.frequency.toLowerCase();
    if (freq.includes('daily') || freq === 'morning_evening') {
      rrule = '\r\nRRULE:FREQ=DAILY';
    } else if (freq.includes('weekly')) {
      rrule = '\r\nRRULE:FREQ=WEEKLY';
    }

    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Symora Health//Medication Reminder//EN',
      'BEGIN:VEVENT',
      `UID:${reminder.id}@symora.health`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${description}${rrule}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:Time to take ${escapeIcsText(reminder.medicine_name)}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
  };

  const buildGoogleCalendarUrl = (reminder: Reminder): string => {
    const dtStart = toIcsUtcDate(reminder.reminder_time);
    const dtEnd = toIcsUtcDate(reminder.reminder_time, 15);
    const title = `Take ${reminder.medicine_name}${reminder.dosage ? ` (${reminder.dosage})` : ''}`;
    const detailsParts = [`Medicine: ${reminder.medicine_name}`];
    if (reminder.dosage) detailsParts.push(`Dosage: ${reminder.dosage}`);
    detailsParts.push(`Frequency: ${reminder.frequency.replace('_', ' ')}`);
    if (reminder.instructions) detailsParts.push(`Instructions: ${reminder.instructions}`);

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates: `${dtStart}/${dtEnd}`,
      details: detailsParts.join('\n'),
    });

    const freq = reminder.frequency.toLowerCase();
    if (freq.includes('daily') || freq === 'morning_evening') {
      params.set('recur', 'RRULE:FREQ=DAILY');
    } else if (freq.includes('weekly')) {
      params.set('recur', 'RRULE:FREQ=WEEKLY');
    }

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };

  const handleDownloadIcs = (reminder: Reminder) => {
    const icsContent = buildVEventPayload(reminder);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reminder-${reminder.medicine_name.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Generate QR Code data URL for a reminder
  const generateQrForReminder = async (reminder: Reminder, modeOverride?: 'vevent' | 'gcal') => {
    const activeMode = modeOverride || qrMode;
    const payload =
      activeMode === 'vevent' ? buildVEventPayload(reminder) : buildGoogleCalendarUrl(reminder);

    try {
      const dataUrl = await QRCode.toDataURL(payload, {
        width: 320,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#ffffff',
        },
      });
      setQrDataUrl(dataUrl);
      setSelectedReminderForQr(reminder);
      if (modeOverride) setQrMode(modeOverride);
      setQrModalOpen(true);
    } catch (err) {
      console.error('Failed to generate QR Code:', err);
    }
  };

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicineName.trim()) {
      setFeedback({ type: 'error', message: 'Medicine name is required.' });
      return;
    }

    try {
      setSubmitting(true);
      setFeedback(null);

      const scheduledDate = new Date(reminderTime);
      if (isNaN(scheduledDate.getTime())) {
        throw new Error('Please select a valid date and time.');
      }

      const payload: ReminderCreateInput = {
        patient_id: selectedPatientId,
        medicine_name: medicineName.trim(),
        dosage: dosage.trim() || undefined,
        reminder_time: scheduledDate.toISOString(),
        frequency,
        instructions: instructions.trim() || undefined,
        is_active: true,
      };

      const res = await apiService.createReminder(payload);
      setFeedback({
        type: 'success',
        message: `Medication reminder set for ${res.data.medicine_name}. QR Code generated.`,
      });

      // Clear form
      setMedicineName('');
      setDosage('');
      setInstructions('');

      await fetchReminders();

      // Open QR code for the newly created reminder
      await generateQrForReminder(res.data);
    } catch (err: any) {
      console.error('Failed to create reminder:', err);
      setFeedback({ type: 'error', message: err.message || 'Failed to schedule reminder.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleReminder = async (reminder: Reminder) => {
    try {
      const updated = await apiService.toggleReminder(reminder.id, selectedPatientId);
      setReminders((prev) => prev.map((r) => (r.id === reminder.id ? updated : r)));
      setFeedback({
        type: 'success',
        message: `Reminder for ${reminder.medicine_name} marked as ${updated.is_active ? 'Active' : 'Taken / Completed'}.`,
      });
    } catch (err: any) {
      console.error('Failed to toggle reminder status:', err);
      setFeedback({ type: 'error', message: err.message || 'Could not update reminder.' });
    }
  };

  const handleDeleteReminder = async (reminderId: string) => {
    try {
      await apiService.deleteReminder(reminderId, selectedPatientId);
      setReminders((prev) => prev.filter((r) => r.id !== reminderId));
      setFeedback({ type: 'success', message: 'Reminder deleted successfully.' });
    } catch (err: any) {
      console.error('Failed to delete reminder:', err);
      setFeedback({ type: 'error', message: err.message || 'Could not delete reminder.' });
    }
  };

  // QR Scanner Implementation
  const startCamera = async () => {
    setScannerError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setCameraActive(true);
        scanFrame();
      }
    } catch (err: any) {
      console.warn('Camera access denied or unavailable:', err);
      setScannerError('Camera access unavailable. You can upload a QR code image below instead.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const processDecodedString = async (rawCode: string) => {
    stopCamera();
    setScannerOpen(false);

    let parsedPayload: ReminderCreateInput | null = null;

    // 1. Try URL format
    if (rawCode.includes('action=set_reminder')) {
      try {
        const urlPart = rawCode.includes('#') ? rawCode.split('#')[1] : rawCode;
        const qIndex = urlPart.indexOf('?');
        const qs = qIndex !== -1 ? urlPart.slice(qIndex + 1) : urlPart;
        const params = new URLSearchParams(qs);
        const med = params.get('medicine') || params.get('medicine_name');
        if (med) {
          parsedPayload = {
            patient_id: selectedPatientId,
            medicine_name: med,
            dosage: params.get('dosage') || undefined,
            reminder_time: params.get('time') || new Date().toISOString(),
            frequency: params.get('frequency') || 'once',
            instructions: params.get('instructions') || undefined,
            is_active: true,
          };
        }
      } catch (err) {
        console.warn('URL parsing failed:', err);
      }
    }

    // 2. Try Google Calendar Universal Link format
    if (!parsedPayload && rawCode.includes('calendar.google.com/calendar/render')) {
      try {
        const urlObj = new URL(rawCode);
        const text = urlObj.searchParams.get('text') || '';
        const dates = urlObj.searchParams.get('dates') || '';
        const details = urlObj.searchParams.get('details') || '';
        const recur = urlObj.searchParams.get('recur') || '';

        const medMatch = text.match(/^(?:Take\s+|Medication:\s*)?([^(]+?)(?:\s*\(([^)]+)\))?$/i);
        const medName = medMatch ? medMatch[1].trim() : text.trim();
        const dosageVal = medMatch && medMatch[2] ? medMatch[2].trim() : undefined;

        let isoTime = new Date().toISOString();
        const startStr = dates.split('/')[0];
        if (startStr && /^\d{8}T\d{6}Z$/.test(startStr)) {
          isoTime = `${startStr.slice(0, 4)}-${startStr.slice(4, 6)}-${startStr.slice(6, 8)}T${startStr.slice(9, 11)}:${startStr.slice(11, 13)}:${startStr.slice(13, 15)}Z`;
        }

        let freq = 'once';
        if (recur.includes('DAILY')) freq = 'daily';
        else if (recur.includes('WEEKLY')) freq = 'weekly';

        if (medName) {
          parsedPayload = {
            patient_id: selectedPatientId,
            medicine_name: medName,
            dosage: dosageVal,
            reminder_time: isoTime,
            frequency: freq,
            instructions: details || undefined,
            is_active: true,
          };
        }
      } catch {
        // ignore URL error
      }
    }

    // 3. Try iCalendar (VCALENDAR / VEVENT) format
    if (!parsedPayload && rawCode.includes('BEGIN:VEVENT')) {
      try {
        const summaryLine = rawCode.match(/^SUMMARY:(.+)$/m)?.[1]?.trim() || '';
        const dtStartLine = rawCode.match(/^DTSTART(?:;[^:]*)?:(\d{8}T\d{6}Z?)$/m)?.[1]?.trim() || '';
        const descLine = rawCode.match(/^DESCRIPTION:(.+)$/m)?.[1]?.trim() || '';
        const rruleLine = rawCode.match(/^RRULE:(.+)$/m)?.[1]?.trim() || '';

        const unescapeIcs = (s: string) =>
          s.replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\n/g, '\n').replace(/\\\\/g, '\\');

        const cleanSummary = unescapeIcs(summaryLine);
        const medMatch = cleanSummary.match(/^(?:Medication:\s*|Take\s+)?([^(]+?)(?:\s*\(([^)]+)\))?$/i);
        const medName = medMatch ? medMatch[1].trim() : cleanSummary;
        const dosageVal = medMatch && medMatch[2] ? medMatch[2].trim() : undefined;

        let isoTime = new Date().toISOString();
        if (dtStartLine && dtStartLine.length >= 15) {
          const z = dtStartLine.endsWith('Z') ? 'Z' : '';
          isoTime = `${dtStartLine.slice(0, 4)}-${dtStartLine.slice(4, 6)}-${dtStartLine.slice(6, 8)}T${dtStartLine.slice(9, 11)}:${dtStartLine.slice(11, 13)}:${dtStartLine.slice(13, 15)}${z}`;
        }

        let freq = 'once';
        if (rruleLine.includes('DAILY')) freq = 'daily';
        else if (rruleLine.includes('WEEKLY')) freq = 'weekly';

        if (medName) {
          parsedPayload = {
            patient_id: selectedPatientId,
            medicine_name: medName,
            dosage: dosageVal,
            reminder_time: isoTime,
            frequency: freq,
            instructions: descLine ? unescapeIcs(descLine) : undefined,
            is_active: true,
          };
        }
      } catch {
        // ignore VEVENT parse error
      }
    }

    // 4. Try JSON format
    if (!parsedPayload) {
      try {
        const obj = JSON.parse(rawCode);
        if (obj.medicine_name) {
          parsedPayload = {
            patient_id: selectedPatientId,
            medicine_name: obj.medicine_name,
            dosage: obj.dosage || undefined,
            reminder_time: obj.reminder_time || new Date().toISOString(),
            frequency: obj.frequency || 'once',
            instructions: obj.instructions || undefined,
            is_active: true,
          };
        }
      } catch {
        // not json
      }
    }

    if (parsedPayload) {
      try {
        await apiService.createReminder(parsedPayload);
        setFeedback({
          type: 'success',
          message: `QR Scanned: Reminder automatically set for ${parsedPayload.medicine_name}${
            parsedPayload.dosage ? ` (${parsedPayload.dosage})` : ''
          }!`,
        });
        await fetchReminders();
      } catch (err: any) {
        setFeedback({ type: 'error', message: err.message || 'Failed to auto-set reminder from QR.' });
      }
    } else {
      setFeedback({ type: 'error', message: 'Scanned QR code did not contain valid Symora reminder data.' });
    }
  };

  const scanFrame = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });

      if (code && code.data) {
        processDecodedString(code.data);
        return;
      }
    }

    animationFrameRef.current = requestAnimationFrame(scanFrame);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const img = new Image();
    const reader = new FileReader();

    reader.onload = (event) => {
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code && code.data) {
          processDecodedString(code.data);
        } else {
          setScannerError('Could not find a valid QR code in the uploaded image.');
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const formatDateTime = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col space-y-3.5 text-white transition-colors duration-200">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800/80 shrink-0">
        <div className="flex items-center space-x-3.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Reminders</h1>
          <div className="h-5 w-px bg-neutral-800 hidden sm:block" />

          <PatientHeaderControl
            patients={patients}
            selectedPatientId={selectedPatientId}
            onSelectPatient={onSelectPatient}
            onRefreshPatients={onRefreshPatients}
          />
        </div>

        <div className="flex items-center space-x-2 sm:space-x-3">
          <button
            type="button"
            onClick={() => {
              setScannerOpen(true);
              startCamera();
            }}
            className="rounded-full border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-xs sm:text-sm h-9 px-4 sm:px-5 shadow-xs transition-all"
          >
            Scan QR Code
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="rounded-full border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-xs sm:text-sm h-9 px-4 sm:px-5 shadow-xs transition-all"
          >
            Dashboard
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="rounded-full border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-xs sm:text-sm h-9 px-4 sm:px-5 shadow-xs transition-all"
          >
            History
          </button>
        </div>
      </div>

      {/* Status Feedback Message */}
      {feedback && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-800 text-emerald-200'
              : 'bg-rose-950/40 border-rose-800 text-rose-200'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="ml-3 text-xs underline hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Grid: Set Reminder Form & Scheduled List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
        {/* Left Column: Set Reminder Form */}
        <div className="lg:col-span-5 bg-neutral-950/90 border border-neutral-800/80 rounded-2xl p-5 sm:p-6 flex flex-col space-y-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">Set Medication Reminder</h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Specify the medicine, scheduled date and time, and dosage to convert into an auto-setting QR code.
            </p>
          </div>

          <form onSubmit={handleCreateReminder} className="space-y-3.5 flex-1 flex flex-col justify-between">
            <div className="space-y-3.5">
              {/* Medicine Name */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">
                  Medicine Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={medicineName}
                  onChange={(e) => setMedicineName(e.target.value)}
                  placeholder="e.g. Paracetamol, Ibuprofen, Amoxicillin"
                  required
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-white transition-colors"
                />
              </div>

              {/* Dosage */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">
                  Dosage
                </label>
                <input
                  type="text"
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  placeholder="e.g. 500 mg, 1 tablet, 2 puffs"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-white transition-colors"
                />
              </div>

              {/* Scheduled Date and Time */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">
                  Reminder Date & Time <span className="text-rose-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  required
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-white transition-colors"
                />
              </div>

              {/* Frequency */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">
                  Frequency
                </label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-white transition-colors"
                >
                  <option value="once">Once</option>
                  <option value="daily">Daily</option>
                  <option value="twice_daily">Twice Daily</option>
                  <option value="morning_evening">Morning & Evening</option>
                  <option value="weekly">Weekly</option>
                  <option value="as_needed">As Needed</option>
                </select>
              </div>

              {/* Special Instructions */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">
                  Instructions (Optional)
                </label>
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Take with warm water after dinner. Do not consume on empty stomach."
                  rows={2}
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-white transition-colors resize-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting || !medicineName.trim()}
                className="w-full rounded-xl bg-white text-black font-bold text-sm h-10 hover:bg-neutral-200 disabled:opacity-50 transition-all shadow-md"
              >
                {submitting ? 'Generating QR Code & Saving...' : 'Set Reminder'}
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Scheduled Reminders List */}
        <div className="lg:col-span-7 bg-neutral-950/90 border border-neutral-800/80 rounded-2xl p-5 sm:p-6 flex flex-col space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">Scheduled Reminders</h2>
              <p className="text-xs text-neutral-400">
                {reminders.length} reminder{reminders.length === 1 ? '' : 's'} registered for active patient
              </p>
            </div>
            <button
              type="button"
              onClick={fetchReminders}
              className="text-xs text-neutral-400 hover:text-white border border-neutral-800 bg-neutral-900 px-3 py-1 rounded-lg transition-colors"
            >
              Refresh
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[560px]">
            {loading ? (
              <div className="py-12 text-center text-xs text-neutral-400">Loading reminders...</div>
            ) : reminders.length === 0 ? (
              <div className="py-12 text-center text-xs text-neutral-500">
                No reminders scheduled yet. Use the form on the left or scan a reminder QR code to set one.
              </div>
            ) : (
              reminders.map((rem) => (
                <div
                  key={rem.id}
                  className={`border rounded-xl p-3.5 transition-all ${
                    rem.is_active
                      ? 'bg-neutral-900/80 border-neutral-800'
                      : 'bg-neutral-950/50 border-neutral-800/50 opacity-60'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm sm:text-base font-bold text-white">{rem.medicine_name}</span>
                        {rem.dosage && (
                          <span className="text-xs px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-300 font-medium">
                            {rem.dosage}
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            rem.is_active
                              ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/60'
                              : 'bg-neutral-800 text-neutral-400'
                          }`}
                        >
                          {rem.is_active ? 'Active' : 'Taken'}
                        </span>
                      </div>

                      <div className="text-xs text-neutral-400 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>Time: {formatDateTime(rem.reminder_time)}</span>
                        <span>•</span>
                        <span className="capitalize">Frequency: {rem.frequency.replace('_', ' ')}</span>
                      </div>

                      {rem.instructions && (
                        <p className="text-xs text-neutral-300 italic pt-0.5">
                          "{rem.instructions}"
                        </p>
                      )}
                    </div>

                    <div className="flex items-center space-x-1.5 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => generateQrForReminder(rem)}
                        className="rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-semibold text-xs px-2.5 py-1.5 transition-colors"
                        title="Display auto-setting QR code"
                      >
                        QR Code
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadIcs(rem)}
                        className="rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-semibold text-xs px-2.5 py-1.5 transition-colors"
                        title="Download calendar event file (.ics)"
                      >
                        Calendar (.ics)
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleReminder(rem)}
                        className={`rounded-lg text-xs font-semibold px-2.5 py-1.5 transition-colors ${
                          rem.is_active
                            ? 'bg-emerald-900/40 text-emerald-300 hover:bg-emerald-900/60 border border-emerald-800/50'
                            : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                        }`}
                      >
                        {rem.is_active ? 'Mark Taken' : 'Mark Active'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteReminder(rem.id)}
                        className="rounded-lg bg-neutral-900 hover:bg-rose-950/50 text-neutral-400 hover:text-rose-300 border border-neutral-800 hover:border-rose-900/50 font-semibold text-xs px-2 py-1.5 transition-colors"
                        title="Delete reminder"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* QR Code Modal */}
      {qrModalOpen && selectedReminderForQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl relative text-white space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
              <h3 className="font-bold text-sm text-white">Reminder QR Code</h3>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="text-neutral-400 hover:text-white text-xs px-2 py-1 rounded"
              >
                Close
              </button>
            </div>

            {/* QR Target Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 bg-neutral-900 p-1 rounded-xl border border-neutral-800">
              <button
                type="button"
                onClick={() => generateQrForReminder(selectedReminderForQr, 'vevent')}
                className={`text-xs font-semibold py-1.5 rounded-lg transition-colors ${
                  qrMode === 'vevent'
                    ? 'bg-white text-black'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Device Calendar
              </button>
              <button
                type="button"
                onClick={() => generateQrForReminder(selectedReminderForQr, 'gcal')}
                className={`text-xs font-semibold py-1.5 rounded-lg transition-colors ${
                  qrMode === 'gcal'
                    ? 'bg-white text-black'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Calendar App Link
              </button>
            </div>

            <div className="flex flex-col items-center justify-center space-y-3">
              <div className="bg-white p-3 rounded-xl shadow-inner">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt={`QR Code for ${selectedReminderForQr.medicine_name}`}
                    className="w-56 h-56 object-contain"
                  />
                )}
              </div>

              <div className="text-center space-y-1">
                <p className="font-bold text-sm text-white">
                  {selectedReminderForQr.medicine_name}{' '}
                  {selectedReminderForQr.dosage && `(${selectedReminderForQr.dosage})`}
                </p>
                <p className="text-xs text-neutral-400">
                  {formatDateTime(selectedReminderForQr.reminder_time)} •{' '}
                  <span className="capitalize">{selectedReminderForQr.frequency.replace('_', ' ')}</span>
                </p>
                <p className="text-[11px] text-neutral-500 pt-1">
                  {qrMode === 'vevent'
                    ? 'Offline iCalendar event (VEVENT). Opens directly in your phone Calendar / Reminder app without Chrome.'
                    : 'Universal Calendar link. Opens Google Calendar app on iOS & Android with details pre-filled.'}
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-col space-y-2">
              <a
                href={qrDataUrl}
                download={`symora-qr-${selectedReminderForQr.medicine_name.toLowerCase()}.png`}
                className="w-full text-center rounded-xl bg-white text-black font-bold text-xs py-2 hover:bg-neutral-200 transition-colors"
              >
                Download QR Code Image
              </a>

              <button
                type="button"
                onClick={() => handleDownloadIcs(selectedReminderForQr)}
                className="w-full text-center rounded-xl bg-neutral-900 border border-neutral-800 text-white font-semibold text-xs py-2 hover:bg-neutral-800 transition-colors"
              >
                Add to Apple / Google Calendar (.ics)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Scanner Modal (Camera & File Upload) */}
      {scannerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-6 max-w-md w-full shadow-2xl relative text-white space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
              <h3 className="font-bold text-sm text-white">Scan Reminder QR Code</h3>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setScannerOpen(false);
                }}
                className="text-neutral-400 hover:text-white text-xs px-2 py-1 rounded"
              >
                Close
              </button>
            </div>

            <div className="space-y-3">
              {/* Camera Video Area */}
              <div className="relative w-full aspect-video bg-neutral-900 rounded-xl overflow-hidden border border-neutral-800 flex items-center justify-center">
                <video ref={videoRef} className="w-full h-full object-cover" />
                <canvas ref={canvasRef} className="hidden" />

                {!cameraActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                    <p className="text-xs text-neutral-400 mb-2">Camera is paused or unavailable.</p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-white"
                    >
                      Start Camera
                    </button>
                  </div>
                )}
              </div>

              {scannerError && (
                <p className="text-xs text-rose-400 text-center">{scannerError}</p>
              )}

              {/* Upload image fallback */}
              <div className="pt-2 border-t border-neutral-800/80">
                <label className="block text-xs text-neutral-400 mb-1.5 font-medium">
                  Or upload a QR code image / screenshot:
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="w-full text-xs text-neutral-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-neutral-800 file:text-white hover:file:bg-neutral-700 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
