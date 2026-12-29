from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.core.database import get_database
from app.core.security import get_current_user
from app.models.schemas import ResumeOut
from app.services.pdf_parser import extract_text_from_pdf

router = APIRouter(prefix="/api/resumes", tags=["Resumes"])


def _serialize_resume(doc: dict) -> ResumeOut:
    text = doc.get("text", "")
    preview = (text[:180] + "...") if len(text) > 180 else text
    return ResumeOut(
        id=str(doc["_id"]),
        filename=doc["filename"],
        char_count=len(text),
        preview=preview,
        created_at=doc["created_at"],
    )


@router.post("/upload", response_model=ResumeOut, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: dict[str, str] = Depends(get_current_user),
) -> ResumeOut:
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are supported.",
        )

    file_bytes = await file.read()
    extracted_text = extract_text_from_pdf(file_bytes)

    db = get_database()
    resume_doc = {
        "user_id": current_user["user_id"],
        "filename": file.filename,
        "text": extracted_text,
        "created_at": datetime.now(timezone.utc),
    }
    result = await db["resumes"].insert_one(resume_doc)
    resume_doc["_id"] = result.inserted_id
    return _serialize_resume(resume_doc)


@router.get("", response_model=list[ResumeOut])
async def list_resumes(
    current_user: dict[str, str] = Depends(get_current_user),
) -> list[ResumeOut]:
    db = get_database()
    cursor = db["resumes"].find({"user_id": current_user["user_id"]}).sort("created_at", -1)
    docs = await cursor.to_list(length=50)
    return [_serialize_resume(doc) for doc in docs]


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_resume(
    resume_id: str,
    current_user: dict[str, str] = Depends(get_current_user),
) -> None:
    if not ObjectId.is_valid(resume_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid resume ID.")

    db = get_database()
    result = await db["resumes"].delete_one(
        {"_id": ObjectId(resume_id), "user_id": current_user["user_id"]}
    )
    if result.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")
