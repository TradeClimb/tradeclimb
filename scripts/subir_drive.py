"""Sube un archivo local a una carpeta de Drive con las credenciales del conector gdrive-tradeclimb.
Uso: python subir_drive.py <ruta> <folder_id> [nombre]"""
import sys, mimetypes
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from auth.credential_store import get_credential_store

ruta, carpeta = sys.argv[1], sys.argv[2]
nombre = sys.argv[3] if len(sys.argv) > 3 else ruta.replace("\\", "/").split("/")[-1]
creds = get_credential_store().get_credential("javier.tradeclimb@gmail.com")
if creds is None:
    sys.exit("Sin credenciales: autoriza el conector gdrive-tradeclimb primero")
if not creds.valid and creds.refresh_token:
    creds.refresh(Request())
drive = build("drive", "v3", credentials=creds, cache_discovery=False)
media = MediaFileUpload(ruta, mimetype=mimetypes.guess_type(ruta)[0] or "application/octet-stream")
f = drive.files().create(body={"name": nombre, "parents": [carpeta]}, media_body=media, fields="id,name,webViewLink").execute()
print(f["name"], f["webViewLink"])
