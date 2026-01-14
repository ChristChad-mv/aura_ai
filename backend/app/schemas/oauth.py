from pydantic import BaseModel

class OAuthCallback(BaseModel):
    code: str
    state: str
    stored_state: str
    redirect_uri: str

class LoginSuccessResponse(BaseModel):
    message: str
    user_id: str
    email: str

class SignUpSuccessResponse(BaseModel):
    message: str
    status: str