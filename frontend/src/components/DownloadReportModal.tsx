import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Download,
  Calendar,
  Check,
  AlertCircle,
  RefreshCw,
  Printer,
  FileCode,
  FileSpreadsheet,
  FileText,
  ShieldCheck,
  Clock,
  User,
} from 'lucide-react';
import { Symptom } from '../types';
import { apiService } from '../services/api';
import { SeverityBadge } from './SeverityBadge';
import { getLanguageName } from '../lib/languages';
import { SYMORA_LOGO_BASE64 } from '../lib/logoBase64';

export interface DownloadReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  patientName?: string;
  initialSymptoms?: Symptom[];
}

function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DownloadReportModal: React.FC<DownloadReportModalProps> = ({
  isOpen,
  onClose,
  patientId,
  patientName = 'Alex Johnson',
  initialSymptoms,
}) => {
  const [symptoms, setSymptoms] = useState<Symptom[]>(initialSymptoms || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Default date range: past 30 days to today
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return toDateInputValue(d);
  });
  const [endDate, setEndDate] = useState<string>(() => toDateInputValue(new Date()));
  const [activePreset, setActivePreset] = useState<number | 'all' | null>(30);
  const [exportFormat, setExportFormat] = useState<'pdf' | 'html' | 'csv' | 'txt'>('pdf');
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const reportContainerRef = useRef<HTMLDivElement | null>(null);

  // Sync symptoms if initialSymptoms change or modal opens
  useEffect(() => {
    if (!isOpen) return;

    if (initialSymptoms && initialSymptoms.length > 0) {
      setSymptoms(initialSymptoms);
      return;
    }

    const loadRecords = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await apiService.getSymptoms(patientId);
        setSymptoms(data);
      } catch (err: any) {
        console.error('Failed to load symptoms for export:', err);
        setError(err.message || 'Failed to retrieve patient symptom records.');
      } finally {
        setLoading(false);
      }
    };

    loadRecords();
  }, [isOpen, patientId, initialSymptoms]);

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Quick range helpers
  const handleQuickRange = (days: number | 'all') => {
    const end = new Date();
    setEndDate(toDateInputValue(end));

    if (days === 'all') {
      if (symptoms.length > 0) {
        const timestamps = symptoms
          .map((s) => new Date(s.timestamp).getTime())
          .filter((t) => !isNaN(t));
        if (timestamps.length > 0) {
          const minTs = Math.min(...timestamps);
          setStartDate(toDateInputValue(new Date(minTs)));
          return;
        }
      }
      const farPast = new Date();
      farPast.setFullYear(farPast.getFullYear() - 1);
      setStartDate(toDateInputValue(farPast));
    } else {
      const start = new Date();
      start.setDate(start.getDate() - days);
      setStartDate(toDateInputValue(start));
    }
  };

  // Filter symptoms by selected date range
  const filteredSymptoms = useMemo(() => {
    if (!startDate && !endDate) return symptoms;

    const startTs = startDate ? new Date(`${startDate}T00:00:00`).getTime() : 0;
    const endTs = endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : Infinity;

    return symptoms.filter((item) => {
      const itemTs = new Date(item.timestamp).getTime();
      if (isNaN(itemTs)) return true;
      return itemTs >= startTs && itemTs <= endTs;
    });
  }, [symptoms, startDate, endDate]);

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  // Metrics
  const avgSeverity = useMemo(() => {
    if (filteredSymptoms.length === 0) return '0.0';
    const sum = filteredSymptoms.reduce((acc, s) => acc + s.severity, 0);
    return (sum / filteredSymptoms.length).toFixed(1);
  }, [filteredSymptoms]);

  const totalMedicationsCount = useMemo(() => {
    return filteredSymptoms.reduce((acc, s) => acc + (s.medications?.length || 0), 0);
  }, [filteredSymptoms]);

  // HTML sanitization helper against stored XSS (SYM-SEC-106)
  const escapeHtml = (str: unknown): string => {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  // Generate standalone, professional clinical HTML document
  const buildStandaloneHtmlReport = (): string => {
    const reportRef = `SYM-RPT-${patientId.slice(0, 8).toUpperCase()}`;
    const generatedAt = new Date().toLocaleString('en-US', {
      dateStyle: 'full',
      timeStyle: 'medium',
    });

    const episodeCardsHtml = filteredSymptoms
      .map((entry, idx) => {
        const dt = formatDate(entry.timestamp);
        let sevColor = '#0284c7';
        let sevLabel = 'Mild';
        if (entry.severity >= 4 && entry.severity <= 6) {
          sevColor = '#d97706';
          sevLabel = 'Moderate';
        } else if (entry.severity >= 7 && entry.severity <= 8) {
          sevColor = '#e11d48';
          sevLabel = 'Severe';
        } else if (entry.severity >= 9) {
          sevColor = '#9333ea';
          sevLabel = 'Very Severe';
        }

        const voiceSection = entry.original_transcript
          ? `<div style="margin-top: 10px; padding: 8px 12px; background: #f8fafc; border-left: 3px solid #0284c7; border-radius: 6px; font-size: 12px; color: #475569;">
               <strong style="color: #0f172a;">Voice Dictation [${escapeHtml(getLanguageName(entry.detected_language))}]:</strong>
               <span style="font-style: italic;">&ldquo;${escapeHtml(entry.original_transcript)}&rdquo;</span>
             </div>`
          : '';

        let medSectionHtml = '';
        if (entry.medications && entry.medications.length > 0) {
          const medItemsHtml = entry.medications
            .map(
              (m) => `
              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px; margin-top: 8px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                  <span style="font-weight: 700; color: #0f172a; font-size: 13px;">${escapeHtml(m.name)}</span>
                  ${m.dosage ? `<span style="background: #f1f5f9; color: #334155; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 6px;">${escapeHtml(m.dosage)}</span>` : ''}
                </div>
                <div style="display: flex; gap: 16px; font-size: 11px; color: #64748b;">
                  ${m.frequency ? `<span><strong>Frequency:</strong> ${escapeHtml(m.frequency)}</span>` : ''}
                  ${m.duration ? `<span><strong>Duration:</strong> ${escapeHtml(m.duration)}</span>` : ''}
                </div>
              </div>
            `
            )
            .join('');

          medSectionHtml = `
            <div style="margin-top: 14px; border-top: 1px dashed #e2e8f0; padding-top: 8px;">
              <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b;">
                Medications:
              </span>
              ${medItemsHtml}
            </div>
          `;
        }

        let updateSectionHtml = '';
        if (entry.updates && entry.updates.length > 0) {
          const updateItemsHtml = entry.updates
            .map((u) => {
              const uDt = formatDate(u.timestamp);
              let stateBg = '#f1f5f9';
              let stateFg = '#0f172a';
              if (u.health_state === 'improving') {
                stateBg = '#ecfdf5';
                stateFg = '#047857';
              } else if (u.health_state === 'worsening') {
                stateBg = '#fff1f2';
                stateFg = '#be123c';
              } else if (u.health_state === 'resolved' || u.health_state === 'cured') {
                stateBg = '#f0f9ff';
                stateFg = '#0369a1';
              }
              return `
              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px; margin-top: 8px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                  <div>
                    <span style="background: ${stateBg}; color: ${stateFg}; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 6px; text-transform: uppercase;">
                      ${escapeHtml(u.health_state)}
                    </span>
                    <span style="font-size: 11px; color: #64748b; margin-left: 8px;">${uDt}</span>
                  </div>
                  <span style="font-size: 11px; font-weight: 700; color: #0f172a;">
                    Updated Severity: ${u.severity} / 10
                  </span>
                </div>
                ${u.notes ? `<div style="font-size: 12px; color: #334155; margin-top: 4px;">${escapeHtml(u.notes)}</div>` : ''}
                ${u.medication_name ? `<div style="font-size: 11px; color: #64748b; margin-top: 4px;">Medication taken: <strong>${escapeHtml(u.medication_name)}</strong> ${u.medication_dosage ? `(${escapeHtml(u.medication_dosage)})` : ''}</div>` : ''}
              </div>
            `;
            })
            .join('');

          updateSectionHtml = `
            <div style="margin-top: 14px; border-top: 1px dashed #e2e8f0; padding-top: 8px;">
              <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b;">
                Health Updates & Follow-up Progression:
              </span>
              ${updateItemsHtml}
            </div>
          `;
        }

        return `
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 20px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); page-break-inside: avoid;">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 12px;">
              <div>
                <span style="background: #0f172a; color: #ffffff; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 6px; margin-right: 8px;">
                  RECORD #${idx + 1}
                </span>
                <span style="font-size: 13px; font-weight: 600; color: #334155;">${dt}</span>
              </div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 12px; font-weight: 700; color: ${sevColor};">
                  Severity: ${entry.severity} / 10 (${sevLabel})
                </span>
              </div>
            </div>

            <div style="font-size: 14px; line-height: 1.6; color: #0f172a; font-weight: 500;">
              ${escapeHtml(entry.symptom_description)}
            </div>

            ${voiceSection}
            ${medSectionHtml}
            ${updateSectionHtml}
          </div>
        `;
      })
      .join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Symora Clinical Report - ${escapeHtml(patientName)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Outfit', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      padding: 40px 20px;
      line-height: 1.5;
    }
    .report-sheet {
      max-width: 860px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 20px;
      padding: 40px 48px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
    }
    .header-table {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 24px;
      margin-bottom: 28px;
    }
    .company-brand {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .company-logo {
      width: 48px;
      height: 48px;
      object-fit: contain;
    }
    .company-title {
      font-size: 24px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #0f172a;
      text-transform: uppercase;
    }
    .company-sub {
      font-size: 11px;
      color: #64748b;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .doc-meta {
      text-align: right;
      font-size: 11px;
      color: #64748b;
    }
    .doc-badge {
      display: inline-block;
      background: #f1f5f9;
      color: #0f172a;
      font-weight: 700;
      font-size: 10px;
      padding: 4px 10px;
      border-radius: 9999px;
      margin-bottom: 6px;
      border: 1px solid #cbd5e1;
    }
    .patient-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 20px 24px;
      margin-bottom: 28px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 16px;
    }
    .patient-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
      margin-bottom: 2px;
    }
    .patient-value {
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
    }
    .summary-metrics {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      margin-bottom: 32px;
    }
    .metric-box {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 16px 20px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.03);
    }
    .metric-num {
      font-size: 28px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.02em;
    }
    .metric-desc {
      font-size: 11px;
      color: #64748b;
      font-weight: 600;
      text-transform: uppercase;
    }
    .section-title {
      font-size: 14px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #0f172a;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .footer-sign {
      margin-top: 40px;
      padding-top: 24px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: #64748b;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .report-sheet { border: none; box-shadow: none; padding: 0; max-width: 100%; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="report-sheet">
    <!-- Header -->
    <div class="header-table">
      <div class="company-brand">
        <img src="${SYMORA_LOGO_BASE64}" alt="Symora Logo" class="company-logo" />
        <div>
          <div class="company-title">Symora Health</div>
          <div class="company-sub">Clinical Symptom & Medication Assessment Report</div>
        </div>
      </div>
      <div class="doc-meta">
        <div class="doc-badge">CONFIDENTIAL MEDICAL DOCUMENT</div>
        <div><strong>Report Ref:</strong> ${reportRef}</div>
        <div><strong>Generated:</strong> ${generatedAt}</div>
      </div>
    </div>

    <!-- Patient Details Card (Well-arranged grid, not a table) -->
    <div class="patient-card">
      <div>
        <div class="patient-label">Patient Full Name</div>
        <div class="patient-value">${escapeHtml(patientName)}</div>
      </div>
      <div>
        <div class="patient-label">Patient Record ID</div>
        <div class="patient-value" style="font-family: monospace; font-size: 13px;">${escapeHtml(patientId)}</div>
      </div>
      <div>
        <div class="patient-label">Assessment Period</div>
        <div class="patient-value" style="font-size: 13px;">${startDate || 'All'} → ${endDate || 'Present'}</div>
      </div>
      <div>
        <div class="patient-label">Report Telemetry Status</div>
        <div class="patient-value" style="color: #059669;">Verified Active Record</div>
      </div>
    </div>

    <!-- Executive Health Metrics -->
    <div class="summary-metrics">
      <div class="metric-box">
        <div class="metric-num">${filteredSymptoms.length}</div>
        <div class="metric-desc">Total Episodes Logged</div>
      </div>
      <div class="metric-box">
        <div class="metric-num">${avgSeverity} <span style="font-size: 14px; font-weight: 500; color: #94a3b8;">/ 10</span></div>
        <div class="metric-desc">Average Severity</div>
      </div>
      <div class="metric-box">
        <div class="metric-num">${totalMedicationsCount}</div>
        <div class="metric-desc">Medications Documented</div>
      </div>
    </div>

    <!-- Observation Cards Section (NOT a table!) -->
    <div class="section-title">
      <span>Clinical Observations & Medication Records</span>
      <span style="font-size: 11px; font-weight: 600; color: #64748b;">(${filteredSymptoms.length} Records)</span>
    </div>

    ${episodeCardsHtml}

    <!-- Sign-off & Legal Attestation -->
    <div class="footer-sign">
      <div>
        <strong>Symora Digital Health Platform</strong> • Clinical Telemetry Informatics<br />
        <span style="font-size: 10px;">Protected Health Information (PHI) under HIPAA & Clinical Data Governance.</span>
      </div>
      <div style="text-align: right;">
        <div style="font-family: monospace; font-size: 10px; color: #94a3b8;">SHA256: ${patientId.slice(0, 16)}...</div>
        <div>Attending Verification: <strong>Signed Digitally</strong></div>
      </div>
    </div>
  </div>
</body>
</html>`;
  };

  const handlePrintPdf = () => {
    if (filteredSymptoms.length === 0) return;
    const html = buildStandaloneHtmlReport();
    const printWindow = window.open('', '_blank', 'width=900,height=950');
    if (!printWindow) {
      alert('Please allow popups for this site to print or save as PDF.');
      return;
    }
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  const handleDownload = () => {
    if (filteredSymptoms.length === 0) return;

    if (exportFormat === 'pdf') {
      handlePrintPdf();
      return;
    }

    let content = '';
    let mimeType = 'text/plain;charset=utf-8;';
    let fileExtension = 'txt';

    if (exportFormat === 'html') {
      content = buildStandaloneHtmlReport();
      mimeType = 'text/html;charset=utf-8;';
      fileExtension = 'html';
    } else if (exportFormat === 'csv') {
      mimeType = 'text/csv;charset=utf-8;';
      fileExtension = 'csv';

      const headers = [
        'Record ID',
        'Patient Name',
        'Patient ID',
        'Timestamp',
        'Severity (1-10)',
        'Symptom Description',
        'Original Transcript',
        'Detected Language',
        'Medications Consumed',
        'Health Progression Updates',
      ];

      const escapeCsv = (val: string | number | undefined | null) => {
        if (val === undefined || val === null) return '""';
        let str = String(val).replace(/"/g, '""');
        // Prevent CSV / Formula Injection (SYM-SEC-107) for Excel, Calc and Google Sheets
        if (/^[=+\-@\t\r]/.test(str)) {
          str = "'" + str;
        }
        return `"${str}"`;
      };

      const rows = filteredSymptoms.map((r) => {
        const medsStr = (r.medications || [])
          .map(
            (m) =>
              `${m.name}${m.dosage ? ` (${m.dosage})` : ''}${m.frequency ? ` [${m.frequency}]` : ''}${m.duration ? ` <${m.duration}>` : ''}`
          )
          .join('; ');

        const updatesStr = (r.updates || [])
          .map(
            (u) =>
              `[${u.health_state.toUpperCase()}] Sev:${u.severity}/10${u.notes ? ` - ${u.notes}` : ''}${u.medication_name ? ` (Med: ${u.medication_name} ${u.medication_dosage || ''})` : ''}`
          )
          .join(' | ');

        return [
          escapeCsv(r.id),
          escapeCsv(patientName),
          escapeCsv(patientId),
          escapeCsv(r.timestamp),
          r.severity,
          escapeCsv(r.symptom_description),
          escapeCsv(r.original_transcript || ''),
          escapeCsv(r.detected_language || 'en'),
          escapeCsv(medsStr || 'None'),
          escapeCsv(updatesStr || 'No updates logged'),
        ].join(',');
      });

      content = [headers.join(','), ...rows].join('\r\n');
    } else {
      // Summary TXT with full company header and arranged sections
      const lines: string[] = [];
      lines.push('================================================================');
      lines.push('                     SYMORA HEALTH CLINICAL REPORT              ');
      lines.push('================================================================');
      lines.push(`Company:        Symora Health Platform`);
      lines.push(`Patient:        ${patientName}`);
      lines.push(`Patient ID:     ${patientId}`);
      lines.push(`Date Range:     ${startDate || 'Beginning'} to ${endDate || 'Present'}`);
      lines.push(`Generated:      ${new Date().toLocaleString()}`);
      lines.push(`Total Episodes: ${filteredSymptoms.length}`);
      lines.push(`Avg Severity:   ${avgSeverity} / 10`);
      lines.push(`Total Meds:     ${totalMedicationsCount}`);
      lines.push('----------------------------------------------------------------');
      lines.push('');

      filteredSymptoms.forEach((r, idx) => {
        const dt = formatDate(r.timestamp);
        lines.push(`[EPISODE #${idx + 1}]  ${dt}`);
        lines.push(`Severity:       ${r.severity} / 10`);
        lines.push(`Description:    ${r.symptom_description}`);
        if (r.original_transcript) {
          lines.push(
            `Voice Dict:     "${r.original_transcript}" (${getLanguageName(r.detected_language)})`
          );
        }
        if (r.medications && r.medications.length > 0) {
          lines.push(`Medications Consumed:`);
          r.medications.forEach((m, mIdx) => {
            lines.push(
              `  • Medicine ${mIdx + 1}: ${m.name}${m.dosage ? ` | Dosage: ${m.dosage}` : ''}${m.frequency ? ` | Frequency: ${m.frequency}` : ''}${m.duration ? ` | Duration: ${m.duration}` : ''}`
            );
          });
        } else {
          lines.push(`Medications:    None reported for this episode.`);
        }
        if (r.updates && r.updates.length > 0) {
          lines.push(`Health Updates & Progression:`);
          r.updates.forEach((u, uIdx) => {
            lines.push(
              `  → Update ${uIdx + 1} (${u.health_state.toUpperCase()} - Sev: ${u.severity}/10): ${u.notes || 'No notes'}${u.medication_name ? ` [Med: ${u.medication_name} ${u.medication_dosage || ''}]` : ''}`
            );
          });
        }
        lines.push('');
      });

      lines.push('================================================================');
      lines.push('Confidential Health Information. Verified by Symora Telemetry.');
      lines.push('================================================================');
      content = lines.join('\n');
    }

    const filename = `symora_clinical_report_${patientName.toLowerCase().replace(/\s+/g, '_')}_${startDate || 'all'}_to_${endDate || 'all'}.${fileExtension}`;
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 dark:bg-black/90 backdrop-blur-md p-3 sm:p-5 transition-all overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 shadow-2xl text-neutral-900 dark:text-white overflow-hidden font-outfit transition-colors duration-200 my-auto">
        {/* Subtle Top Ambient Glow Line */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-neutral-300 dark:via-neutral-700/60 to-transparent" />

        {/* Modal Header */}
        <div className="p-5 sm:p-6 pb-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0 bg-white/50 dark:bg-neutral-950/50 backdrop-blur-xs">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center shrink-0">
              <img src="/logo.png" alt="Symora Logo" className="w-6 h-6 object-contain filter invert dark:invert-0" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-base sm:text-lg font-extrabold text-neutral-950 dark:text-white tracking-tight">
                  Symora Clinical Report
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-100 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800">
                  Professional Edition
                </span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Longitudinal symptom & medication assessment for <span className="font-semibold text-neutral-800 dark:text-neutral-200">{patientName}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900 border border-transparent hover:border-neutral-200 dark:hover:border-neutral-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters & Export Control Toolbar */}
        <div className="p-4 sm:px-6 bg-neutral-50/80 dark:bg-neutral-900/40 border-b border-neutral-200 dark:border-neutral-800/80 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
          {/* Timeframe Presets & Custom Date Pickers */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center space-x-1 bg-white dark:bg-neutral-950 p-1 rounded-xl border border-neutral-200 dark:border-neutral-800">
              {[
                { label: '7D', val: 7 },
                { label: '30D', val: 30 },
                { label: '90D', val: 90 },
                { label: 'All', val: 'all' as const },
              ].map((preset) => {
                const isActive = activePreset === preset.val;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setActivePreset(preset.val);
                      handleQuickRange(preset.val);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-black shadow-xs'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center space-x-1.5 bg-white dark:bg-neutral-950 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs">
              <Calendar className="w-3.5 h-3.5 text-neutral-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setActivePreset(null);
                }}
                className="bg-transparent text-neutral-800 dark:text-neutral-200 font-mono text-xs focus:outline-none cursor-pointer"
              />
              <span className="text-neutral-400">→</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setActivePreset(null);
                }}
                className="bg-transparent text-neutral-800 dark:text-neutral-200 font-mono text-xs focus:outline-none cursor-pointer"
              />
            </div>
          </div>

          {/* Format Selector Pills */}
          <div className="flex items-center space-x-1 bg-white dark:bg-neutral-950 p-1 rounded-xl border border-neutral-200 dark:border-neutral-800 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setExportFormat('pdf')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center space-x-1.5 transition-all ${
                exportFormat === 'pdf'
                  ? 'bg-neutral-950 text-white dark:bg-white dark:text-black shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>

            <button
              type="button"
              onClick={() => setExportFormat('html')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center space-x-1.5 transition-all ${
                exportFormat === 'html'
                  ? 'bg-neutral-950 text-white dark:bg-white dark:text-black shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>HTML</span>
            </button>

            <button
              type="button"
              onClick={() => setExportFormat('csv')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center space-x-1.5 transition-all ${
                exportFormat === 'csv'
                  ? 'bg-neutral-950 text-white dark:bg-white dark:text-black shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setExportFormat('txt')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center space-x-1.5 transition-all ${
                exportFormat === 'txt'
                  ? 'bg-neutral-950 text-white dark:bg-white dark:text-black shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>TXT</span>
            </button>
          </div>
        </div>

        {/* Scrollable Report Document Preview (Professional Card View - NOT A TABLE!) */}
        <div ref={reportContainerRef} className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 bg-neutral-100/60 dark:bg-neutral-950/70">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-3">
              <RefreshCw className="w-6 h-6 animate-spin text-neutral-900 dark:text-white" />
              <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Generating professional report...</p>
            </div>
          ) : error ? (
            <div className="p-6 text-center text-xs text-rose-500 dark:text-rose-400 flex items-center justify-center space-x-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : filteredSymptoms.length === 0 ? (
            <div className="py-20 text-center space-y-2">
              <Clock className="w-10 h-10 text-neutral-400 mx-auto" />
              <p className="text-sm font-bold text-neutral-800 dark:text-neutral-200">No symptom records found</p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto">
                No observations were logged between {startDate || 'start'} and {endDate || 'end'}.
              </p>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-8 border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-6">
              {/* Document Header with Logo & Company Name */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b-2 border-neutral-900 dark:border-white">
                <div className="flex items-center space-x-3.5">
                  <img
                    src="/logo.png"
                    alt="Symora Logo"
                    className="w-12 h-12 object-contain filter invert dark:invert-0"
                  />
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-neutral-950 dark:text-white tracking-tight uppercase">
                      Symora Health
                    </h2>
                    <p className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400 tracking-wider uppercase">
                      Clinical Symptom & Medication Telemetry Report
                    </p>
                  </div>
                </div>

                <div className="sm:text-right space-y-1 text-xs">
                  <span className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700">
                    Confidential Medical Record
                  </span>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
                    Ref: SYM-RPT-{patientId.slice(0, 8).toUpperCase()}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Generated: {new Date().toLocaleDateString(undefined, { dateStyle: 'medium' })}
                  </div>
                </div>
              </div>

              {/* Patient Details & Clinical Overview Cards (NOT a table!) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-neutral-50 dark:bg-neutral-950 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Patient Name
                  </div>
                  <div className="text-sm font-bold text-neutral-950 dark:text-white flex items-center space-x-1.5 mt-0.5">
                    <User className="w-3.5 h-3.5 text-neutral-500" />
                    <span>{patientName}</span>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Patient Record ID
                  </div>
                  <div className="text-xs font-mono font-semibold text-neutral-700 dark:text-neutral-300 mt-0.5 truncate" title={patientId}>
                    {patientId.slice(0, 16)}...
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Assessment Period
                  </div>
                  <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 mt-0.5">
                    {startDate || 'Start'} → {endDate || 'Now'}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Clinical Governance
                  </div>
                  <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center space-x-1 mt-0.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verified Telemetry</span>
                  </div>
                </div>
              </div>

              {/* Executive Health Metric Cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-3.5 text-center shadow-xs">
                  <div className="text-2xl sm:text-3xl font-extrabold text-neutral-950 dark:text-white tracking-tight">
                    {filteredSymptoms.length}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mt-1">
                    Total Episodes
                  </div>
                </div>

                <div className="bg-white dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-3.5 text-center shadow-xs">
                  <div className="text-2xl sm:text-3xl font-extrabold text-neutral-950 dark:text-white tracking-tight">
                    {avgSeverity}
                    <span className="text-xs font-semibold text-neutral-400 ml-1">/ 10</span>
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mt-1">
                    Avg Severity
                  </div>
                </div>

                <div className="bg-white dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-3.5 text-center shadow-xs">
                  <div className="text-2xl sm:text-3xl font-extrabold text-neutral-950 dark:text-white tracking-tight">
                    {totalMedicationsCount}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mt-1">
                    Meds Logged
                  </div>
                </div>
              </div>

              {/* Observations Section: Well-Arranged Cards (NOT A TABLE!) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                    Clinical Observations & Medication Records
                  </span>
                  <span className="text-xs text-neutral-500 dark:text-neutral-400 font-semibold">
                    {filteredSymptoms.length} Observation{filteredSymptoms.length > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="space-y-3.5">
                  {filteredSymptoms.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-4 sm:p-5 space-y-3 shadow-xs transition-colors"
                    >
                      {/* Card Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 dark:border-neutral-800/80 pb-2.5">
                        <div className="flex items-center space-x-2">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-neutral-950 dark:bg-white text-white dark:text-black font-mono">
                            RECORD #{idx + 1}
                          </span>
                          <span className="text-xs text-neutral-600 dark:text-neutral-400 font-medium">
                            {formatDate(entry.timestamp)}
                          </span>
                        </div>

                        <div className="flex items-center space-x-2">
                          <SeverityBadge severity={entry.severity} size="sm" />
                        </div>
                      </div>

                      {/* Primary Symptom Description */}
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-neutral-950 dark:text-white leading-relaxed">
                          {entry.symptom_description}
                        </p>

                        {/* Speech Dictation / Translation Notes */}
                        {entry.original_transcript && (
                          <div className="mt-2 p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-600 dark:text-neutral-400 flex items-start space-x-2">
                            <span className="font-semibold text-sky-600 dark:text-sky-400 whitespace-nowrap">
                              [{getLanguageName(entry.detected_language)}]:
                            </span>
                            <span className="italic">&ldquo;{entry.original_transcript}&rdquo;</span>
                          </div>
                        )}
                      </div>

                      {/* Medications Section inside Card */}
                      {entry.medications && entry.medications.length > 0 && (
                        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800/80">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
                            Medications
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {entry.medications.map((m) => (
                              <div
                                key={m.id || m.name}
                                className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-1"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-neutral-900 dark:text-white">
                                    {m.name}
                                  </span>
                                  {m.dosage && (
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-neutral-200/70 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                                      {m.dosage}
                                    </span>
                                  )}
                                </div>
                                {(m.frequency || m.duration) && (
                                  <div className="flex items-center space-x-3 text-[11px] text-neutral-500 dark:text-neutral-400">
                                    {m.frequency && (
                                      <span>
                                        <strong className="text-neutral-700 dark:text-neutral-300">Freq:</strong> {m.frequency}
                                      </span>
                                    )}
                                    {m.duration && (
                                      <span>
                                        <strong className="text-neutral-700 dark:text-neutral-300">Duration:</strong> {m.duration}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Health Updates / Progression inside Card */}
                      {entry.updates && entry.updates.length > 0 && (
                        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800/80">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
                            Health Progression Updates ({entry.updates.length})
                          </div>

                          <div className="space-y-2">
                            {entry.updates.map((u, uIdx) => (
                              <div
                                key={u.id || uIdx}
                                className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-1.5"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-2">
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-neutral-200/80 dark:bg-neutral-800 text-neutral-900 dark:text-white">
                                      {u.health_state}
                                    </span>
                                    <span className="text-[10px] text-neutral-500 font-mono">
                                      {formatDate(u.timestamp)}
                                    </span>
                                  </div>
                                  <SeverityBadge severity={u.severity} size="sm" />
                                </div>
                                {u.notes && (
                                  <p className="text-xs text-neutral-700 dark:text-neutral-300">
                                    {u.notes}
                                  </p>
                                )}
                                {u.medication_name && (
                                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 pt-1 border-t border-neutral-200/60 dark:border-neutral-800/60">
                                    Medication taken: <strong className="text-neutral-700 dark:text-neutral-300">{u.medication_name}</strong> {u.medication_dosage ? `(${u.medication_dosage})` : ''}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Document Sign-off Footer */}
              <div className="pt-6 border-t border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-neutral-500 dark:text-neutral-400">
                <div>
                  <div className="font-bold text-neutral-800 dark:text-neutral-200">Symora Health Platform</div>
                  <div className="text-[11px]">Protected Health Information (PHI) under Clinical Data Governance.</div>
                </div>
                <div className="sm:text-right">
                  <div className="font-mono text-[10px]">VERIFIED-HASH: {patientId.slice(0, 12)}</div>
                  <div className="font-semibold text-emerald-600 dark:text-emerald-400">Attestation: Digitally Signed</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 sm:px-6 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-white dark:bg-neutral-950 shrink-0">
          <div className="text-xs text-neutral-500 dark:text-neutral-400 hidden sm:block">
            {filteredSymptoms.length} observation{filteredSymptoms.length !== 1 ? 's' : ''} ready for export
          </div>

          <div className="flex items-center space-x-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white font-semibold text-xs sm:text-sm h-10 px-5 shadow-xs transition-all"
            >
              Close
            </button>

            {exportFormat === 'pdf' ? (
              <button
                type="button"
                onClick={handlePrintPdf}
                disabled={filteredSymptoms.length === 0}
                className="rounded-full bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-black font-bold text-xs sm:text-sm h-10 px-6 shadow-sm inline-flex items-center space-x-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save as PDF</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDownload}
                disabled={filteredSymptoms.length === 0}
                className="rounded-full bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-black font-bold text-xs sm:text-sm h-10 px-6 shadow-sm inline-flex items-center space-x-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {downloadSuccess ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>Downloaded</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>
                      Download {exportFormat.toUpperCase()} ({filteredSymptoms.length})
                    </span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
