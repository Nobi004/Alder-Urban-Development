"""AI service — content assist and EN/AR QA using Groq LLM (B9)."""

from typing import Any

from sqlalchemy.orm import Session

from ..db.session import SessionLocal
from ..db.models import SiteSetting
from .client import GroqClient, decrypt_api_key, encrypt_api_key


class AIService:
    """AI-powered content assist and QA."""

    def __init__(self, db: Session | None = None):
        self._db = db
        self._client: GroqClient | None = None
        self._load_api_key()

    def _load_api_key(self) -> None:
        """Load the encrypted API key from the database."""
        db = self._db or SessionLocal()
        try:
            row = db.query(SiteSetting).first()
            if row is not None and row.ai_api_key_encrypted:
                try:
                    api_key = decrypt_api_key(row.ai_api_key_encrypted)
                    self._client = GroqClient(api_key)
                except Exception:
                    self._client = None
        finally:
            if self._db is None:
                db.close()

    @property
    def is_configured(self) -> bool:
        return self._client is not None and self._client.is_configured()

    def set_api_key(self, api_key: str, db: Session) -> None:
        """Store the Groq API key encrypted at rest in site_settings.

        The caller commits, so the change and its audit row land together.
        """
        encrypted = encrypt_api_key(api_key)
        row = db.query(SiteSetting).first()
        if row is None:
            row = SiteSetting()
            db.add(row)
        row.ai_api_key_encrypted = encrypted
        self._client = GroqClient(api_key)

    def clear_api_key(self, db: Session) -> None:
        """Remove the stored API key. The caller commits."""
        row = db.query(SiteSetting).first()
        if row is not None:
            row.ai_api_key_encrypted = None
        self._client = None

    def assist_content(
        self,
        block_type: str,
        locale: str,
        current_content: str,
        instruction: str,
    ) -> str:
        """Generate or rewrite content using Groq."""
        if not self.is_configured:
            raise ValueError("Groq API key not configured")

        system_prompt = f"""You are a professional bilingual (English/Arabic) content editor for Alder Urban Development, a corporate real estate development company.

Task: {instruction}

Content type: {block_type}
Language: {locale}

Guidelines:
- Maintain professional corporate tone
- For English: clear, editorial, sophisticated but accessible
- For Arabic: natural, formal Arabic (فصحى), proper RTL-appropriate phrasing
- Keep the same meaning but improve clarity, flow, and impact
- Do not add information not present in the original unless explicitly asked
- Return ONLY the revised content, no explanations or markdown"""

        user_prompt = f"Current content:\n{current_content}\n\nInstruction: {instruction}\n\nRewritten content:"

        return self._client.chat_completion(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.7,
            max_tokens=1536,
        )

    def qa_compare(
        self,
        en_content: str,
        ar_content: str,
        block_type: str,
    ) -> str:
        """Compare EN and AR content for QA issues."""
        if not self.is_configured:
            raise ValueError("Groq API key not configured")

        system_prompt = f"""You are a bilingual QA editor for Alder Urban Development.

Task: Compare English and Arabic content for quality issues.

Content type: {block_type}

Check for:
1. Meaning consistency between EN and AR versions
2. Missing information in either language
3. Grammar, spelling, or style issues
4. Tone consistency (both should be professional corporate)
5. Any cultural or linguistic issues

Return findings as a structured report:
- ISSUES: list any problems found
- SUGGESTIONS: specific improvements
- RATING: overall quality (Good/Needs Review/Needs Major Work)
- If no issues, state "No issues found — content is consistent and high quality."

Return ONLY the report, no markdown formatting."""

        user_prompt = f"EN content:\n{en_content}\n\nAR content:\n{ar_content}\n\nComparison:"

        return self._client.chat_completion(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.3,
            max_tokens=1536,
        )

    def assist_nav_item(
        self,
        locale: str,
        current_label: str,
        href: str,
        instruction: str,
    ) -> str:
        """AI assist for nav item labels."""
        if not self.is_configured:
            raise ValueError("Groq API key not configured")

        system_prompt = f"""You are a professional bilingual (English/Arabic) content editor for Alder Urban Development.

Task: Improve navigation menu labels.

Language: {locale}
Link target: {href}

Guidelines:
- Keep labels short (1-3 words ideally)
- Clear, professional, corporate tone
- For Arabic: natural formal Arabic
- Return ONLY the revised label, no explanations"""

        user_prompt = f"Current label: {current_label}\nInstruction: {instruction}\n\nRevised label:"

        return self._client.chat_completion(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.5,
            max_tokens=256,
        )

    def assist_text(
        self,
        locale: str,
        current_text: str,
        content_type: str,
        instruction: str,
    ) -> str:
        """General AI assist for any text content."""
        if not self.is_configured:
            raise ValueError("Groq API key not configured")

        system_prompt = f"""You are a professional bilingual (English/Arabic) content editor for Alder Urban Development.

Task: {instruction}

Content type: {content_type}
Language: {locale}

Guidelines:
- Professional corporate tone
- For English: clear, editorial, sophisticated but accessible
- For Arabic: natural, formal Arabic (فصحى)
- Return ONLY the revised text, no explanations or markdown"""

        user_prompt = f"Current text:\n{current_text}\n\nInstruction: {instruction}\n\nRevised text:"

        return self._client.chat_completion(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.7,
            max_tokens=1536,
        )

    def get_providers(self) -> list[dict[str, str]]:
        """Return available AI providers and models."""
        if not self.is_configured:
            return [
                {"id": "groq", "name": "Groq", "status": "not_configured"},
            ]
        return [
            {"id": "groq", "name": "Groq (Llama-3.1-8B-Instant)", "status": "configured"},
        ]


# Singleton instance
_ai_service: AIService | None = None


def get_ai_service(db: Session | None = None) -> AIService:
    global _ai_service
    if _ai_service is None or (db is not None and _ai_service._db != db):
        _ai_service = AIService(db)
    return _ai_service
