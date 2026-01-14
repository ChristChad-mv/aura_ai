"""
Intelligent Document Processing Tool for RAG.

This tool automatically:
1. Gets or creates user corpus
2. Checks if document is already in corpus
3. Uploads document if needed
4. Queries the document with the user's question

The agent (LLM) is responsible for:
- Detecting GCS paths in the user's message (pattern: gs://bucket/path/file.pdf)
- Extracting the user's question
- Calling this tool with both parameters

The tool handles all the RAG pipeline automatically!
"""

from typing import Dict, Any
from google.adk.tools import ToolContext
import logging

from .helpers.corpus_helpers import (
    get_or_create_user_corpus,
    check_document_in_corpus,
    upload_document_to_corpus,
    query_corpus
)

logger = logging.getLogger(__name__)


def process_and_query_document(
    tool_context: ToolContext,
    gcs_path: str,
    question: str
) -> Dict[str, Any]:
    """
    Intelligent document processing and querying tool.
    
    This tool handles the complete pipeline automatically:
    1. Gets or creates a corpus for the user
    2. Checks if document is already uploaded
    3. Uploads document if needed
    4. Queries the document with RAG
    5. Returns the answer with context
    
    Args:
        tool_context: ADK tool context (contains user_id in state)
        gcs_path: GCS path of the document (e.g., gs://bucket/user_123/file.pdf)
        question: The question to ask about the document
        
    Returns:
        Dictionary with:
        - status: "success" or "error"
        - answer: The generated answer (contexts combined)
        - contexts: List of relevant text chunks
        - document_info: Info about the processed document
        - error_message: Only if error occurred
    """
    try:
        # Get user_id from tool context
        user_id = tool_context.state.get('user_id')
        if not user_id:
            return {
                "status": "error",
                "error_message": "User ID not found in context",
                "message": "Cannot process document without user identification"
            }
        
        logger.info(f"🚀 Starting document processing for user {user_id}")
        logger.info(f"📄 Document: {gcs_path}")
        logger.info(f"❓ Question: {question[:100]}...")
        
        # Step 1: Get or create user corpus
        logger.info("📦 Step 1: Getting or creating user corpus...")
        corpus_result = get_or_create_user_corpus(user_id)
        
        if corpus_result["status"] != "success":
            return {
                "status": "error",
                "error_message": corpus_result.get("error_message", "Failed to get corpus"),
                "message": f"Failed to create/get corpus for user {user_id}"
            }
        
        corpus_name = corpus_result["corpus_name"]
        corpus_created = corpus_result.get("created", False)
        
        logger.info(f"✅ Corpus ready: {corpus_name} (created: {corpus_created})")
        
        # Step 2: Check if document is already in corpus
        logger.info("🔍 Step 2: Checking if document is already in corpus...")
        check_result = check_document_in_corpus(corpus_name, gcs_path)
        
        document_exists = check_result.get("exists", False)
        
        # Step 3: Upload document if needed
        if not document_exists:
            logger.info("📤 Step 3: Uploading document to corpus...")
            upload_result = upload_document_to_corpus(corpus_name, gcs_path)
            
            if upload_result["status"] != "success":
                return {
                    "status": "error",
                    "error_message": upload_result.get("error_message", "Failed to upload"),
                    "message": f"Failed to upload document to corpus"
                }
            
            logger.info(f"✅ Document uploaded successfully")
        else:
            logger.info(f"✅ Document already in corpus, skipping upload")
        
        # Step 4: Query the corpus with the question
        logger.info("🔍 Step 4: Querying document with RAG...")
        query_result = query_corpus(corpus_name, question)
        
        if query_result["status"] != "success":
            return {
                "status": "error",
                "error_message": query_result.get("error_message", "Failed to query"),
                "message": f"Failed to query document"
            }
        
        contexts = query_result.get("contexts", [])
        
        # Step 5: Format the response
        logger.info(f"✅ Query complete! Found {len(contexts)} relevant contexts")
        
        # Combine contexts into a coherent answer
        if contexts:
            # Take the most relevant contexts
            answer_parts = []
            for i, ctx in enumerate(contexts[:3]):  # Top 3 most relevant
                text = ctx.get("text", "")
                if text:
                    answer_parts.append(text)
            
            combined_answer = "\n\n".join(answer_parts)
        else:
            combined_answer = "No relevant information found in the document."
        
        return {
            "status": "success",
            "answer": combined_answer,
            "contexts": contexts,
            "contexts_count": len(contexts),
            "document_info": {
                "gcs_path": gcs_path,
                "corpus_name": corpus_name,
                "corpus_created": corpus_created,
                "document_uploaded": not document_exists,
            },
            "message": f"Successfully processed document and found {len(contexts)} relevant contexts"
        }
        
    except Exception as e:
        logger.error(f"❌ Unexpected error in process_and_query_document: {str(e)}")
        return {
            "status": "error",
            "error_message": str(e),
            "message": f"An unexpected error occurred while processing the document"
        }
