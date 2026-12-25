"""AI content assist routes (B9).

Endpoints:
- POST /api/v1/ai/assist — AI content rewrite/generation
- POST /api/v1/ai/qa — EN/AR content QA comparison
- GET /api/v1/ai/providers — Available AI providers
- POST /api/v1/ai/settings — Configure Groq API key
- DELETE /api/v1/ai/settings — Clear Groq API key
"""

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from ..deps import get_client_context, require_role, require_scope
from ..schemas import AIAssistRequest, AIQARequest, AISettingsRequest
from ...db.session import get_db
from ...db.models import User
from ...services.audit import log_action
from ...ai.service import get_ai_service

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/assist")
async def ai_assist(
    request: Request,
    background: BackgroundTasks,
    payload: AIAssistRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("content_blocks", "edit")),
) -> dict:
    """AI assist — rewrite or generate content using Groq.

    `AIAssistRequest` is read from the JSON body so the frontend can POST
    a structured payload instead of relying on query parameters.
    """
    block_type = payload.block_type
    locale = payload.locale
    current_content = payload.current_content
    instruction = payload.instruction
    service = get_ai_service(db)
    if not service.is_configured:
        raise HTTPException(
            status_code=400,
            detail="Groq API key not configured. Set it in /api/v1/ai/settings.",
        )

    try:
        result = service.assist_content(
            block_type=block_type,
            locale=locale,
            current_content=current_content,
            instruction=instruction,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="ai_assist",
        entity_id=None,
        action="create",
        field_path=None,
        old_value=None,
        new_value={"block_type": block_type, "locale": locale},
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()

    return {"result": result}


@router.post("/qa")
async def ai_qa(
    request: Request,
    background: BackgroundTasks,
    payload: AIQARequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("content_blocks", "view")),
) -> dict:
    """AI QA — compare EN and AR content for quality issues."""
    service = get_ai_service(db)
    if not service.is_configured:
        raise HTTPException(
            status_code=400,
            detail="Groq API key not configured. Set it in /api/v1/ai/settings.",
        )

    try:
        result = service.qa_compare(
            en_content=payload.en_content,
            ar_content=payload.ar_content,
            block_type=payload.block_type,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="ai_qa",
        entity_id=None,
        action="create",
        field_path=None,
        old_value=None,
        new_value={"block_type": payload.block_type},
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()

    return {"result": result}


@router.get("/providers")
def ai_providers(db: Session = Depends(get_db)) -> dict:
    """List available AI providers."""
    service = get_ai_service(db)
    return {"providers": service.get_providers()}


@router.post("/settings")
async def ai_settings(
    request: Request,
    payload: AISettingsRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("super_admin")),
) -> dict:
    """Store Groq API key encrypted at rest. Super admin only.

    The key is read from the JSON body: query strings end up in access logs.
    """
    service = get_ai_service(db)
    service.set_api_key(payload.api_key, db)

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="users",
        entity_id=user.id,
        action="update",
        field_path="ai_api_key",
        old_value=None,
        new_value="<redacted>",
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()

    return {"ok": True, "message": "API key saved"}


@router.delete("/settings")
async def ai_settings_delete(
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("super_admin")),
) -> dict:
    """Clear stored Groq API key. Super admin only."""
    service = get_ai_service(db)
    service.clear_api_key(db)

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="users",
        entity_id=user.id,
        action="delete",
        field_path="ai_api_key",
        old_value="<redacted>",
        new_value=None,
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()

    return {"ok": True, "message": "API key cleared"}
