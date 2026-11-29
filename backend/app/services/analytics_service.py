import uuid
from collections import defaultdict
from datetime import datetime, timezone, timedelta
from typing import List, Dict
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.schemas.analytics import PatientAnalyticsResponse, DailyAverage, SeverityBreakdown
from app.repositories.patient_repository import PatientRepository
from app.repositories.symptom_repository import SymptomRepository


class AnalyticsService:
    @staticmethod
    def get_patient_analytics(db: Session, patient_id: uuid.UUID, days: int = 30) -> PatientAnalyticsResponse:
        patient = PatientRepository.get_by_id(db, patient_id)
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient with id '{patient_id}' not found."
            )

        now = datetime.now(timezone.utc)
        start_time = now - timedelta(days=days)
        # Include clock-skew tolerance buffer (SYM-SEC-115) to prevent race conditions on immediate queries
        end_time = now + timedelta(minutes=5)

        symptoms = SymptomRepository.get_by_patient_id_in_timerange(
            db, patient_id, start_time, end_time
        )

        total_entries = len(symptoms)
        if total_entries == 0:
            return PatientAnalyticsResponse(
                patient_id=patient_id,
                total_entries=0,
                average_severity=None,
                highest_severity=None,
                lowest_severity=None,
                recorded_days_count=0,
                most_recent_date=None,
                daily_averages=[],
                severity_breakdown=SeverityBreakdown(),
            )

        severities = [s.severity for s in symptoms]
        avg_severity = round(sum(severities) / total_entries, 1)
        highest_severity = max(severities)
        lowest_severity = min(severities)
        most_recent_date = max(s.timestamp for s in symptoms)

        # Severity breakdown
        mild = sum(1 for s in severities if s <= 3)
        moderate = sum(1 for s in severities if 4 <= s <= 6)
        severe = sum(1 for s in severities if s >= 7)
        severity_breakdown = SeverityBreakdown(
            mild_count=mild,
            moderate_count=moderate,
            severe_count=severe,
            mild_pct=round((mild / total_entries) * 100, 1) if total_entries else 0.0,
            moderate_pct=round((moderate / total_entries) * 100, 1) if total_entries else 0.0,
            severe_pct=round((severe / total_entries) * 100, 1) if total_entries else 0.0,
        )

        # Group by date (YYYY-MM-DD)
        # Requirement: Do not represent days without entries as severity zero!
        # Only include days that have recorded entries.
        date_groups: Dict[str, List[int]] = defaultdict(list)
        for s in symptoms:
            date_str = s.timestamp.strftime("%Y-%m-%d")
            date_groups[date_str].append(s.severity)

        # Sort daily averages chronologically
        daily_averages: List[DailyAverage] = []
        for date_str in sorted(date_groups.keys()):
            day_sevs = date_groups[date_str]
            daily_avg = round(sum(day_sevs) / len(day_sevs), 1)
            daily_averages.append(
                DailyAverage(
                    date=date_str,
                    average_severity=daily_avg,
                    entry_count=len(day_sevs)
                )
            )

        return PatientAnalyticsResponse(
            patient_id=patient_id,
            total_entries=total_entries,
            average_severity=avg_severity,
            highest_severity=highest_severity,
            lowest_severity=lowest_severity,
            recorded_days_count=len(date_groups),
            most_recent_date=most_recent_date,
            daily_averages=daily_averages,
            severity_breakdown=severity_breakdown,
        )
