"""
rag.py - ChromaDB에서 관련 코드 청크 검색
"""

import os
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from config import CHROMA_DB_PATH, EMBEDDING_MODEL, RAG_TOP_K

_vectordb = None
_embeddings = None

def _get_vectordb():
    """벡터DB 싱글톤 - 처음 호출 시 로드"""
    global _vectordb, _embeddings

    if not os.path.exists(CHROMA_DB_PATH):
        return None

    if _vectordb is None:
        print("🔄 ChromaDB 로드 중...")
        _embeddings = HuggingFaceEmbeddings(
            model_name=EMBEDDING_MODEL,
            model_kwargs={"device": "cpu"},
        )
        _vectordb = Chroma(
            persist_directory=CHROMA_DB_PATH,
            embedding_function=_embeddings,
            collection_name="codebase",
        )
        count = _vectordb._collection.count()
        print(f"✅ ChromaDB 로드 완료: {count}개 청크")

    return _vectordb

def search_codebase(query: str, top_k: int = RAG_TOP_K) -> list[dict]:
    """
    질문과 유사한 코드 청크를 반환합니다.
    Returns: [{"content": str, "source": str, "score": float}]
    """
    db = _get_vectordb()
    if db is None:
        return []

    try:
        results = db.similarity_search_with_score(query, k=top_k)
        return [
            {
                "content": doc.page_content,
                "source":  doc.metadata.get("source", "unknown"),
                "score":   round(float(score), 4),
            }
            for doc, score in results
        ]
    except Exception as e:
        print(f"⚠️ RAG 검색 오류: {e}")
        return []

def build_rag_context(query: str) -> str:
    """
    검색 결과를 시스템 메시지에 붙일 컨텍스트 문자열로 변환
    """
    chunks = search_codebase(query)
    if not chunks:
        return ""

    lines = ["다음은 사내 코드베이스에서 검색된 관련 코드 조각입니다:\n"]
    for i, chunk in enumerate(chunks, 1):
        source = os.path.basename(chunk["source"])
        lines.append(f"--- [{i}] {source} ---")
        lines.append(chunk["content"])
        lines.append("")

    return "\n".join(lines)

def is_rag_ready() -> bool:
    """ChromaDB가 준비되어 있는지 확인"""
    return os.path.exists(CHROMA_DB_PATH)
