"""
Security module for Aura AI.

This module provides security-related functionality for the Aura AI application,
including service validation for tools based on user's connected services.
"""

import logging
from typing import Dict, Any, Optional, List
from google.adk.tools.base_tool import BaseTool
from google.adk.tools.tool_context import ToolContext

from app.db.supabase_client import get_supabase_client

# Configure logger
logger = logging.getLogger(__name__)

# Mapping of tools to their required services
TOOL_SERVICE_MAP = {
    # Calendar tools
    "create_event": "google_calendar",
    "list_events": "google_calendar",
    "edit_event": "google_calendar", 
    "delete_event": "google_calendar",
    
    # Email tools
    "send_email": "gmail",
    "list_emails": "gmail",
    "read_email": "gmail",
    "search_emails": "gmail",
    "message_operations": "gmail",
    
    # Notion tools
    "create_page": "notion",
    "search_pages": "notion",
    "update_page": "notion",
    
    # Spotify tools
    "play_track": "spotify",
    "pause_playback": "spotify",
    "create_playlist": "spotify",
    "search_music": "spotify",
    
    # Weather tools
    "get_weather": "openweather",
    
    # Default tools that don't require service connection
    "get_current_time": None,
    "search_web": None,
    "calculator": None
}


class ServiceValidator:
    """
    Validates if a user has connected the required service for a tool.
    
    This class is responsible for checking if a user has connected the required
    service before allowing a tool to execute. It retrieves the user's connected
    services from Supabase and checks if the required service is connected.
    """
    
    def __init__(self):
        """Initialize the ServiceValidator."""
        self._user_services_cache = {}  # Cache of user services to reduce Supabase calls
        
    async def get_user_connected_services(self, user_id: str) -> List[str]:
        """
        Retrieves the list of services a user has connected.
        
        Args:
            user_id: The ID of the user to check.
            
        Returns:
            A list of service IDs the user has connected.
        """
        # Check cache first
        if user_id in self._user_services_cache:
            logger.debug(f"Using cached services for user {user_id}")
            return self._user_services_cache[user_id]
        
        try:
            # Get Supabase client
            supabase = get_supabase_client()
            
            # Query for active integrations for this user
            response = supabase.table("integrations") \
                .select("service_id") \
                .eq("user_id", user_id) \
                .eq("is_active", True) \
                .execute()
                
            if hasattr(response, 'data'):
                # Extract service IDs from response
                services = [item['service_id'] for item in response.data]
                
                # Update cache
                self._user_services_cache[user_id] = services
                
                logger.info(f"User {user_id} has connected services: {services}")
                return services
            else:
                logger.warning(f"Failed to retrieve services for user {user_id}: {response}")
                return []
                
        except Exception as e:
            logger.error(f"Error retrieving connected services for user {user_id}: {str(e)}")
            return []
    
    def clear_cache(self, user_id: Optional[str] = None):
        """
        Clear the user services cache.
        
        Args:
            user_id: If provided, only clears the cache for this user.
                    If None, clears the entire cache.
        """
        if user_id:
            if user_id in self._user_services_cache:
                del self._user_services_cache[user_id]
                logger.debug(f"Cleared services cache for user {user_id}")
        else:
            self._user_services_cache = {}
            logger.debug("Cleared entire services cache")
    
    async def validate_tool_service_access(
        self, 
        tool: BaseTool, 
        args: Dict[str, Any], 
        tool_context: ToolContext
    ) -> Optional[Dict]:
        """
        Validates if a user has access to the service required by a tool.
        
        This function is designed to be used as a before_tool_callback with
        Google ADK. It checks if the user has connected the required service
        for the tool they're trying to use.
        
        Args:
            tool: The tool being called.
            args: The arguments for the tool.
            tool_context: The tool context from ADK.
            
        Returns:
            None if the user has access (allowing tool execution to proceed).
            A dict with an error message if access is denied (skipping tool execution).
        """
        tool_name = tool.name
        agent_name = tool_context.agent_name
        
        # Get the user ID from the tool context
        user_id = tool_context.session.user_id if tool_context.session else None
        
        logger.info(f"Validating service access for tool '{tool_name}' by user '{user_id}' in agent '{agent_name}'")
        
        # Check if this tool requires a service connection
        required_service = TOOL_SERVICE_MAP.get(tool_name)
        
        # If the tool doesn't require any service, allow execution
        if required_service is None:
            logger.debug(f"Tool '{tool_name}' doesn't require service connection. Allowing execution.")
            return None
            
        # If no user ID is available, deny execution
        if not user_id:
            logger.warning(f"No user ID available for tool '{tool_name}'. Denying execution.")
            return {
                "error": "User identification required",
                "message": "I need to know who you are before I can perform this action."
            }
            
        # Get user's connected services
        user_services = await self.get_user_connected_services(user_id)
        
        # Check if user has connected the required service
        if required_service in user_services:
            logger.info(f"User '{user_id}' has connected required service '{required_service}'. Allowing execution of tool '{tool_name}'.")
            return None
        else:
            logger.info(f"User '{user_id}' has not connected required service '{required_service}'. Denying execution of tool '{tool_name}'.")
            
            # Create a friendly message for the user
            service_display_names = {
                "google_calendar": "Google Calendar",
                "gmail": "Gmail",
                "notion": "Notion",
                "spotify": "Spotify",
                "openweather": "Weather Service",
                "google_drive": "Google Drive",
                "microsoft_calendar": "Microsoft Calendar",
                "outlook": "Microsoft Outlook"
            }
            
            service_name = service_display_names.get(required_service, required_service)
            
            return {
                "error": "Service not connected",
                "service_id": required_service,
                "message": f"To use this feature, you need to connect your {service_name} account. Would you like me to help you set that up?"
            }


# Create a singleton instance
service_validator = ServiceValidator()


async def before_tool_callback(
    tool: BaseTool, 
    args: Dict[str, Any], 
    tool_context: ToolContext
) -> Optional[Dict]:
    """
    Callback function to be registered with ADK agents for tool validation.
    
    This checks if the user has connected the required service before allowing
    a tool to execute.
    
    Args:
        tool: The tool being called.
        args: The arguments for the tool.
        tool_context: The tool context from ADK.
        
    Returns:
        None if the tool should proceed with execution.
        A dict with a message if the tool execution should be skipped.
    """
    return await service_validator.validate_tool_service_access(tool, args, tool_context)