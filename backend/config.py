"""
config.py - 경로 및 설정

팀원마다 CODEBASE_PATHS만 수정하면 됩니다.
또는 .env 파일에서 CODEBASE_PATHS 환경변수로 지정 가능합니다.
"""

import os
from dotenv import load_dotenv

load_dotenv()

# ── 사내 코드 경로 ─────────────────────────────────────
# 환경변수에서 읽거나, 아래에 직접 경로 입력
_env_paths = os.getenv("CODEBASE_PATHS", "")
CODEBASE_PATHS: list[str] = (
    [p.strip() for p in _env_paths.split(",") if p.strip()]
    if _env_paths
    else [
        # 여기에 사내 코드 경로 추가
        # 예: "C:/Users/Yerim/Desktop/company-projects",
        # 예: "D:/src/frontend-apps",
        "./sample_code",   # 테스트용 샘플 폴더
    ]
)

# ── 인덱싱할 파일 확장자 ───────────────────────────────
FILE_EXTENSIONS = [
    "**/*.js",
    "**/*.ts",
    "**/*.tsx",
    "**/*.jsx",
    "**/*.py",
    "**/*.css",
]

# ── ChromaDB 저장 경로 ────────────────────────────────
CHROMA_DB_PATH = "./chroma_db"

# ── 임베딩 모델 ───────────────────────────────────────
# 인터넷 환경: "sentence-transformers/all-MiniLM-L6-v2" (자동 다운로드)
# 폐쇄망 환경: 로컬 경로로 변경 "./models/all-MiniLM-L6-v2"
EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

# ── OpenAI 설정 ───────────────────────────────────────
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")

# ── RAG 검색 설정 ─────────────────────────────────────
RAG_TOP_K = 5   # 검색할 청크 수
