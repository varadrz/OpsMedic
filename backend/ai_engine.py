import os
import json
import httpx
from typing import Dict, Any, Optional

def _load_dotenv():
    """Auto-loads .env file if environment variables are not set."""
    candidates = [
        os.path.join(os.path.dirname(__file__), ".env"),
        os.path.join(os.path.dirname(__file__), "..", ".env"),
        os.path.join(os.getcwd(), ".env"),
        os.path.join(os.getcwd(), "backend", ".env"),
    ]
    for env_path in candidates:
        if os.path.exists(env_path):
            try:
                with open(env_path, "r", encoding="utf-8") as f:
                    for line in f:
                        line = line.strip()
                        if line and not line.startswith("#") and "=" in line:
                            k, v = line.split("=", 1)
                            key = k.strip()
                            val = v.strip().strip('"').strip("'")
                            if key and key not in os.environ:
                                os.environ[key] = val
            except Exception as e:
                print(f"[Dotenv] Could not parse {env_path}: {e}")

_load_dotenv()

class GeminiDiagnosticEngine:
    """
    Tier 2 Generative Reasoning Engine:
    Synthesizes deep root-cause explanations and concrete fix commands
    from sanitized log signatures using Google Gemini Flash.
    Includes smart heuristic offline fallbacks when no API key is provided.
    """
    def __init__(self):
        self.model = "gemini-1.5-flash"
        self.endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"

    def get_api_key(self) -> str:
        _load_dotenv()
        return os.environ.get("GEMINI_API_KEY", "").strip()

    def is_configured(self) -> bool:
        return bool(self.get_api_key())

    async def diagnose(self, failure_label: str, confidence: float, log_snippet: str, features: Dict[str, Any]) -> Dict[str, Any]:
        """
        Synthesizes root-cause analysis and remediation commands.
        """
        api_key = self.get_api_key()
        if api_key:
            try:
                ai_result = await self._query_gemini(api_key, failure_label, confidence, log_snippet, features)
                if ai_result:
                    return ai_result
            except Exception as e:
                print(f"[GeminiDiagnosticEngine] Gemini API call failed, falling back to heuristics: {e}")

        # Fallback to intelligent deterministic heuristic synthesis
        return self._heuristic_diagnosis(failure_label, log_snippet, features)

    async def _query_gemini(self, api_key: str, failure_label: str, confidence: float, log_snippet: str, features: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        # Truncate snippet to 3000 chars for prompt safety
        truncated_log = log_snippet[-3000:] if len(log_snippet) > 3000 else log_snippet
        
        prompt = f"""You are OpsMedic, an expert DevOps and SRE failure diagnosis agent.
Analyze this CI/CD failure log:

- Predicted Failure Category: {failure_label} (Confidence: {confidence:.2f})
- Extracted Features: {json.dumps(features)}
- Critical Log Excerpt:
```
{truncated_log}
```

Return ONLY valid JSON matching this exact structure:
{{
  "root_cause": "A concise 1-2 sentence technical explanation of why the build failed.",
  "suggested_fix": "A concise 1-2 sentence explanation of the solution.",
  "terminal_command": "Single exact shell command or command chain to fix the problem",
  "can_auto_remediate": true,
  "patch_hint": "Brief description of file and change needed (e.g. package.json dependency pin)"
}}
"""

        payload = {
            "contents": [{
                "parts": [{"text": prompt}]
            }],
            "generationConfig": {
                "temperature": 0.2,
                "maxOutputTokens": 400,
                "responseMimeType": "application/json"
            }
        }

        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": api_key
        }

        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                f"{self.endpoint}?key={api_key}",
                json=payload,
                headers=headers
            )
            if resp.status_code == 200:
                data = resp.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                return json.loads(text)
            else:
                print(f"[GeminiDiagnosticEngine] HTTP {resp.status_code}: {resp.text}")
                return None

    def _heuristic_diagnosis(self, failure_label: str, log_snippet: str, features: Dict[str, Any]) -> Dict[str, Any]:
        """
        High-precision deterministic rule-based diagnosis when Gemini is offline or unkeyed.
        """
        log_lower = log_snippet.lower()
        label_lower = failure_label.lower()

        if "dependency" in label_lower or features.get("is_dependency_error"):
            if "eresolve" in log_lower or "peer react" in log_lower or "peer dep" in log_lower:
                return {
                    "root_cause": "Conflicting peer dependency versions detected in node_modules package resolution.",
                    "suggested_fix": "Bypass strict peer dependency resolution or align mismatched library version pins.",
                    "terminal_command": "npm install --legacy-peer-deps",
                    "can_auto_remediate": True,
                    "patch_hint": "Update npm ci in workflow to npm ci --legacy-peer-deps"
                }
            elif "requirements" in log_lower or "pip" in log_lower or "wheel" in log_lower:
                return {
                    "root_cause": "Python package build or version resolution failed during pip installation.",
                    "suggested_fix": "Ensure build headers are available or upgrade pip packaging tools.",
                    "terminal_command": "pip install --upgrade pip setuptools wheel && pip install -r requirements.txt",
                    "can_auto_remediate": True,
                    "patch_hint": "Update pip requirements in workflow step"
                }
            return {
                "root_cause": "A required external package or module could not be resolved from package registries.",
                "suggested_fix": "Verify that all declared dependencies exist and lockfiles are synchronized.",
                "terminal_command": "npm install || pip install -r requirements.txt",
                "can_auto_remediate": True,
                "patch_hint": "Verify package names and registry auth"
            }

        elif "timeout" in label_lower or features.get("is_timeout"):
            return {
                "root_cause": "The CI runner job exceeded its allocated execution time limit and was terminated.",
                "suggested_fix": "Increase workflow runner timeout limit or optimize long-running integration tests.",
                "terminal_command": "gh workflow run --ref main",
                "can_auto_remediate": True,
                "patch_hint": "Add 'timeout-minutes: 30' to .github/workflows job specification"
            }

        elif "assertion" in label_lower or features.get("is_assertion_failure"):
            return {
                "root_cause": "One or more unit or integration test assertions failed during the verification suite.",
                "suggested_fix": "Inspect the failing test case parameters and verify expected return values against regressions.",
                "terminal_command": "npm test || pytest -v",
                "can_auto_remediate": False,
                "patch_hint": "Inspect regression in latest commit diff"
            }

        elif "oom" in label_lower or features.get("exit_code") == "137":
            return {
                "root_cause": "Process was killed by the operating system kernel due to Out-Of-Memory (Exit Code 137).",
                "suggested_fix": "Increase the JavaScript heap size allocation or provision a higher memory runner tier.",
                "terminal_command": "export NODE_OPTIONS=\"--max-old-space-size=4096\"",
                "can_auto_remediate": True,
                "patch_hint": "Inject NODE_OPTIONS environment variable in workflow runner"
            }

        elif "syntax" in label_lower or "build" in label_lower:
            return {
                "root_cause": "A compilation, bundling, or linting syntax error halted the build process.",
                "suggested_fix": "Run the local linter or TypeScript type-checker to identify syntax inconsistencies.",
                "terminal_command": "npm run lint && npx tsc --noEmit",
                "can_auto_remediate": False,
                "patch_hint": "Fix reported line number errors in source code"
            }

        # Generic fallback
        return {
            "root_cause": "Unclassified abnormal execution failure identified in CI/CD pipeline.",
            "suggested_fix": "Review the exit code and stack trace markers to resolve execution environment mismatch.",
            "terminal_command": "git status && git diff",
            "can_auto_remediate": False,
            "patch_hint": "Review runner environment config"
        }

gemini_engine = GeminiDiagnosticEngine()
