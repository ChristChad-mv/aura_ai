"""
Agent Engine App - Deploy Aura AI agent to Google Cloud

This file contains the logic to deploy the Aura AI agent to Vertex AI Agent Engine.
"""

import copy
import datetime
import json
import os
from pathlib import Path
from typing import Any

import vertexai
from google.adk.artifacts import GcsArtifactService
from google.cloud import logging as google_cloud_logging
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider, export
from vertexai import agent_engines
from vertexai.preview.reasoning_engines import AdkApp

from app.aura_ai_agent.app.aura.agent import root_agent
from app.aura_agent.config import config
from app.core.utils.gcs import create_bucket_if_not_exists
from app.core.utils.tracing import CloudTraceLoggingSpanExporter
from app.core.utils.typing import Feedback


class AuraEngineApp(AdkApp):
    """
    ADK Application wrapper for Agent Engine deployment.
    This class extends the base ADK app with logging, tracing, and feedback capabilities.
    """

    def set_up(self) -> None:
        """Set up logging and tracing for the agent engine app."""
        super().set_up()
        logging_client = google_cloud_logging.Client()
        self.logger = logging_client.logger(__name__)
        provider = TracerProvider()
        processor = export.BatchSpanProcessor(
            CloudTraceLoggingSpanExporter(
                project_id=os.environ.get("GOOGLE_CLOUD_PROJECT"),
                service_name=f"{config.agent_name}-service",
            )
        )
        provider.add_span_processor(processor)
        trace.set_tracer_provider(provider)
        self.enable_tracing = True

    def register_feedback(self, feedback: dict[str, Any]) -> None:
        """Collect and log feedback from users."""
        feedback_obj = Feedback.model_validate(feedback)
        self.logger.log_struct(feedback_obj.model_dump(), severity="INFO")

    def register_operations(self) -> dict[str, list[str]]:
        """Register available operations for the agent."""
        operations = super().register_operations()
        operations[""] = operations[""] + ["register_feedback"]
        return operations

    def clone(self) -> "AuraEngineApp":
        """Create a copy of this application."""
        template_attributes = self._tmpl_attrs

        return self.__class__(
            agent=copy.deepcopy(template_attributes["agent"]),
            enable_tracing=bool(template_attributes.get("enable_tracing", False)),
            session_service_builder=template_attributes.get("session_service_builder"),
            artifact_service_builder=template_attributes.get("artifact_service_builder"),
            env_vars=template_attributes.get("env_vars"),
        )


def deploy_agent_engine_app() -> agent_engines.AgentEngine:
    """
    Deploy the Aura AI agent to Vertex AI Agent Engine.

    This function:
    1. Gets deployment configuration from environment variables
    2. Creates required Google Cloud Storage buckets
    3. Deploys the agent to Agent Engine
    4. Saves deployment metadata to logs/deployment_metadata.json

    Returns:
        The deployed agent engine instance
    """
    print("🚀 Starting Agent Engine deployment...")

    # Get environment variables
    project_id = os.environ.get("GOOGLE_CLOUD_PROJECT")
    location = os.environ.get("GOOGLE_CLOUD_LOCATION", "us-central1")
    staging_bucket = os.environ.get("GOOGLE_CLOUD_STAGING_BUCKET")
    requirements_file = os.environ.get("REQUIREMENTS_FILE", "requirements.txt")

    if not project_id or not staging_bucket:
        raise ValueError(
            "❌ Missing required environment variables!\n"
            "Please set GOOGLE_CLOUD_PROJECT and GOOGLE_CLOUD_STAGING_BUCKET in .env"
        )

    print(f"📋 Deploying agent: {config.agent_name}")
    print(f"📋 Project: {project_id}")
    print(f"📋 Location: {location}")
    print(f"📋 Staging bucket: {staging_bucket}")

    # Set up environment variables for the deployed agent
    env_vars = {
        "NUM_WORKERS": "1",
        "GOOGLE_CLOUD_PROJECT": project_id,
        "GOOGLE_CLOUD_LOCATION": location,
        "GOOGLE_GENAI_USE_VERTEXAI": "True",
    }

    # Create artifacts bucket
    artifacts_bucket_name = f"{project_id}-{config.agent_name}-logs-data"
    print(f"📦 Creating artifacts bucket: {artifacts_bucket_name}")

    create_bucket_if_not_exists(
        bucket_name=artifacts_bucket_name,
        project=project_id,
        location=location,
    )

    # Initialize Vertex AI for deployment
    vertexai.init(
        project=project_id,
        location=location,
        staging_bucket=f"gs://{staging_bucket}",
    )

    # Read requirements file
    with open(requirements_file) as f:
        requirements = f.read().strip().split("\n")

    # Create the agent engine app
    agent_engine = AuraEngineApp(
        agent=root_agent,
        artifact_service_builder=lambda: GcsArtifactService(
            bucket_name=artifacts_bucket_name
        ),
    )

    # Configure the agent for deployment
    agent_config = {
        "agent_engine": agent_engine,
        "display_name": config.agent_name,
        "description": "An advanced AI companion focused on meaningful conversations and task assistance",
        "extra_packages": ["./app"],
        "env_vars": env_vars,
        "requirements": requirements,
    }

    # Deploy or update the agent
    existing_agents = list(
        agent_engines.list(filter=f"display_name={config.agent_name}")
    )

    if existing_agents:
        print(f"🔄 Updating existing agent: {config.agent_name}")
        remote_agent = existing_agents[0].update(**agent_config)
    else:
        print(f"🆕 Creating new agent: {config.agent_name}")
        remote_agent = agent_engines.create(**agent_config)

    # Save deployment metadata
    metadata = {
        "remote_agent_engine_id": remote_agent.resource_name,
        "deployment_timestamp": datetime.datetime.now().isoformat(),
        "agent_name": config.agent_name,
        "project": project_id,
        "location": location,
    }

    logs_dir = Path("logs")
    logs_dir.mkdir(exist_ok=True)
    metadata_file = logs_dir / "deployment_metadata.json"

    with open(metadata_file, "w") as f:
        json.dump(metadata, f, indent=2)

    print("✅ Agent deployed successfully!")
    print(f"📄 Deployment metadata saved to: {metadata_file}")
    print(f"🆔 Agent Engine ID: {remote_agent.resource_name}")

    return remote_agent


if __name__ == "__main__":
    print(
        """
    ╔═══════════════════════════════════════════════════════════╗
    ║                                                           ║
    ║   🤖 DEPLOYING AURA AI TO VERTEX AI AGENT ENGINE 🤖       ║
    ║                                                           ║
    ╚═══════════════════════════════════════════════════════════╝
    """
    )

    deploy_agent_engine_app()