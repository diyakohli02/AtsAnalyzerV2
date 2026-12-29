from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_database
from app.core.security import get_current_user
from app.models.schemas import AnalysisMatchRequest, AnalysisOut
from app.services.matcher import analyze_resume_against_jd

router = APIRouter(prefix="/api/analysis", tags=["Analysis"])


def _serialize_analysis(doc: dict) -> AnalysisOut:
    return AnalysisOut(
        id=str(doc["_id"]),
        resume_id=doc["resume_id"],
        resume_filename=doc["resume_filename"],
        job_title=doc["job_title"],
        match_score=doc["match_score"],
        matched_skills=doc["matched_skills"],
        missing_skills=doc["missing_skills"],
        suggestions=doc["suggestions"],
        created_at=doc["created_at"],
    )


@router.post("/match", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
async def match_resume_to_jd(
    payload: AnalysisMatchRequest,
    current_user: dict[str, str] = Depends(get_current_user),
) -> AnalysisOut:
    if not ObjectId.is_valid(payload.resume_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid resume ID.")

    db = get_database()
    resume = await db["resumes"].find_one(
        {"_id": ObjectId(payload.resume_id), "user_id": current_user["user_id"]}
    )
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    result = analyze_resume_against_jd(resume["text"], payload.job_description)

    analysis_doc = {
        "user_id": current_user["user_id"],
        "resume_id": payload.resume_id,
        "resume_filename": resume["filename"],
        "job_title": payload.job_title.strip(),
        "job_description": payload.job_description.strip(),
        "match_score": result.match_score,
        "matched_skills": result.matched_skills,
        "missing_skills": result.missing_skills,
        "suggestions": result.suggestions,
        "created_at": datetime.now(timezone.utc),
    }
    inserted = await db["analyses"].insert_one(analysis_doc)
    analysis_doc["_id"] = inserted.inserted_id
    return _serialize_analysis(analysis_doc)


@router.get("/history", response_model=list[AnalysisOut])
async def get_analysis_history(
    current_user: dict[str, str] = Depends(get_current_user),
) -> list[AnalysisOut]:
    db = get_database()
    cursor = db["analyses"].find({"user_id": current_user["user_id"]}).sort("created_at", -1)
    docs = await cursor.to_list(length=100)
    return [_serialize_analysis(doc) for doc in docs]


@router.delete("/{analysis_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_analysis(
    analysis_id: str,
    current_user: dict[str, str] = Depends(get_current_user),
) -> None:
    if not ObjectId.is_valid(analysis_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid analysis ID.")

    db = get_database()
    result = await db["analyses"].delete_one(
        {"_id": ObjectId(analysis_id), "user_id": current_user["user_id"]}
    )
    if result.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found.")
