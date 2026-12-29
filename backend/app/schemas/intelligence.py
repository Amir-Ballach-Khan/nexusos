
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class AnalystHistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)

    @field_validator("content")
    @classmethod
    def validate_content(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Conversation messages cannot be empty.")
        return value


class AnalystQuestion(BaseModel):
    question: str = Field(min_length=3, max_length=2000)
    history: list[AnalystHistoryMessage] = Field(
        default_factory=list,
        max_length=12,
    )

    @field_validator("question")
    @classmethod
    def validate_question(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Question cannot be empty.")
        return value


class AnalystSource(BaseModel):
    label: str
    detail: str


class AnalystAnswer(BaseModel):
    answer: str
    sources: list[AnalystSource] = Field(default_factory=list)
    generated_at: str
    model: str
