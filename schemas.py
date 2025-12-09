from pydantic import BaseModel

class DetectionInput(BaseModel):
    latitude: float
    longitude: float
    image: str
