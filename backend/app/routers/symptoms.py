from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.dependencies.database import get_db
from app.schemas.symptom import SymptomCreate, SymptomCreateResponse, SymptomResponse
from app.services.symptom_service import SymptomService

router = APIRouter(prefix="/symptoms", tags=["Symptoms"])


@router.post("", response_model=SymptomCreateResponse, status_code=status.HTTP_201_CREATED)
def create_symptom(
    symptom_in: SymptomCreate,
    db: Session = Depends(get_db)
):
    """
    Create and record a new symptom entry.
    Validates input, assigns server UTC timestamp, and persists record in database.
    """
    symptom = SymptomService.create_symptom(db, symptom_in)
    return SymptomCreateResponse(
        success=True,
        message="Symptom recorded successfully",
        data=SymptomResponse.model_validate(symptom)
    )
