"""
ingest.py - 사내 코드를 ChromaDB에 인덱싱

사용법:
  python ingest.py                        # config.py의 경로 사용
  python ingest.py "C:/your/code/path"   # 경로 직접 지정
"""

import os
import sys
from pathlib import Path

from langchain_community.document_loaders import DirectoryLoader, TextLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma

from config import CODEBASE_PATHS, CHROMA_DB_PATH, EMBEDDING_MODEL, FILE_EXTENSIONS

def ingest(paths: list[str] = CODEBASE_PATHS):
    print("=" * 50)
    print("📂 사내 코드 인덱싱 시작")
    print("=" * 50)

    all_docs = []

    for base_path in paths:
        if not os.path.exists(base_path):
            print(f"⚠️  경로 없음, 건너뜀: {base_path}")
            continue

        for ext in FILE_EXTENSIONS:
            try:
                loader = DirectoryLoader(
                    base_path,
                    glob=ext,
                    loader_cls=TextLoader,
                    loader_kwargs={"encoding": "utf-8", "autodetect_encoding": True},
                    silent_errors=True,
                )
                docs = loader.load()
                all_docs.extend(docs)
                if docs:
                    print(f"  ✅ {base_path} ({ext}): {len(docs)}개 파일")
            except Exception as e:
                print(f"  ⚠️  로드 실패 {base_path} ({ext}): {e}")

    if not all_docs:
        print("\n❌ 로드된 파일이 없습니다. CODEBASE_PATHS를 확인하세요.")
        return

    print(f"\n📄 총 {len(all_docs)}개 파일 로드됨")

    # 청크 분할
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        separators=["\n\n", "\n", " ", ""],
    )
    chunks = splitter.split_documents(all_docs)
    print(f"✂️  {len(chunks)}개 청크로 분할됨")

    # 임베딩 모델 로드
    print(f"\n🔄 임베딩 모델 로드 중: {EMBEDDING_MODEL}")
    embeddings = HuggingFaceEmbeddings(
        model_name=EMBEDDING_MODEL,
        model_kwargs={"device": "cpu"},
    )

    # ChromaDB에 저장
    print(f"💾 ChromaDB 저장 중: {CHROMA_DB_PATH}")
    vectordb = Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        persist_directory=CHROMA_DB_PATH,
        collection_name="codebase",
    )
    vectordb.persist()

    print("\n" + "=" * 50)
    print(f"✅ 인덱싱 완료!")
    print(f"   파일: {len(all_docs)}개 | 청크: {len(chunks)}개")
    print(f"   저장 위치: {CHROMA_DB_PATH}")
    print("=" * 50)

if __name__ == "__main__":
    paths = sys.argv[1:] if len(sys.argv) > 1 else CODEBASE_PATHS
    ingest(paths)
