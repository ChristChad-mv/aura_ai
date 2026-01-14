"""
Callbacks for the Aura agent.
"""

from typing import Optional
from google.adk.agents.callback_context import CallbackContext
from google.genai import types
from app.services.agent_data_service import AgentDataService


async def before_agent_callback(callback_context: CallbackContext) -> Optional[types.Content]:
    """
    Callback executed before the agent starts processing a request.
    
    This callback loads user-specific credentials and data from the database
    (Supabase) and stores them in the session state for use by tools.
    
    Args:
        callback_context: The callback context containing session state and metadata.
        
    Returns:
        None to allow the agent to proceed normally.
    """
    agent_name = callback_context.agent_name
    invocation_id = callback_context.invocation_id
    
    print(f"Inv : ({invocation_id})")
    # Extract user_id from session state (set by ADK service)
    user_id = callback_context.state.get("user_id")
    
    if not user_id:
        print(f"[Before Agent Callback] ❌ No user_id found in session state")
        return None
    
    try:
        # Load user complete context from database
        agent_data_service = AgentDataService()
        user_context = await agent_data_service.get_user_complete_context(user_id)
        
        # Transform integrations to the format expected by tools
        user_credentials = {}
        integrations = user_context.get('integrations', [])
        
        for integration in integrations:
            service_id = integration.get('service_id')
            if not service_id or not integration.get('is_active'):
                continue
                
            # Map service_id to the expected key format
            service_key = service_id  # gmail, google_calendar, etc.
            
            user_credentials[service_key] = {
                "access_token": integration.get('access_token'),
                "refresh_token": integration.get('refresh_token'),
                "scopes": integration.get('scopes', []),
                "token_expires_at": integration.get('token_expires_at')
            }
        
        # Store user context and extract connected services from integrations
        callback_context.state["user_context"] = user_context
        
        # Extract and store user_info for easy access by the agent
        callback_context.state["user_info"] = user_context.get('user_info', {})
        
        # Extract and store knowledge_base for personalization
        callback_context.state["knowledge_base"] = user_context.get('knowledge_base', {})
        
        # Extract list of active service_ids for the connected_services check in agent
        connected_services = [
            integration.get('service_id') 
            for integration in integrations 
            if integration.get('is_active') and integration.get('service_id')
        ]
        callback_context.state["connected_services"] = connected_services
        
    except Exception as e:
        # Fallback to empty credentials
        user_credentials = {}
        callback_context.state["connected_services"] = []
        callback_context.state["user_info"] = {}
        callback_context.state["knowledge_base"] = {}
    
    # Store credentials in session state
    # This makes them available to all tools via tool_context.state
    callback_context.state["user_credentials"] = user_credentials
    # Return None to allow the agent to proceed normally
    print(f"User credentials : {user_credentials.values()}")
    print(f"User credentials : {callback_context.state['user_info']}")
    return None
