from pydantic import BaseModel

class OAuthCallback(BaseModel):
    code: str
    state: str
    stored_state: str
    redirect_uri: str