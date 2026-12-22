import os
import json
import logging
from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from prometheus_fastapi_instrumentator import Instrumentator
import google.generativeai as genai

load_dotenv()

logger = logging.getLogger("neuroflow")

api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

app = FastAPI(title="NeuroFlow API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

Instrumentator().instrument(app).expose(app)


class BreakdownRequest(BaseModel):
    task: str = Field(max_length=500)
    language: Literal["ka", "en"] = "ka"

class StepItem(BaseModel):
    step: int
    text: str

class BreakdownResponse(BaseModel):
    task: str
    category: str
    steps: list[StepItem]

@app.get("/api/health")
def health_check():
    return {"status": "healthy", "service": "neuroflow-backend"}


@app.post("/api/breakdown", response_model=BreakdownResponse)
async def breakdown_task(req: BreakdownRequest):
    if not req.task.strip():
        raise HTTPException(status_code=400, detail="Task cannot be empty")

    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not configured on server")

    prompt = f"""
    You are an expert productivity mentor and task breakdown specialist.
    Your mission is to help people overcome procrastination, overthinking, and inertia.
    The user wants to accomplish: "{req.task}".
    Break this down into exactly 4 concrete, actionable, physical, micro-steps.
    Make the first step absurdly easy (a 1-2 minute icebreaker action) so anyone can start effortlessly.
    Do NOT give vague generic advice. Give real, physical, practical steps.
    Language: {req.language} (if 'ka', respond strictly in natural, friendly, clear Georgian).
    
    Output JSON with schema:
    {{
      "category": "short category name in the requested language",
      "steps": [
        {{"step": 1, "text": "actionable step 1"}},
        {{"step": 2, "text": "actionable step 2"}},
        {{"step": 3, "text": "actionable step 3"}},
        {{"step": 4, "text": "actionable step 4"}}
      ]
    }}
    """

    try:
        model = genai.GenerativeModel(
            "gemini-3.5-flash-lite",
            generation_config={"response_mime_type": "application/json"}
        )
        response = model.generate_content(prompt)
        data = json.loads(response.text)

        return {
            "task": req.task,
            "category": data.get("category", "საქმე"),
            "steps": data.get("steps", [])
        }
    except Exception:
        logger.exception("AI breakdown failed")
        raise HTTPException(status_code=502, detail="AI breakdown is temporarily unavailable")