"""Groq LLM client for AI content assist (B9).

Uses the Groq API to generate or rewrite content for admin panels.
API key is stored encrypted at rest.
"""

import base64
import hashlib

from cryptography.fernet import Fernet
from groq import Groq

from ..core.config import get_settings


def _fernet_key() -> Fernet:
    """Derive a Fernet key from the JWT secret."""
    settings = get_settings()
    key_material = base64.urlsafe_b64encode(
        hashlib.sha256(settings.jwt_secret.encode()).digest()
    )
    return Fernet(key_material)


def encrypt_api_key(api_key: str) -> str:
    """Encrypt an API key for storage at rest."""
    return _fernet_key().encrypt(api_key.encode()).decode()


def decrypt_api_key(encrypted_key: str) -> str:
    """Decrypt an API key from storage."""
    return _fernet_key().decrypt(encrypted_key.encode()).decode()


class GroqClient:
    """Wrapper around Groq API."""

    def __init__(self, api_key: str | None = None):
        self._api_key = api_key
        self._client: Groq | None = None

    @property
    def client(self) -> Groq:
        if self._client is None:
            if not self._api_key:
                raise ValueError("Groq API key not configured")
            self._client = Groq(api_key=self._api_key)
        return self._client

    def chat_completion(
        self,
        messages: list[dict[str, str]],
        model: str = "llama-3.1-8b-instant",
        temperature: float = 0.7,
        max_tokens: int = 1024,
    ) -> str:
        """Send a chat completion request and return the text response."""
        resp = self.client.chat.completions.create(
            messages=messages,
            model=model,
            temperature=temperature,
            max_tokens=max_tokens,
        )
        return resp.choices[0].message.content or ""

    def is_configured(self) -> bool:
        return bool(self._api_key)
