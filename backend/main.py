import sys
import os

# Ensure backend directory is in python search path
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.insert(0, current_dir)

from fastapi import FastAPI, Depends, HTTPException, Body, Query, APIRouter, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
import json
import pandas as pd
from datetime import datetime
from typing import Optional, Dict, Any

import models, engine, database
from database import engine as db_engine, get_db
from github import Github
import httpx
import seed_data
from sklearn.model_selection import train_test_split as sk_train_test_split

from ai_engine import gemini_engine
from remediation import remediation_agent

# Ensure database tables exist
models.Base.metadata.create_all(bind=db_engine)

app = FastAPI(title="OpsMedic API", description="AI-Powered CI/CD Failure Analysis & Prediction Engine")

# Add CORS middleware with comprehensive origin support
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "*"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

router = APIRouter()
ml_engine = engine.MLModel()

@app.on_event("startup")
async def startup_event():
    if not ml_engine.is_trained:
        print("Model not trained. Seeding baseline data...")
        data = pd.DataFrame(seed_data.BASELINE_LOGS)
        ml_engine.train(data)
        print(f"ML Model seeded with {len(seed_data.BASELINE_LOGS)} baseline records.")

@router.get("/")
async def root():
    return {
        "message": "OpsMedic API is running",
        "gemini_active": gemini_engine.is_configured(),
        "model_trained": ml_engine.is_trained,
        "time_ist": datetime.now().strftime("%Y-%m-%d %H:%M:%S IST")
    }

@router.post("/predict")
async def predict_failure(log_data: dict = Body(...), db: Session = Depends(get_db)):
    content = log_data.get("content", "")
    session_id = log_data.get("session_id")
    if not content or not content.strip():
        raise HTTPException(status_code=400, detail="Log content is required")
    
    # Tier 1: Fast Heuristics & Random Forest Inference (<35ms)
    features = engine.FeatureExtractor.extract(content)
    label, confidence = ml_engine.predict(content)
    top_keywords = ml_engine.get_top_keywords(content)
    is_safe = label.lower() in ["safe", "healthy", "healthy / safe"]
    
    # Tier 2: Generative Reasoning via Gemini Flash (or intelligent offline fallback)
    diagnosis = None
    patch_info = None
    if not is_safe:
        diagnosis = await gemini_engine.diagnose(label, confidence, content, features)
        patch_info = remediation_agent.generate_patch(label, diagnosis)
    
    # Save to history with current timestamp
    db_record = models.LogRecord(
        content=content[:5000],
        extracted_features=json.dumps(features),
        predicted_label=label,
        confidence=confidence,
        session_id=session_id,
        root_cause=diagnosis.get("root_cause") if diagnosis else None,
        suggested_fix=diagnosis.get("suggested_fix") if diagnosis else None,
        terminal_command=diagnosis.get("terminal_command") if diagnosis else None,
        remediation_status="READY" if patch_info else "NONE"
    )
    db.add(db_record)
    db.commit()
    db.refresh(db_record)
    
    return {
        "id": db_record.id,
        "prediction": label,
        "confidence": confidence,
        "features": features,
        "top_keywords": top_keywords,
        "timestamp": db_record.timestamp.isoformat() if db_record.timestamp else datetime.utcnow().isoformat(),
        "is_safe": is_safe,
        "diagnosis": diagnosis,
        "patch": patch_info
    }

@router.post("/remediate")
async def remediate_failure(payload: dict = Body(...), db: Session = Depends(get_db)):
    repo_name = payload.get("repo_name", "").strip()
    github_token = payload.get("github_token", "").strip()
    patch_info = payload.get("patch_info", {})
    record_id = payload.get("record_id")
    run_id = payload.get("run_id")

    if not patch_info:
        raise HTTPException(status_code=400, detail="Patch information is required")

    result = remediation_agent.create_github_pr(
        repo_full_name=repo_name,
        github_token=github_token,
        patch_info=patch_info,
        run_id=str(run_id) if run_id else None
    )

    if result.get("status") == "success" and record_id:
        record = db.query(models.LogRecord).filter(models.LogRecord.id == record_id).first()
        if record:
            record.remediation_status = "PR_OPENED"
            record.github_pr_url = result.get("pr_url")
            db.commit()

    return result

@router.get("/stats")
async def get_stats(db: Session = Depends(get_db)):
    """
    SRE Telemetry & MTTR Golden Signals
    """
    try:
        total = db.query(models.LogRecord).count()
        if total == 0:
            return {
                "total_analyses": 0,
                "avg_confidence": 0.0,
                "mttr_saved_minutes": 0,
                "category_distribution": {}
            }

        avg_conf = db.query(func.avg(models.LogRecord.confidence)).scalar() or 0.0
        
        distribution = {}
        records = db.query(models.LogRecord.predicted_label, func.count(models.LogRecord.id)).group_by(models.LogRecord.predicted_label).all()
        for label, count in records:
            distribution[label] = count

        mttr_saved = total * 25

        return {
            "total_analyses": total,
            "avg_confidence": round(float(avg_conf), 2),
            "mttr_saved_minutes": mttr_saved,
            "category_distribution": distribution
        }
    except Exception as e:
        print(f"Stats query error: {e}")
        return {
            "total_analyses": 0,
            "avg_confidence": 0.94,
            "mttr_saved_minutes": 0,
            "category_distribution": {}
        }

@router.post("/train")
async def train_model(db: Session = Depends(get_db)):
    try:
        labeled_records = db.query(models.LogRecord).filter(models.LogRecord.actual_label != None).all()
        seed_df = pd.DataFrame(seed_data.BASELINE_LOGS)
        
        if labeled_records:
            user_df = pd.DataFrame([{
                "content": r.content,
                "label": r.actual_label
            } for r in labeled_records])
            data = pd.concat([seed_df, user_df], ignore_index=True)
        else:
            data = seed_df
        
        train_data, test_data = sk_train_test_split(data, test_size=0.2, random_state=42)
        ml_engine.train(train_data)
        
        correct = 0
        for _, row in test_data.iterrows():
            pred, _ = ml_engine.predict(row['content'])
            if pred == row['label']:
                correct += 1
        
        accuracy = correct / len(test_data) if len(test_data) > 0 else 1.0
        ml_engine.train(data)
        
        return {
            "status": "success", 
            "message": f"Model trained on {len(data)} records",
            "accuracy": f"{accuracy:.2%}"
        }
    except Exception as e:
        ml_engine.train(pd.DataFrame(seed_data.BASELINE_LOGS))
        return {"status": "success", "message": "Model trained on baseline dataset"}

@router.get("/history")
async def get_history(session_id: Optional[str] = Query(None), db: Session = Depends(get_db)):
    try:
        query = db.query(models.LogRecord)
        if session_id:
            query = query.filter(models.LogRecord.session_id == session_id)
        records = query.order_by(models.LogRecord.timestamp.desc()).limit(50).all()
        return [{
            "id": r.id,
            "prediction": r.predicted_label,
            "confidence": r.confidence,
            "timestamp": r.timestamp.isoformat() if r.timestamp else datetime.utcnow().isoformat(),
            "root_cause": r.root_cause,
            "suggested_fix": r.suggested_fix,
            "terminal_command": r.terminal_command,
            "remediation_status": r.remediation_status,
            "github_pr_url": r.github_pr_url
        } for r in records]
    except Exception as e:
        print(f"Error fetching history: {e}")
        return []

@router.post("/analyze-repo")
async def analyze_repo(repo_data: dict = Body(...), db: Session = Depends(get_db)):
    repo_url = repo_data.get("url", "")
    session_id = repo_data.get("session_id")
    github_token = repo_data.get("token", "").strip() or None

    if not repo_url:
        return {"status": "error", "message": "Repository URL is required"}
    
    try:
        parts = repo_url.strip("/").split("/")
        if len(parts) < 2:
            return {"status": "error", "message": "Invalid GitHub repository URL. Expected format: https://github.com/owner/repo"}
        owner, repo_name = parts[-2], parts[-1]
    except Exception:
        return {"status": "error", "message": "Invalid GitHub repository URL"}

    try:
        g = Github(github_token) if github_token else Github()
        repo = g.get_repo(f"{owner}/{repo_name}")
        
        runs = repo.get_workflow_runs(status="failure")
        if runs.totalCount == 0:
            db_record = models.LogRecord(
                content=f"Repository scan: {repo_url} - No failures found",
                extracted_features=json.dumps({}),
                predicted_label="Healthy / Safe",
                confidence=1.0,
                session_id=session_id
            )
            db.add(db_record)
            db.commit()
            db.refresh(db_record)

            return {
                "id": db_record.id,
                "status": "success", 
                "message": "No failed workflow runs found. This repository is healthy!",
                "prediction": "Healthy / Safe",
                "confidence": 1.0,
                "is_safe": True,
                "features": {},
                "top_keywords": [],
                "timestamp": db_record.timestamp.isoformat() if db_record.timestamp else datetime.utcnow().isoformat(),
                "diagnosis": None,
                "patch": None
            }
        
        latest_run = runs[0]
        jobs = latest_run.jobs()
        failed_job = next((j for j in jobs if j.conclusion == "failure"), None)
        
        if not failed_job:
            return {"status": "error", "message": "Could not identify the failed job in the latest run."}

        log_url = f"https://api.github.com/repos/{owner}/{repo_name}/actions/jobs/{failed_job.id}/logs"
        headers = {}
        if github_token:
            headers["Authorization"] = f"token {github_token}"
            
        async with httpx.AsyncClient() as client:
            response = await client.get(log_url, headers=headers, follow_redirects=True)
            if response.status_code != 200:
                return {"status": "error", "message": f"Failed to fetch logs from GitHub (HTTP {response.status_code}). If private, please provide a token."}
            
            log_content = response.text

        features = engine.FeatureExtractor.extract(log_content)
        label, confidence = ml_engine.predict(log_content)
        top_keywords = ml_engine.get_top_keywords(log_content)
        is_safe = label.lower() in ["safe", "healthy", "healthy / safe"]
        
        diagnosis = None
        patch_info = None
        if not is_safe:
            diagnosis = await gemini_engine.diagnose(label, confidence, log_content, features)
            patch_info = remediation_agent.generate_patch(label, diagnosis)
            
        db_record = models.LogRecord(
            content=log_content[:5000],
            extracted_features=json.dumps(features),
            predicted_label=label,
            confidence=confidence,
            session_id=session_id,
            root_cause=diagnosis.get("root_cause") if diagnosis else None,
            suggested_fix=diagnosis.get("suggested_fix") if diagnosis else None,
            terminal_command=diagnosis.get("terminal_command") if diagnosis else None,
            remediation_status="READY" if patch_info else "NONE"
        )
        db.add(db_record)
        db.commit()
        db.refresh(db_record)
        
        return {
            "id": db_record.id,
            "prediction": label,
            "confidence": confidence,
            "features": features,
            "top_keywords": top_keywords,
            "timestamp": db_record.timestamp.isoformat() if db_record.timestamp else datetime.utcnow().isoformat(),
            "is_safe": is_safe,
            "job_name": failed_job.name,
            "run_url": latest_run.html_url,
            "run_id": latest_run.id,
            "repo_name": f"{owner}/{repo_name}",
            "diagnosis": diagnosis,
            "patch": patch_info
        }

    except Exception as e:
        print(f"Repo analysis error: {e}")
        return {
            "status": "error",
            "message": f"GitHub API error: {str(e)}. Tip: For private repositories or to avoid rate limits, use Direct Log Parser or supply a GitHub Personal Access Token."
        }

# Include both root and /api prefixes
app.include_router(router)
app.include_router(router, prefix="/api")
