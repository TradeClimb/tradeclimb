<#
  Prepara MongoDB Atlas para TradeClimb con el Atlas CLI.

  Requisito (una vez):  winget install MongoDB.MongoDBAtlasCLI

  Uso:
    # Proyecto y cluster gratuito (M0) nuevos:
    .\atlas-setup.ps1
    # Reutilizando un proyecto y cluster que ya tienes (p. ej. el de Investments-Manager):
    .\atlas-setup.ps1 -ProjectId <id> -Cluster <nombre>

  Crea: proyecto (si no se da), cluster M0 en AWS Frankfurt (si no existe), usuario
  `tradeclimb-app` con permiso solo sobre la base `tradeclimb`, y acceso desde tu IP actual.
  La contraseña la pide el CLI y no se guarda en ningun sitio. Al final imprime la
  MONGODB_URI para backend/.env con <PASSWORD> en su lugar.
#>
param(
  [string]$ProjectId,
  [string]$Cluster = "tradeclimb",
  [string]$Region = "EU_CENTRAL_1"
)
$ErrorActionPreference = "Stop"

atlas auth login

if (-not $ProjectId) {
  $ProjectId = (atlas projects create TradeClimb --output json | ConvertFrom-Json).id
  Write-Host "Proyecto TradeClimb: $ProjectId"
}

$null = atlas clusters describe $Cluster --projectId $ProjectId --output json 2>$null
if ($LASTEXITCODE -ne 0) {
  atlas clusters create $Cluster --projectId $ProjectId --provider AWS --region $Region --tier M0
  atlas clusters watch $Cluster --projectId $ProjectId
}

# Usuario de la app: solo lectura/escritura en la base tradeclimb. Pide la contraseña.
atlas dbusers create --projectId $ProjectId --username tradeclimb-app --role "readWrite@tradeclimb"

# Acceso desde la IP de este equipo
atlas accessLists create --projectId $ProjectId --currentIp

$srv = (atlas clusters connectionStrings describe $Cluster --projectId $ProjectId --output json | ConvertFrom-Json).standardSrv
$uri = $srv.Replace("mongodb+srv://", "mongodb+srv://tradeclimb-app:<PASSWORD>@") + "/tradeclimb?retryWrites=true&w=majority"
Write-Host ""
Write-Host "Pon esto en backend/.env, cambiando <PASSWORD> por la contraseña que acabas de elegir:"
Write-Host "MONGODB_URI=$uri"
Write-Host ""
Write-Host "Despues:  npm --prefix backend run init-db"
