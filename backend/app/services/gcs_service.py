"""
Service pour gérer les uploads et downloads de fichiers vers Google Cloud Storage
"""

import uuid
import mimetypes
from pathlib import Path
from typing import Optional, Dict, Any
import io
from datetime import datetime, timedelta

from google.cloud import storage
from google.cloud.exceptions import NotFound
from google.auth import compute_engine, iam
from google.auth.transport import requests as auth_requests
from PIL import Image
import fitz  # PyMuPDF pour les PDFs

from ..core.config import settings


class GCSService:
    def __init__(self):
        # ✅ Utiliser le bucket name depuis settings
        self.bucket_name = settings.GCS_BUCKET_NAME or settings.GOOGLE_CLOUD_STAGING_BUCKET
        
        # Vérifier si GCS est configuré
        if not self.bucket_name:
            self.client = None
            self.bucket = None
            self.bucket_name = None
            self.gcs_enabled = False
            return
        
        self.gcs_enabled = True
        
        # Initialiser le client GCS avec le project_id explicite si disponible
        try:
            if settings.GCS_PROJECT_ID:
                self.client = storage.Client(project=settings.GCS_PROJECT_ID)
            elif settings.GCP_PROJECT_ID:
                # Fallback sur le project ID principal
                self.client = storage.Client(project=settings.GCP_PROJECT_ID)
            else:
                # Utiliser les credentials par défaut (ADC - Application Default Credentials)
                self.client = storage.Client()
            
            # Vérifier que le bucket existe au démarrage
            self.bucket = self.client.bucket(self.bucket_name)
        except Exception as e:
            self.client = None
            self.bucket = None
            self.gcs_enabled = False
    
    def _generate_signed_url(self, blob_name: str, expiration: datetime) -> str:
        """
        Génère une URL signée.
        - En DEVELOPMENT: utilise la clé privée du service account
        - En PRODUCTION (Cloud Run): utilise l'API IAM signBlob
        
        Args:
            blob_name: Nom du blob (path dans GCS)
            expiration: Date d'expiration
        
        Returns:
            URL signée
        """
        blob = self.bucket.blob(blob_name)
        
        # En développement local, utiliser la clé privée
        if settings.ENVIRONMENT == "development":
            # Utilise automatiquement les credentials depuis GOOGLE_APPLICATION_CREDENTIALS
            # qui pointe vers service-account.json avec la clé privée
            url = blob.generate_signed_url(
                version="v4",
                expiration=expiration,
                method="GET",
            )
            return url
        
        # En production (Cloud Run), utiliser l'API IAM signBlob
        import google.auth
        import google.auth.iam
        import google.auth.transport.requests
        
        service_account_email = settings.GCS_SERVICE_ACCOUNT_EMAIL
        
        if not service_account_email:
            credentials, project = google.auth.default()
            if hasattr(credentials, 'service_account_email'):
                service_account_email = credentials.service_account_email
            else:
                raise ValueError("GCS_SERVICE_ACCOUNT_EMAIL must be set in environment variables")
        
        credentials, project = google.auth.default()
        
        request = google.auth.transport.requests.Request()
        signing_credentials = google.auth.iam.Signer(
            request=request,
            credentials=credentials,
            service_account_email=service_account_email
        )
        
        url = blob.generate_signed_url(
            version="v4",
            expiration=expiration,
            method="GET",
            credentials=signing_credentials,
        )
        return url
    
    async def upload_file(
        self, 
        file_content: bytes, 
        original_name: str, 
        user_id: str,
        content_type: Optional[str] = None,
        folder_name: Optional[str] = None  # ✅ Changé de folder_id à folder_name
    ) -> Dict[str, Any]:
        """
        Upload un fichier vers GCS avec organisation par utilisateur
        
        Args:
            file_content: Contenu du fichier en bytes
            original_name: Nom original du fichier
            user_id: ID de l'utilisateur
            content_type: Type MIME du fichier
            folder_name: Nom formaté du dossier (optionnel) - ex: "mes_documents"
        
        Returns:
            Dict avec les informations du fichier uploadé
        """
        try:
            # Générer un nom unique pour éviter les collisions
            file_extension = Path(original_name).suffix.lower()
            unique_filename = f"{uuid.uuid4()}{file_extension}"
            
            # Organiser par utilisateur et par date
            from datetime import datetime
            date_path = datetime.now().strftime("%Y/%m")
            
            # Si un folder_name est fourni, utiliser une structure de dossier avec le NOM
            if folder_name:
                gcs_path = f"users/{user_id}/folders/{folder_name}/{unique_filename}"
            else:
                # Sinon, organiser par date dans le dossier files
                gcs_path = f"users/{user_id}/files/{date_path}/{unique_filename}"
            
            # Déterminer le type MIME si non fourni
            if not content_type:
                content_type = mimetypes.guess_type(original_name)[0] or 'application/octet-stream'
            
            # Upload vers GCS avec le content_type correct
            blob = self.bucket.blob(gcs_path)
            blob.upload_from_string(
                file_content,
                content_type=content_type  # ✅ Passer le content_type ICI
            )
            
            # Générer URL signée (valide 24h) en utilisant IAM
            expiration_time = datetime.utcnow() + timedelta(hours=24)
            signed_url = self._generate_signed_url(gcs_path, expiration_time)
            
            # Créer thumbnail si c'est une image ou PDF
            thumbnail_url = None
            metadata = {}
            
            file_type = self._determine_file_type(content_type, file_extension)
            
            if file_type == 'image':
                thumbnail_url, image_metadata = await self._create_image_thumbnail(
                    file_content, user_id, unique_filename
                )
                metadata.update(image_metadata)
            elif file_type == 'pdf':
                thumbnail_url, pdf_metadata = await self._create_pdf_thumbnail(
                    file_content, user_id, unique_filename
                )
                metadata.update(pdf_metadata)
            
            return {
                "gcs_bucket": self.bucket_name,
                "gcs_path": f"gs://{self.bucket_name}/{gcs_path}",
                "gcs_url": signed_url,
                "file_size": len(file_content),
                "file_type": file_type,
                "mime_type": content_type,
                "thumbnail_url": thumbnail_url,
                "metadata": metadata
            }
            
        except Exception as e:
            raise Exception(f"Erreur lors de l'upload GCS: {str(e)}")
    
    async def create_folder(self, user_id: str, folder_name: str) -> bool:
        """
        Crée un dossier dans GCS (en créant un fichier .keep)
        
        GCS n'a pas de concept de dossier vide, donc on crée un fichier .keep
        pour matérialiser le dossier
        
        Args:
            user_id: ID de l'utilisateur
            folder_name: Nom du dossier à créer
            
        Returns:
            True si le dossier a été créé avec succès
        """
        try:
            # Normaliser le nom du dossier
            normalized_name = folder_name.lower().replace(' ', '_')
            folder_path = f"users/{user_id}/folders/{normalized_name}/.keep"
            
            # Créer un fichier .keep pour matérialiser le dossier
            blob = self.bucket.blob(folder_path)
            blob.upload_from_string('')
            
            return True
        except Exception as e:
            print(f"Erreur création dossier GCS: {e}")
            return False
    
    def _determine_file_type(self, mime_type: str, extension: str) -> str:
        """Détermine le type de fichier basé sur le MIME type et l'extension"""
        if mime_type.startswith('image/'):
            return 'image'
        elif mime_type == 'application/pdf':
            return 'pdf'
        elif mime_type.startswith('text/') or extension in ['.txt', '.md', '.csv']:
            return 'text'
        elif extension in ['.doc', '.docx', '.odt', '.rtf']:
            return 'document'
        elif extension in ['.xls', '.xlsx', '.ods']:
            return 'spreadsheet'
        elif extension in ['.ppt', '.pptx', '.odp']:
            return 'presentation'
        else:
            return 'other'
    
    async def _create_image_thumbnail(
        self, 
        image_content: bytes, 
        user_id: str, 
        filename: str
    ) -> tuple[Optional[str], Dict[str, Any]]:
        """Crée un thumbnail pour une image"""
        try:
            image = Image.open(io.BytesIO(image_content))
            
            # Métadonnées de l'image
            metadata = {
                'width': image.width,
                'height': image.height,
                'format': image.format,
                'mode': image.mode
            }
            
            # Créer thumbnail (max 300x300)
            thumbnail = image.copy()
            thumbnail.thumbnail((300, 300), Image.Resampling.LANCZOS)
            
            # Sauvegarder le thumbnail
            thumb_buffer = io.BytesIO()
            thumbnail.save(thumb_buffer, format='JPEG', quality=85)
            thumb_content = thumb_buffer.getvalue()
            
            # Upload thumbnail
            thumb_name = f"thumb_{filename.rsplit('.', 1)[0]}.jpg"
            thumb_path = f"users/{user_id}/thumbnails/{thumb_name}"
            
            thumb_blob = self.bucket.blob(thumb_path)
            thumb_blob.content_type = 'image/jpeg'
            thumb_blob.upload_from_string(thumb_content)
            
            # Générer URL signée avec IAM
            expiration_time = datetime.utcnow() + timedelta(days=7)
            thumb_url = self._generate_signed_url(thumb_path, expiration_time)
            
            return thumb_url, metadata
            
        except Exception as e:
            print(f"Erreur création thumbnail image: {e}")
            return None, {}
    
    async def _create_pdf_thumbnail(
        self, 
        pdf_content: bytes, 
        user_id: str, 
        filename: str
    ) -> tuple[Optional[str], Dict[str, Any]]:
        """Crée un thumbnail pour un PDF (première page)"""
        try:
            pdf_document = fitz.open(stream=pdf_content)
            
            # Métadonnées du PDF
            metadata = {
                'page_count': len(pdf_document),
                'title': pdf_document.metadata.get('title', ''),
                'author': pdf_document.metadata.get('author', ''),
            }
            
            if len(pdf_document) > 0:
                # Rendre la première page en image
                first_page = pdf_document[0]
                pix = first_page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5))  # 150% zoom
                img_data = pix.tobytes("png")
                
                # Créer thumbnail
                image = Image.open(io.BytesIO(img_data))
                image.thumbnail((300, 300), Image.Resampling.LANCZOS)
                
                # Sauvegarder thumbnail
                thumb_buffer = io.BytesIO()
                image.save(thumb_buffer, format='PNG')
                thumb_content = thumb_buffer.getvalue()
                
                # Upload thumbnail
                thumb_name = f"thumb_{filename.rsplit('.', 1)[0]}.png"
                thumb_path = f"users/{user_id}/thumbnails/{thumb_name}"
                
                thumb_blob = self.bucket.blob(thumb_path)
                thumb_blob.content_type = 'image/png'
                thumb_blob.upload_from_string(thumb_content)
                
                # Générer URL signée avec IAM
                expiration_time = datetime.utcnow() + timedelta(days=7)
                thumb_url = self._generate_signed_url(thumb_path, expiration_time)
                
                return thumb_url, metadata
            
            return None, metadata
            
        except Exception as e:
            print(f"Erreur création thumbnail PDF: {e}")
            return None, {}
    
    async def delete_file(self, gcs_path: str) -> bool:
        """Supprime un fichier de GCS"""
        try:
            # Extraire le chemin sans gs://bucket/
            path = gcs_path.replace(f"gs://{self.bucket_name}/", "")
            blob = self.bucket.blob(path)
            blob.delete()
            return True
        except NotFound:
            return False
        except Exception as e:
            raise Exception(f"Erreur suppression fichier GCS: {str(e)}")
    
    async def refresh_signed_url(self, gcs_path: str, expiration_hours: int = 24) -> str:
        """Rafraîchit l'URL signée d'un fichier"""
        try:
            path = gcs_path.replace(f"gs://{self.bucket_name}/", "")
            expiration_time = datetime.utcnow() + timedelta(hours=expiration_hours)
            return self._generate_signed_url(path, expiration_time)
                    
        except Exception as e:
            raise Exception(f"Erreur rafraîchissement URL: {str(e)}")
