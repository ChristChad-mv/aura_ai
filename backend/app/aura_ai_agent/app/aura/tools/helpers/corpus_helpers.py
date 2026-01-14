"""
Internal helper functions for RAG corpus management.
These functions are NOT exposed as tools to the agent.
They are used internally by the main document processing tool.
"""

import vertexai
from vertexai.preview import rag
from typing import Dict, Optional, Any, List
import logging
from ....config import (
    PROJECT_ID,
    LOCATION,
    RAG_DEFAULT_TOP_K,
)

# Initialize Vertex AI API
vertexai.init(project=PROJECT_ID, location=LOCATION)

logger = logging.getLogger(__name__)


def get_or_create_user_corpus(user_id: str) -> Dict[str, Any]:
    """
    Get or create a RAG corpus for a specific user.
    Corpus naming: f"user_{user_id}_documents"
    
    This function:
    1. Lists all corpora
    2. Checks if user corpus exists
    3. Creates it if it doesn't exist
    
    Args:
        user_id: The user ID
        
    Returns:
        Dictionary with:
        - status: "success" or "error"
        - corpus_name: Full resource name
        - corpus_id: Corpus ID
        - created: True if newly created, False if already existed
        - error_message: Only if error occurred
    """
    try:
        corpus_display_name = f"user_{user_id}_documents"
        
        # List all corpora to find if user corpus exists
        corpora = rag.list_corpora()
        
        for corpus in corpora:
            if corpus.display_name == corpus_display_name:
                corpus_id = corpus.name.split('/')[-1]
                logger.info(f"✅ Found existing corpus for user {user_id}: {corpus_id}")
                return {
                    "status": "success",
                    "corpus_name": corpus.name,
                    "corpus_id": corpus_id,
                    "display_name": corpus.display_name,
                    "created": False,
                    "message": f"Using existing corpus for user {user_id}"
                }
        
        # Corpus doesn't exist, create it
        logger.info(f"📝 Creating new corpus for user {user_id}")
        
        embedding_model_config = rag.EmbeddingModelConfig(
            publisher_model=f"publishers/google/models/text-embedding-004"
        )
        
        corpus = rag.create_corpus(
            display_name=corpus_display_name,
            description=f"Document corpus for user {user_id}",
            embedding_model_config=embedding_model_config,
        )
        
        corpus_id = corpus.name.split('/')[-1]
        logger.info(f"✅ Created new corpus: {corpus_id}")
        
        return {
            "status": "success",
            "corpus_name": corpus.name,
            "corpus_id": corpus_id,
            "display_name": corpus.display_name,
            "created": True,
            "message": f"Created new corpus for user {user_id}"
        }
        
    except Exception as e:
        logger.error(f"❌ Error in get_or_create_user_corpus: {str(e)}")
        return {
            "status": "error",
            "error_message": str(e),
            "message": f"Failed to get or create corpus: {str(e)}"
        }


def check_document_in_corpus(corpus_name: str, gcs_uri: str) -> Dict[str, Any]:
    """
    Check if a document already exists in the corpus.
    
    Args:
        corpus_name: Full corpus resource name
        gcs_uri: GCS URI of the document (e.g., gs://bucket/path/file.pdf)
        
    Returns:
        Dictionary with:
        - status: "success" or "error"
        - exists: True if document is in corpus
        - file_name: Resource name if exists
        - error_message: Only if error occurred
    """
    try:
        # List all files in the corpus
        files_response = rag.list_files(corpus_name=corpus_name)
        
        if hasattr(files_response, "rag_files"):
            for file in files_response.rag_files:
                # Check if this file matches our GCS URI
                if hasattr(file, "gcs_source") and file.gcs_source.uris:
                    if gcs_uri in file.gcs_source.uris:
                        logger.info(f"✅ Document already in corpus: {gcs_uri}")
                        return {
                            "status": "success",
                            "exists": True,
                            "file_name": file.name,
                            "message": f"Document already exists in corpus"
                        }
        
        logger.info(f"📄 Document not in corpus yet: {gcs_uri}")
        return {
            "status": "success",
            "exists": False,
            "message": f"Document not in corpus"
        }
        
    except Exception as e:
        logger.error(f"❌ Error checking document: {str(e)}")
        return {
            "status": "error",
            "exists": False,
            "error_message": str(e),
            "message": f"Failed to check document: {str(e)}"
        }


def upload_document_to_corpus(
    corpus_name: str,
    gcs_uri: str,
    display_name: Optional[str] = None
) -> Dict[str, Any]:
    """
    Upload a document from GCS to a RAG corpus.
    
    Args:
        corpus_name: Full corpus resource name
        gcs_uri: GCS URI of the document (e.g., gs://bucket/path/file.pdf)
        display_name: Optional display name for the file
        
    Returns:
        Dictionary with:
        - status: "success" or "error"
        - file_name: Resource name of uploaded file
        - gcs_uri: The GCS URI
        - error_message: Only if error occurred
    """
    try:
        logger.info(f"📤 Uploading document to corpus: {gcs_uri}")
        
        # Extract filename from URI if display_name not provided
        if not display_name:
            display_name = gcs_uri.split('/')[-1]
        
        # Upload the file using import_files
        response = rag.import_files(
            corpus_name=corpus_name,
            paths=[gcs_uri],
            chunk_size=512,  # Chunk size for text splitting
            chunk_overlap=100,  # Overlap between chunks
        )
        
        logger.info(f"✅ Document uploaded successfully: {display_name}")
        
        return {
            "status": "success",
            "gcs_uri": gcs_uri,
            "display_name": display_name,
            "message": f"Successfully uploaded document '{display_name}' to corpus"
        }
        
    except Exception as e:
        logger.error(f"❌ Error uploading document: {str(e)}")
        return {
            "status": "error",
            "gcs_uri": gcs_uri,
            "error_message": str(e),
            "message": f"Failed to upload document: {str(e)}"
        }


def query_corpus(
    corpus_name: str,
    query: str,
    top_k: Optional[int] = None
) -> Dict[str, Any]:
    """
    Query a RAG corpus with a question.
    
    Args:
        corpus_name: Full corpus resource name
        query: The question to ask
        top_k: Number of top results to return (default from config)
        
    Returns:
        Dictionary with:
        - status: "success" or "error"
        - answer: The generated answer
        - contexts: List of relevant context chunks
        - error_message: Only if error occurred
    """
    try:
        if top_k is None:
            top_k = RAG_DEFAULT_TOP_K
        
        logger.info(f"🔍 Querying corpus with: {query[:100]}...")
        
        # Retrieve relevant contexts
        response = rag.retrieval_query(
            rag_resources=[
                rag.RagResource(
                    rag_corpus=corpus_name,
                )
            ],
            text=query,
            similarity_top_k=top_k,
        )
        
        # Extract contexts
        contexts = []
        if hasattr(response, "contexts"):
            for ctx in response.contexts.contexts:
                contexts.append({
                    "text": ctx.text if hasattr(ctx, "text") else "",
                    "distance": ctx.distance if hasattr(ctx, "distance") else None,
                    "source": ctx.source_uri if hasattr(ctx, "source_uri") else None,
                })
        
        logger.info(f"✅ Query successful, found {len(contexts)} contexts")
        
        return {
            "status": "success",
            "query": query,
            "contexts": contexts,
            "contexts_count": len(contexts),
            "message": f"Query successful, found {len(contexts)} relevant contexts"
        }
        
    except Exception as e:
        logger.error(f"❌ Error querying corpus: {str(e)}")
        return {
            "status": "error",
            "query": query,
            "error_message": str(e),
            "message": f"Failed to query corpus: {str(e)}"
        }
