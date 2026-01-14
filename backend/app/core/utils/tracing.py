"""Cloud Trace utilities."""

from opentelemetry.sdk.trace.export import SpanExporter
from opentelemetry.sdk.trace import ReadableSpan
from google.cloud import logging


class CloudTraceLoggingSpanExporter(SpanExporter):
    """Export spans to Google Cloud Trace via Cloud Logging."""

    def __init__(self, project_id: str, service_name: str):
        self.project_id = project_id
        self.service_name = service_name
        self.client = logging.Client(project=project_id)
        self.logger = self.client.logger(f"{service_name}-traces")

    def export(self, spans: list[ReadableSpan]) -> None:
        """Export spans to Cloud Logging."""
        for span in spans:
            # Create trace entry
            trace_id = span.get_span_context().trace_id
            span_id = span.get_span_context().span_id

            # Format for Cloud Trace
            trace = f"projects/{self.project_id}/traces/{format(trace_id, '032x')}"
            
            # Log entry with trace and span info
            self.logger.log_struct(
                {
                    "message": span.name,
                    "severity": "INFO",
                    "span_id": format(span_id, "016x"),
                    "trace": trace,
                    "attributes": span.attributes,
                },
                trace=trace,
            )

    def force_flush(self, timeout_millis: int = 30000) -> bool:
        """Force flush of spans."""
        return True

    def shutdown(self) -> None:
        """Shutdown the exporter."""
        pass