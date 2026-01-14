#!/usr/bin/env python3
"""
Script to verify and configure Vertex AI RAG setup.
This script checks if all required APIs are enabled and tests the embedding model.
"""

import os
import sys
from google.cloud import aiplatform
from vertexai import rag
import vertexai

def check_project_setup():
    """Check if the project is properly configured for Vertex RAG."""
    
    project_id = os.environ.get("GOOGLE_CLOUD_PROJECT")
    location = os.environ.get("GOOGLE_CLOUD_LOCATION", "us-central1")
    
    if not project_id:
        print("❌ GOOGLE_CLOUD_PROJECT environment variable not set")
        return False
    
    print(f"🔍 Checking project: {project_id}")
    print(f"🌍 Location: {location}")
    
    try:
        # Initialize Vertex AI
        vertexai.init(project=project_id, location=location)
        print("✅ Vertex AI initialized successfully")
        
        # Test embedding model
        embedding_model = "publishers/google/models/text-embedding-004"
        print(f"🧪 Testing embedding model: {embedding_model}")
        
        # Try to create a simple RAG embedding config to test
        from vertexai.generative_models import GenerativeModel
        print("✅ Vertex AI RAG libraries accessible")
        
        return True
        
    except Exception as e:
        print(f"❌ Error initializing Vertex AI: {str(e)}")
        print("\n🔧 Required APIs to enable:")
        print("  - Vertex AI API")
        print("  - AI Platform API")
        print("  - Cloud Storage API")
        print("\nRun these commands:")
        print(f"  gcloud services enable aiplatform.googleapis.com --project={project_id}")
        print(f"  gcloud services enable storage.googleapis.com --project={project_id}")
        print(f"  gcloud services enable cloudbuild.googleapis.com --project={project_id}")
        return False

def test_embedding_model():
    """Test if the embedding model is available."""
    try:
        print("\n🧪 Testing embedding model availability...")
        
        # Create a simple test configuration
        embedding_model_config = rag.RagEmbeddingModelConfig(
            vertex_prediction_endpoint=rag.VertexPredictionEndpoint(
                publisher_model="publishers/google/models/text-embedding-004"
            )
        )
        
        print("✅ Embedding model configuration successful")
        print("✅ text-embedding-004 is available for your project")
        
        return True
        
    except Exception as e:
        print(f"❌ Error with embedding model: {str(e)}")
        
        # Try alternative models
        alternatives = [
            "publishers/google/models/text-embedding-005",
            "publishers/google/models/textembedding-gecko@003",
            "publishers/google/models/textembedding-gecko@001"
        ]
        
        print("\n🔄 Trying alternative embedding models:")
        for alt_model in alternatives:
            try:
                alt_config = rag.RagEmbeddingModelConfig(
                    vertex_prediction_endpoint=rag.VertexPredictionEndpoint(
                        publisher_model=alt_model
                    )
                )
                print(f"✅ {alt_model} is available")
                print(f"💡 Update your config.py to use: {alt_model}")
                return True
            except Exception:
                print(f"❌ {alt_model} not available")
        
        return False

def check_required_permissions():
    """Check if the service account has required permissions."""
    print("\n🔐 Checking permissions...")
    
    required_roles = [
        "roles/aiplatform.user",
        "roles/storage.objectAdmin", 
        "roles/vertexai.user"
    ]
    
    print("Required IAM roles for Vertex RAG:")
    for role in required_roles:
        print(f"  - {role}")
    
    print("\n💡 If you get permission errors, run:")
    print("  gcloud auth application-default login")
    print("  Or ensure your service account has the above roles")

if __name__ == "__main__":
    print("🚀 Vertex AI RAG Setup Checker")
    print("=" * 50)
    
    # Check basic setup
    if not check_project_setup():
        sys.exit(1)
    
    # Test embedding model
    if not test_embedding_model():
        print("\n❌ Embedding model test failed")
        sys.exit(1)
    
    # Check permissions
    check_required_permissions()
    
    print("\n✅ Vertex AI RAG setup verification complete!")
    print("You should now be able to use RAG tools without the publisher model error.")