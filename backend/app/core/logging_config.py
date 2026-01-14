"""
Logging configuration for Aura AI Backend
Configures proper logging for development and production environments
"""
import logging
import sys
from typing import Any
from app.core.config import settings

# Define log format
LOG_FORMAT = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
DATE_FORMAT = "%Y-%m-%d %H:%M:%S"

def setup_logging() -> None:
    """
    Configure logging based on environment
    - Development: Console output with DEBUG level
    - Production: Structured logging with INFO level for Cloud Logging
    """
    
    # Determine log level based on environment
    # TEMPORARILY DISABLED - Set to CRITICAL to disable all logs
    log_level = logging.CRITICAL
    # if settings.DEBUG or settings.ENVIRONMENT == "development":
    #     log_level = logging.DEBUG
    # else:
    #     log_level = logging.INFO
    
    # Configure root logger
    root_logger = logging.getLogger()
    root_logger.setLevel(log_level)
    
    # Remove existing handlers to avoid duplicates
    root_logger.handlers.clear()
    
    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(log_level)
    
    # Format for console
    if settings.ENVIRONMENT == "production":
        # Structured JSON logging for production (Cloud Logging compatible)
        try:
            import json
            
            class JsonFormatter(logging.Formatter):
                def format(self, record: logging.LogRecord) -> str:
                    log_data = {
                        "timestamp": self.formatTime(record, self.datefmt),
                        "severity": record.levelname,
                        "logger": record.name,
                        "message": record.getMessage(),
                        "module": record.module,
                        "function": record.funcName,
                        "line": record.lineno,
                    }
                    
                    # Add exception info if present
                    if record.exc_info:
                        log_data["exception"] = self.formatException(record.exc_info)
                    
                    # Add extra fields
                    if hasattr(record, "extra"):
                        log_data.update(record.extra)
                    
                    return json.dumps(log_data)
            
            formatter = JsonFormatter(datefmt=DATE_FORMAT)
        except ImportError:
            # Fallback to simple format if json not available
            formatter = logging.Formatter(LOG_FORMAT, datefmt=DATE_FORMAT)
    else:
        # Human-readable format for development
        formatter = logging.Formatter(
            "%(asctime)s | %(levelname)-8s | %(name)-25s | %(message)s",
            datefmt=DATE_FORMAT
        )
    
    console_handler.setFormatter(formatter)
    root_logger.addHandler(console_handler)
    
    # Disable all logs from all libraries
    logging.getLogger("urllib3").setLevel(logging.CRITICAL)
    logging.getLogger("httpx").setLevel(logging.CRITICAL)
    logging.getLogger("asyncio").setLevel(logging.CRITICAL)
    logging.getLogger("google").setLevel(logging.CRITICAL)
    logging.getLogger("googleapiclient").setLevel(logging.CRITICAL)
    logging.getLogger("google_adk").setLevel(logging.CRITICAL)
    logging.getLogger("websockets").setLevel(logging.CRITICAL)
    logging.getLogger("websockets.client").setLevel(logging.CRITICAL)
    logging.getLogger("uvicorn").setLevel(logging.CRITICAL)
    logging.getLogger("uvicorn.access").setLevel(logging.CRITICAL)
    
    # Startup message disabled
    # logger = logging.getLogger(__name__)
    # logger.info(
    #     f"Logging configured - Environment: {settings.ENVIRONMENT}, "
    #     f"Level: {logging.getLevelName(log_level)}"
    # )


def get_logger(name: str) -> logging.Logger:
    """
    Get a logger instance with the given name
    
    Args:
        name: Logger name (usually __name__ from the calling module)
    
    Returns:
        Configured logger instance
    """
    return logging.getLogger(name)


# Configure logging on import if not already configured
if not logging.getLogger().handlers:
    setup_logging()
