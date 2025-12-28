from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from contextlib import asynccontextmanager
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import json
from collections import defaultdict
from typing import List, Tuple
import re
import hashlib
import requests
import urllib.parse

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'flixvibe')]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'flixvibe-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Lifespan event handler
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup logic (if needed in the future)
    yield
    # Shutdown logic
    client.close()

# Create the main app with lifespan
app = FastAPI(title="FlixVibe API", version="4.0.0", lifespan=lifespan)
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# ============ ADMIN CREDENTIALS ============
ADMIN_USERS = {
    "admin@flixvibe.com": {
        "password": "FlixAdmin2024!",
        "username": "Admin",
        "role": "super_admin"
    },
    "moderator@flixvibe.com": {
        "password": "FlixMod2024!",
        "username": "Moderator",
        "role": "moderator"
    }
}

# ============ ONLINE USERS TRACKING ============
online_users: Dict[str, datetime] = {}  # user_id: last_seen

def cleanup_online_users():
    """Remove users inactive for more than 2 minutes"""
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=2)
    to_remove = [uid for uid, last_seen in online_users.items() if last_seen < cutoff]
    for uid in to_remove:
        del online_users[uid]

# ============ EMAIL DOMAIN WHITELIST ============
ALLOWED_EMAIL_DOMAINS = {
    # Fournisseurs français
    'gmail.com', 'googlemail.com',
    'outlook.com', 'outlook.fr', 'hotmail.com', 'hotmail.fr', 'live.com', 'live.fr',
    'yahoo.com', 'yahoo.fr', 'ymail.com',
    'orange.fr', 'wanadoo.fr',
    'sfr.fr',
    'free.fr',
    'laposte.net',
    'bbox.fr', 'bouyguestelecom.fr',
    'numericable.fr',
    'icloud.com', 'me.com', 'mac.com',
    # Internationaux populaires
    'protonmail.com', 'proton.me',
    'aol.com',
    'gmx.com', 'gmx.fr', 'gmx.net',
    'zoho.com', 'mail.com'
}

# ============ ANTI-FRAUD SYSTEM ============
def get_client_fingerprint(request: Request) -> str:
    """Generate a fingerprint from user agent"""
    user_agent = request.headers.get("user-agent", "unknown")
    return hashlib.md5(user_agent.encode()).hexdigest()

def validate_email_domain(email: str) -> bool:
    """Check if email domain is in whitelist"""
    domain = email.split('@')[-1].lower()
    return domain in ALLOWED_EMAIL_DOMAINS

def detect_email_pattern_abuse(email: str, existing_emails: List[str]) -> bool:
    """Detect suspicious email patterns (test1@, test2@, email+1@, etc.)"""
    # Extract base email (before + sign if present)
    base_email = email.split('+')[0].lower()
    username = base_email.split('@')[0]
    domain = email.split('@')[-1].lower()
    
    # Check for numbered patterns (test1, test2, jean1, jean2, etc.)
    if re.search(r'\d+$', username):
        base_name = re.sub(r'\d+$', '', username)
        pattern = f"{base_name}\\d+@{re.escape(domain)}"
        for existing in existing_emails:
            if re.match(pattern, existing.lower()):
                return True
    
    # Check for + alias abuse (email+1@, email+2@, etc.)
    for existing in existing_emails:
        existing_base = existing.split('+')[0].lower()
        if base_email == existing_base:
            return True
    
    return False

async def check_fraud_signals(
    email: str, 
    ip_address: str, 
    user_agent: str,
    referral_code: Optional[str] = None
) -> Tuple[bool, Optional[str]]:
    """
    Check for fraud signals. Returns (is_suspicious, reason)
    Returns suspicious=True if fraud detected, but allows registration
    """
    
    # 1. Check email domain whitelist
    if not validate_email_domain(email):
        return True, "Domaine email non autorisé"
    
    # 2. Check rate limiting - max 3 registrations per IP per 24h
    yesterday = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
    recent_registrations = await db.anti_fraud.count_documents({
        "ip_address": ip_address,
        "created_at": {"$gte": yesterday}
    })
    
    if recent_registrations >= 3:
        return True, "Trop d'inscriptions depuis cette adresse IP"
    
    # 3. Check cooldown - minimum 5 minutes between registrations from same IP
    five_mins_ago = (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat()
    recent_from_ip = await db.anti_fraud.find_one({
        "ip_address": ip_address,
        "created_at": {"$gte": five_mins_ago}
    })
    
    if recent_from_ip:
        return True, "Inscription trop rapide depuis cette IP"
    
    # 4. Check email pattern abuse
    existing_emails = await db.users.distinct("email")
    if detect_email_pattern_abuse(email, existing_emails):
        return True, "Pattern d'email suspect détecté"
    
    # 5. Check self-referral (same IP as referrer)
    if referral_code:
        referrer = await db.users.find_one({"referral_code": referral_code})
        if referrer and referrer.get("registration_ip") == ip_address:
            return True, "Auto-parrainage détecté (même IP)"
        
        # Check same user agent (browser fingerprint)
        fingerprint = hashlib.md5(user_agent.encode()).hexdigest()
        referrer_fingerprint = referrer.get("user_agent_fingerprint") if referrer else None
        if referrer_fingerprint and referrer_fingerprint == fingerprint:
            return True, "Auto-parrainage détecté (même navigateur)"
    
    return False, None

# ============ SUBSCRIPTION PLANS ============
SUBSCRIPTION_PLANS = {
    "decouverte": {
        "id": "decouverte",
        "name": "Découverte",
        "price": 0,
        "price_display": "Gratuit",
        "screens": 1,
        "quality": "720p",
        "daily_limit_minutes": 240,
        "features": ["1 écran simultané", "Tous les films", "1er épisode des séries", "Qualité 720p", "4h de visionnage/jour", "Gagnez du temps via parrainage"],
        "series_full_access": False,
        "watch_together": False,
        "avant_premiere": False
    },
    "cinephile": {
        "id": "cinephile",
        "name": "Cinéphile",
        "price": 2.99,
        "price_display": "2,99€/mois",
        "screens": 2,
        "quality": "1080p",
        "daily_limit_minutes": None,
        "features": ["2 écrans simultanés", "Tous les films & séries", "Qualité Full HD 1080p", "Visionnage illimité", "Téléchargement hors-ligne"],
        "series_full_access": True,
        "watch_together": False,
        "avant_premiere": False
    },
    "premium": {
        "id": "premium",
        "name": "Premium VIP",
        "price": 4.99,
        "price_display": "4,99€/mois",
        "screens": 4,
        "quality": "4K",
        "daily_limit_minutes": None,
        "features": ["4 écrans simultanés", "Tous les films & séries", "Qualité 4K Ultra HD", "Visionnage illimité", "Regarder Ensemble", "Accès Avant-Première", "Téléchargement hors-ligne"],
        "series_full_access": True,
        "watch_together": True,
        "avant_premiere": True
    }
}

# ============ MATURE CONTENT DETECTION ============
def detect_mature_content(title: str, description: str, genres: list) -> bool:
    """Auto-détecte si le contenu est mature - vérifie uniquement 'torride' dans la description"""
    description_lower = (description or "").lower()
    return 'torride' in description_lower

# ============ INTELLIGENT JSON LOADER ============

def count_filled_fields(obj: dict) -> int:
    """Compte le nombre de champs non vides dans un dictionnaire"""
    if not isinstance(obj, dict):
        return 0
    count = 0
    for value in obj.values():
        if value is not None and value != '' and value != [] and value != {}:
            count += 1
    return count

def merge_episodes(existing_episodes: list, new_episodes: list) -> list:
    """
    Fusionne intelligemment les épisodes d'une même saison
    - Évite les doublons
    - Garde la version la plus complète de chaque épisode
    """
    episodes_dict = {}
    
    # Ajouter les épisodes existants
    for ep in existing_episodes:
        episode_num = ep.get('episode_number', ep.get('episode', 1))
        episodes_dict[episode_num] = ep
    
    # Fusionner avec les nouveaux épisodes
    for ep in new_episodes:
        episode_num = ep.get('episode_number', ep.get('episode', 1))
        if episode_num in episodes_dict:
            # Garder la version la plus complète (plus de champs remplis)
            existing = episodes_dict[episode_num]
            new_count = count_filled_fields(ep)
            existing_count = count_filled_fields(existing)
            
            if new_count > existing_count:
                episodes_dict[episode_num] = ep
            else:
                # Fusionner les champs manquants de la version existante
                for k, v in ep.items():
                    if k not in existing or not existing.get(k):
                        existing[k] = v
        else:
            episodes_dict[episode_num] = ep
    
    # Retourner trié par numéro d'épisode
    return sorted(episodes_dict.values(), key=lambda x: x.get('episode_number', x.get('episode', 1)))

def merge_seasons(existing_seasons: list, new_seasons: list) -> list:
    """
    Fusionne intelligemment les saisons
    - Si une saison existe dans les deux, fusionne les épisodes
    - Garde toujours le maximum d'épisodes par saison
    """
    seasons_dict = {}
    
    # Ajouter les saisons existantes
    for season in existing_seasons:
        season_num = season.get('season_number', 1)
        seasons_dict[season_num] = season
    
    # Fusionner avec les nouvelles saisons
    for season in new_seasons:
        season_num = season.get('season_number', 1)
        if season_num in seasons_dict:
            # Fusionner les épisodes de cette saison
            existing_season = seasons_dict[season_num]
            existing_episodes = existing_season.get('episodes', [])
            new_episodes = season.get('episodes', [])
            
            # Fusionner les épisodes
            merged_episodes = merge_episodes(existing_episodes, new_episodes)
            existing_season['episodes'] = merged_episodes
            
            # Mettre à jour les autres champs si nécessaire
            for k, v in season.items():
                if k != 'episodes' and (not existing_season.get(k) or count_filled_fields({k: v}) > count_filled_fields({k: existing_season.get(k)})):
                    existing_season[k] = v
        else:
            # Nouvelle saison, l'ajouter
            seasons_dict[season_num] = season
    
    # Retourner trié par numéro de saison
    return sorted(seasons_dict.values(), key=lambda x: x.get('season_number', 1))

def merge_serie(existing: dict, new: dict) -> dict:
    """
    Fusionne deux versions d'une même série
    - Gère la structure episodes_data.seasons
    - Fusionne intelligemment toutes les saisons et épisodes
    - Garde toujours le maximum de données
    """
    merged = existing.copy()
    
    # Fusionner les champs basiques
    for key, value in new.items():
        if key == 'episodes_data':
            # Gérer la structure episodes_data avec seasons
            existing_episodes_data = existing.get('episodes_data', {})
            new_episodes_data = new.get('episodes_data', {})
            
            if isinstance(existing_episodes_data, dict) and isinstance(new_episodes_data, dict):
                merged_episodes_data = existing_episodes_data.copy()
                
                # Fusionner les saisons
                existing_seasons = existing_episodes_data.get('seasons', [])
                new_seasons = new_episodes_data.get('seasons', [])
                
                if existing_seasons or new_seasons:
                    merged_episodes_data['seasons'] = merge_seasons(existing_seasons, new_seasons)
                
                # Fusionner les autres champs de episodes_data
                for k, v in new_episodes_data.items():
                    if k != 'seasons' and (k not in merged_episodes_data or not merged_episodes_data.get(k)):
                        merged_episodes_data[k] = v
                
                merged['episodes_data'] = merged_episodes_data
            elif new_episodes_data:
                merged['episodes_data'] = new_episodes_data
                
        elif key == 'episodes':
            # Support pour l'ancienne structure episodes (liste plate)
            existing_episodes = existing.get('episodes', [])
            new_episodes = new.get('episodes', [])
            merged['episodes'] = merge_episodes(existing_episodes, new_episodes)
            
        elif value is not None and value != '' and value != [] and value != {}:
            # Pour les autres champs, garder la valeur la plus complète
            if not merged.get(key) or count_filled_fields({key: value}) > count_filled_fields({key: merged.get(key)}):
                merged[key] = value
    
    return merged

def merge_movie(existing: dict, new: dict) -> dict:
    """
    Fusionne deux versions d'un même film
    - Garde toujours le maximum de données
    """
    merged = existing.copy()
    
    # Mettre à jour avec les valeurs non vides et plus complètes
    for key, value in new.items():
        if value is not None and value != '' and value != [] and value != {}:
            if not merged.get(key) or count_filled_fields({key: value}) > count_filled_fields({key: merged.get(key)}):
                merged[key] = value
    
    return merged

def get_unique_key(item: dict) -> str:
    """
    Génère une clé unique pour identifier un contenu
    Utilise plusieurs critères pour éviter les faux positifs
    """
    # Priorité 1: ID numérique
    if item.get('id'):
        return f"id_{item['id']}"
    
    # Priorité 2: TMDB ID
    if item.get('tmdb_id'):
        return f"tmdb_{item['tmdb_id']}"
    
    # Priorité 3: Slug (URL-friendly)
    if item.get('slug'):
        return f"slug_{item['slug']}"
    
    # Priorité 4: Titre normalisé
    title = item.get('title', '').lower().strip()
    if title:
        # Nettoyer le titre pour éviter les variations
        import re
        title = re.sub(r'[^a-z0-9]', '', title)
        return f"title_{title}"
    
    # Dernier recours: générer un hash
    import hashlib
    item_str = json.dumps(item, sort_keys=True)
    return f"hash_{hashlib.md5(item_str.encode()).hexdigest()}"

def find_matching_key(item: dict, merged_data: dict) -> str:
    """
    Trouve si un item existe déjà dans merged_data en utilisant plusieurs critères
    PRIORITÉ: TMDB ID > Slug > Titre normalisé > ID numérique
    Retourne la clé trouvée ou None
    """
    import re
    
    # PRIORITÉ 1: TMDB ID (le plus fiable pour identifier le même contenu)
    if item.get('tmdb_id'):
        for key, existing in merged_data.items():
            if existing.get('tmdb_id') == item.get('tmdb_id') and existing.get('tmdb_id') is not None:
                return key
    
    # PRIORITÉ 2: Slug (identifiant URL unique)
    if item.get('slug'):
        item_slug = item.get('slug', '').lower().strip()
        for key, existing in merged_data.items():
            existing_slug = existing.get('slug', '').lower().strip()
            if item_slug == existing_slug and item_slug != '':
                return key
    
    # PRIORITÉ 3: Titre normalisé (enlever espaces, accents, ponctuation)
    title = item.get('title', '').lower().strip()
    if title:
        # Normaliser le titre (enlever tout sauf lettres et chiffres)
        title_clean = re.sub(r'[^a-z0-9]', '', title)
        if title_clean:  # S'assurer que ce n'est pas vide
            for key, existing in merged_data.items():
                existing_title = existing.get('title', '').lower().strip()
                existing_title_clean = re.sub(r'[^a-z0-9]', '', existing_title)
                if title_clean == existing_title_clean and title_clean != '':
                    return key
    
    # PRIORITÉ 4: ID numérique (moins fiable car peut varier entre sources)
    # On ne l'utilise plus pour la recherche, seulement pour la clé unique
    
    return None

def load_all_json_files(data_type='movies'):
    """
    Charge TOUS les fichiers JSON d'un type et les fusionne intelligemment
    
    Args:
        data_type: 'movies' ou 'series'
    
    Returns:
        Liste fusionnée sans doublons avec un maximum de données
    """
    data_dir = ROOT_DIR / 'data'
    data_dir.mkdir(parents=True, exist_ok=True)
    
    merged_data = {}  # Utiliser un dict pour identifier les doublons
    files_loaded = []
    total_items_processed = 0
    duplicates_merged = 0
    
    # Scanner tous les fichiers JSON
    for json_file in sorted(data_dir.glob('*.json')):  # Tri pour cohérence
        try:
            with open(json_file, 'r', encoding='utf-8') as f:
                content = json.load(f)
                
            # Extraire les données selon le type
            items = []
            if data_type == 'movies':
                items = content.get('movies', [])
            elif data_type == 'series':
                items = content.get('series', [])
            
            if not items:
                continue
                
            files_loaded.append(json_file.name)
            logger.info(f"📂 Chargement de {json_file.name}: {len(items)} {data_type}")
            
            # Fusionner les items
            for item in items:
                total_items_processed += 1
                
                # Chercher si cet item existe déjà
                existing_key = find_matching_key(item, merged_data)
                
                if existing_key:
                    # Fusionner avec l'existant
                    duplicates_merged += 1
                    if data_type == 'series':
                        old_seasons = len(merged_data[existing_key].get('episodes_data', {}).get('seasons', []))
                        merged_data[existing_key] = merge_serie(merged_data[existing_key], item)
                        new_seasons = len(merged_data[existing_key].get('episodes_data', {}).get('seasons', []))
                        if new_seasons > old_seasons:
                            logger.info(f"  ✅ Série fusionnée: {item.get('title', 'Unknown')} - Saisons: {old_seasons} → {new_seasons}")
                    else:
                        merged_data[existing_key] = merge_movie(merged_data[existing_key], item)
                        logger.debug(f"  ✅ Film fusionné: {item.get('title', 'Unknown')}")
                else:
                    # Nouvel item
                    new_key = get_unique_key(item)
                    merged_data[new_key] = item
        
        except Exception as e:
            logger.error(f"❌ Erreur lors du chargement de {json_file.name}: {str(e)}")
            import traceback
            logger.error(traceback.format_exc())
            continue
    
    result = list(merged_data.values())
    
    if files_loaded:
        logger.info(f"")
        logger.info(f"📊 RÉSUMÉ DU CHARGEMENT:")
        logger.info(f"  • Fichiers traités: {len(files_loaded)}")
        logger.info(f"  • Items traités: {total_items_processed}")
        logger.info(f"  • Duplicatas fusionnés: {duplicates_merged}")
        logger.info(f"  • {data_type.upper()} uniques: {len(result)}")
        logger.info(f"  • Fichiers: {', '.join(files_loaded)}")
        
        # Statistiques détaillées pour les séries
        if data_type == 'series':
            total_seasons = sum(len(s.get('episodes_data', {}).get('seasons', [])) for s in result)
            total_episodes = sum(
                sum(len(season.get('episodes', [])) for season in s.get('episodes_data', {}).get('seasons', []))
                for s in result
            )
            logger.info(f"  • Total saisons: {total_seasons}")
            logger.info(f"  • Total épisodes: {total_episodes}")
    else:
        logger.warning(f"⚠️ Aucun fichier {data_type} trouvé dans data/")
    
    return result

def load_json_data(filename):
    """Fonction de compatibilité - charge un fichier JSON spécifique"""
    filepath = ROOT_DIR / 'data' / filename
    if filepath.exists():
        with open(filepath, 'r', encoding='utf-8') as f:
            return json.load(f)
    return None

def save_json_data(filename, data):
    """Sauvegarde les données dans un fichier JSON"""
    filepath = ROOT_DIR / 'data' / filename
    filepath.parent.mkdir(parents=True, exist_ok=True)
    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def get_movies_data():
    """Charge TOUS les films depuis TOUS les fichiers JSON"""
    return load_all_json_files('movies')

def get_series_data():
    """Charge TOUTES les séries depuis TOUS les fichiers JSON"""
    return load_all_json_files('series')

# ============ MODELS ============
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    username: str
    referral_code: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class AdminLogin(BaseModel):
    email: EmailStr
    password: str

class ProfileCreate(BaseModel):
    name: str
    avatar: Optional[str] = None
    is_kids: bool = False

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    avatar: Optional[str] = None
    is_kids: Optional[bool] = None
    allow_mature_content: Optional[bool] = None

class WatchlistAdd(BaseModel):
    content_id: int
    content_type: str = "movie"

class MovieCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    poster_url: Optional[str] = ""
    backdrop_url: Optional[str] = ""
    trailer_url: Optional[str] = ""
    release_date: Optional[str] = ""
    duration_minutes: Optional[int] = 0
    genres: List[str] = []

class SeriesCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    poster_url: Optional[str] = ""
    backdrop_url: Optional[str] = ""
    trailer_url: Optional[str] = ""
    release_date: Optional[str] = ""
    genres: List[str] = []

class SubscriptionUpdate(BaseModel):
    subscription: str

class UserBan(BaseModel):
    banned: bool

class PlanUpdate(BaseModel):
    price: Optional[float] = None
    screens: Optional[int] = None
    quality: Optional[str] = None

class WatchProgressSave(BaseModel):
    content_id: int
    content_type: str = "movie"  # movie or series
    progress_seconds: int
    duration_seconds: Optional[int] = None
    season_number: Optional[int] = None
    episode_number: Optional[int] = None

class WatchTogetherCreate(BaseModel):
    content_id: int
    content_type: str = "movie"
    content_title: str
    video_url: Optional[str] = None

class WatchTogetherJoin(BaseModel):
    session_code: str

class ContentMatureUpdate(BaseModel):
    is_mature: bool

class ViewTrack(BaseModel):
    content_id: int
    content_type: str = "movie"

class AIRecommendRequest(BaseModel):
    query: str  # e.g., "film sur les clowns"
    content_type: str = "movie"  # movie or series

# ============ AUTH HELPERS ============
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, profile_id: Optional[str] = None, is_admin: bool = False) -> str:
    payload = {
        "user_id": user_id,
        "profile_id": profile_id,
        "is_admin": is_admin,
        "exp": datetime.now(timezone.utc) + timedelta(hours=24)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def generate_referral_code(username: str) -> str:
    return f"{username[:4].upper()}{uuid.uuid4().hex[:6].upper()}"

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        
        # Vérifier si c'est un admin
        if not payload.get("is_admin"):
            raise HTTPException(status_code=403, detail="Admin access required")
        
        user_id = payload.get("user_id")
        return {"user_id": user_id, "is_admin": True}
        
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {str(e)}")

# ============ AUTH ROUTES ============
@api_router.post("/auth/register")
async def register(user_data: UserCreate, request: Request):
    # Get client information
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    user_agent_fingerprint = hashlib.md5(user_agent.encode()).hexdigest()
    
    # Check if email already exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email déjà utilisé")
    
    # Run fraud detection
    is_suspicious, suspicious_reason = await check_fraud_signals(
        email=user_data.email,
        ip_address=ip_address,
        user_agent=user_agent,
        referral_code=user_data.referral_code
    )
    
    # Log registration attempt in anti_fraud collection
    fraud_record = {
        "email": user_data.email,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "user_agent_fingerprint": user_agent_fingerprint,
        "is_suspicious": is_suspicious,
        "suspicious_reason": suspicious_reason,
        "referral_code_used": user_data.referral_code,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.anti_fraud.insert_one(fraud_record)
    
    user_id = str(uuid.uuid4())
    referral_code = generate_referral_code(user_data.username)
    
    # Handle referral
    referred_by = None
    referral_bonus_granted = False
    
    if user_data.referral_code:
        referrer = await db.users.find_one({"referral_code": user_data.referral_code})
        if referrer:
            referred_by = referrer["id"]
            
            # Only grant bonus if NOT suspicious
            if not is_suspicious:
                # Referrer gets +30 minutes
                await db.users.update_one(
                    {"id": referrer["id"]}, 
                    {"$inc": {"bonus_minutes": 30}}
                )
                # New user gets +10 minutes as welcome bonus
                referral_bonus_granted = True
    
    default_profile = {
        "id": str(uuid.uuid4()),
        "name": user_data.username,
        "avatar": f"https://api.dicebear.com/7.x/avataaars/svg?seed={user_data.username}",
        "is_kids": False,
        "allow_mature_content": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Calculate initial bonus minutes for new user
    initial_bonus = 10 if referral_bonus_granted else 0
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "username": user_data.username,
        "password": hash_password(user_data.password),
        "subscription": "decouverte",
        "subscription_end": None,
        "profiles": [default_profile],
        "active_profile_id": default_profile["id"],
        "referral_code": referral_code,
        "referred_by": referred_by,
        "bonus_minutes": initial_bonus,
        "daily_watch_time": 0,
        "last_watch_reset": datetime.now(timezone.utc).isoformat(),
        "banned": False,
        "is_admin": False,
        # Anti-fraud fields
        "registration_ip": ip_address,
        "registration_user_agent": user_agent,
        "user_agent_fingerprint": user_agent_fingerprint,
        "is_suspicious": is_suspicious,
        "suspicious_reason": suspicious_reason,
        "referral_bonus_denied": is_suspicious and user_data.referral_code is not None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id, default_profile["id"])
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "email": user_data.email,
            "username": user_data.username,
            "subscription": "decouverte",
            "referral_code": referral_code,
            "bonus_minutes": initial_bonus,
            "profiles": [default_profile],
            "active_profile": default_profile,
            "is_suspicious": is_suspicious,
            "referral_bonus_denied": is_suspicious and user_data.referral_code is not None
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Identifiants incorrects")
    
    if user.get("banned"):
        raise HTTPException(status_code=403, detail="Compte suspendu")
    
    # Track online
    online_users[user["id"]] = datetime.now(timezone.utc)
    
    active_profile = next((p for p in user.get("profiles", []) if p["id"] == user.get("active_profile_id")), None)
    if not active_profile and user.get("profiles"):
        active_profile = user["profiles"][0]
    
    token = create_token(user["id"], active_profile["id"] if active_profile else None)
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "email": user["email"],
            "username": user["username"],
            "subscription": user.get("subscription", "decouverte"),
            "referral_code": user.get("referral_code"),
            "bonus_minutes": user.get("bonus_minutes", 0),
            "profiles": user.get("profiles", []),
            "active_profile": active_profile,
            "is_admin": user.get("is_admin", False)
        }
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    # Update online status
    online_users[current_user["id"]] = datetime.now(timezone.utc)
    cleanup_online_users()
    
    active_profile = next((p for p in current_user.get("profiles", []) if p["id"] == current_user.get("active_profile_id")), None)
    plan = SUBSCRIPTION_PLANS.get(current_user.get("subscription", "decouverte"))
    
    remaining_minutes = None
    if plan and plan.get("daily_limit_minutes"):
        daily_limit = plan["daily_limit_minutes"] + current_user.get("bonus_minutes", 0)
        remaining_minutes = max(0, daily_limit - current_user.get("daily_watch_time", 0))
    
    return {
        "id": current_user["id"],
        "email": current_user["email"],
        "username": current_user["username"],
        "subscription": current_user.get("subscription", "decouverte"),
        "subscription_plan": plan,
        "referral_code": current_user.get("referral_code"),
        "bonus_minutes": current_user.get("bonus_minutes", 0),
        "remaining_minutes": remaining_minutes,
        "profiles": current_user.get("profiles", []),
        "active_profile": active_profile,
        "is_admin": current_user.get("is_admin", False)
    }

# ============ ADMIN ROUTES ============
@api_router.post("/admin/login")
async def admin_login(credentials: AdminLogin):
    admin = ADMIN_USERS.get(credentials.email)
    if not admin or admin["password"] != credentials.password:
        raise HTTPException(status_code=401, detail="Identifiants admin incorrects")
    
    token = create_token(credentials.email, None, is_admin=True)
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "admin": {
            "email": credentials.email,
            "username": admin["username"],
            "role": admin["role"]
        }
    }

@api_router.get("/admin/me")
async def get_admin_me(admin: dict = Depends(get_admin_user)):
    email = admin.get("user_id")
    admin_info = ADMIN_USERS.get(email, {})
    return {
        "email": email,
        "username": admin_info.get("username", "Admin"),
        "role": admin_info.get("role", "admin")
    }

@api_router.get("/admin/stats")
async def get_admin_stats(admin: dict = Depends(get_admin_user)):
    cleanup_online_users()
    movies = get_movies_data()
    series = get_series_data()
    
    total_users = await db.users.count_documents({})
    
    # Count subscriptions
    decouverte_count = await db.users.count_documents({"subscription": "decouverte"})
    cinephile_count = await db.users.count_documents({"subscription": "cinephile"})
    premium_count = await db.users.count_documents({"subscription": "premium"})
    
    return {
        "total_movies": len(movies),
        "total_series": len(series),
        "total_users": total_users,
        "online_users": len(online_users),
        "subscriptions": {
            "decouverte": decouverte_count,
            "cinephile": cinephile_count,
            "premium": premium_count
        }
    }

@api_router.get("/admin/users")
async def get_all_users(admin: dict = Depends(get_admin_user)):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    return users

@api_router.put("/admin/users/{user_id}/subscription")
async def update_user_subscription(user_id: str, data: SubscriptionUpdate, admin: dict = Depends(get_admin_user)):
    if data.subscription not in SUBSCRIPTION_PLANS:
        raise HTTPException(status_code=400, detail="Invalid subscription plan")
    
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {"subscription": data.subscription}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Subscription updated"}

@api_router.put("/admin/users/{user_id}/ban")
async def ban_user(user_id: str, data: UserBan, admin: dict = Depends(get_admin_user)):
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {"banned": data.banned}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User ban status updated"}

# Admin Movies CRUD
@api_router.post("/admin/movies")
async def create_movie(movie: MovieCreate, admin: dict = Depends(get_admin_user)):
    data = load_json_data('movies.json') or {"movies": []}
    movies = data.get('movies', [])
    
    new_id = max([m.get('id', 0) for m in movies], default=0) + 1
    new_movie = {
        "id": new_id,
        "title": movie.title,
        "description": movie.description,
        "poster_url": movie.poster_url,
        "backdrop_url": movie.backdrop_url,
        "trailer_url": movie.trailer_url,
        "release_date": movie.release_date,
        "duration_minutes": movie.duration_minutes,
        "genres": movie.genres
    }
    movies.append(new_movie)
    data['movies'] = movies
    save_json_data('movies.json', data)
    
    return {"message": "Movie created", "movie": new_movie}

@api_router.put("/admin/movies/{movie_id}")
async def update_movie(movie_id: int, movie: MovieCreate, admin: dict = Depends(get_admin_user)):
    data = load_json_data('movies.json') or {"movies": []}
    movies = data.get('movies', [])
    
    for i, m in enumerate(movies):
        if m.get('id') == movie_id:
            movies[i].update({
                "title": movie.title,
                "description": movie.description,
                "poster_url": movie.poster_url,
                "backdrop_url": movie.backdrop_url,
                "trailer_url": movie.trailer_url,
                "release_date": movie.release_date,
                "duration_minutes": movie.duration_minutes,
                "genres": movie.genres
            })
            break
    else:
        raise HTTPException(status_code=404, detail="Movie not found")
    
    data['movies'] = movies
    save_json_data('movies.json', data)
    return {"message": "Movie updated"}

@api_router.delete("/admin/movies/{movie_id}")
async def delete_movie(movie_id: int, admin: dict = Depends(get_admin_user)):
    data = load_json_data('movies.json') or {"movies": []}
    movies = data.get('movies', [])
    
    original_count = len(movies)
    movies = [m for m in movies if m.get('id') != movie_id]
    
    if len(movies) == original_count:
        raise HTTPException(status_code=404, detail="Movie not found")
    
    data['movies'] = movies
    save_json_data('movies.json', data)
    return {"message": "Movie deleted"}

# Admin Series CRUD
@api_router.post("/admin/series")
async def create_series(series: SeriesCreate, admin: dict = Depends(get_admin_user)):
    data = load_json_data('series.json') or {"series": []}
    series_list = data.get('series', [])
    
    new_id = max([s.get('id', 0) for s in series_list], default=0) + 1
    new_series = {
        "id": new_id,
        "title": series.title,
        "description": series.description,
        "poster_url": series.poster_url,
        "backdrop_url": series.backdrop_url,
        "trailer_url": series.trailer_url,
        "release_date": series.release_date,
        "genres": series.genres,
        "episodes_data": {"seasons": []}
    }
    series_list.append(new_series)
    data['series'] = series_list
    save_json_data('series.json', data)
    
    return {"message": "Series created", "series": new_series}

@api_router.put("/admin/series/{series_id}")
async def update_series(series_id: int, series: SeriesCreate, admin: dict = Depends(get_admin_user)):
    data = load_json_data('series.json') or {"series": []}
    series_list = data.get('series', [])
    
    for i, s in enumerate(series_list):
        if s.get('id') == series_id:
            series_list[i].update({
                "title": series.title,
                "description": series.description,
                "poster_url": series.poster_url,
                "backdrop_url": series.backdrop_url,
                "trailer_url": series.trailer_url,
                "release_date": series.release_date,
                "genres": series.genres
            })
            break
    else:
        raise HTTPException(status_code=404, detail="Series not found")
    
    data['series'] = series_list
    save_json_data('series.json', data)
    return {"message": "Series updated"}

@api_router.delete("/admin/series/{series_id}")
async def delete_series(series_id: int, admin: dict = Depends(get_admin_user)):
    data = load_json_data('series.json') or {"series": []}
    series_list = data.get('series', [])
    
    original_count = len(series_list)
    series_list = [s for s in series_list if s.get('id') != series_id]
    
    if len(series_list) == original_count:
        raise HTTPException(status_code=404, detail="Series not found")
    
    data['series'] = series_list
    save_json_data('series.json', data)
    return {"message": "Series deleted"}

# Admin Mature Content Management
@api_router.put("/admin/movies/{movie_id}/mature")
async def update_movie_mature_status(
    movie_id: int, 
    mature_data: ContentMatureUpdate, 
    admin: dict = Depends(get_admin_user)
):
    """Marquer un film comme mature ou non"""
    data = load_json_data('movies.json') or {"movies": []}
    movies = data.get('movies', [])
    
    for i, m in enumerate(movies):
        if m.get('id') == movie_id:
            movies[i]['is_mature'] = mature_data.is_mature
            break
    else:
        raise HTTPException(status_code=404, detail="Movie not found")
    
    data['movies'] = movies
    save_json_data('movies.json', data)
    return {"message": "Statut mature mis à jour"}

@api_router.put("/admin/series/{series_id}/mature")
async def update_series_mature_status(
    series_id: int, 
    mature_data: ContentMatureUpdate, 
    admin: dict = Depends(get_admin_user)
):
    """Marquer une série comme mature ou non"""
    data = load_json_data('series.json') or {"series": []}
    series_list = data.get('series', [])
    
    for i, s in enumerate(series_list):
        if s.get('id') == series_id:
            series_list[i]['is_mature'] = mature_data.is_mature
            break
    else:
        raise HTTPException(status_code=404, detail="Series not found")
    
    data['series'] = series_list
    save_json_data('series.json', data)
    return {"message": "Statut mature mis à jour"}

# Admin Subscriptions
@api_router.put("/admin/subscriptions/{plan_id}")
async def update_subscription_plan(plan_id: str, plan_data: PlanUpdate, admin: dict = Depends(get_admin_user)):
    if plan_id not in SUBSCRIPTION_PLANS:
        raise HTTPException(status_code=404, detail="Plan not found")
    
    if plan_data.price is not None:
        SUBSCRIPTION_PLANS[plan_id]["price"] = plan_data.price
    if plan_data.screens is not None:
        SUBSCRIPTION_PLANS[plan_id]["screens"] = plan_data.screens
    if plan_data.quality is not None:
        SUBSCRIPTION_PLANS[plan_id]["quality"] = plan_data.quality
    
    return {"message": "Plan updated", "plan": SUBSCRIPTION_PLANS[plan_id]}

# ============ PROFILE ROUTES ============
@api_router.get("/profiles")
async def get_profiles(current_user: dict = Depends(get_current_user)):
    return current_user.get("profiles", [])

@api_router.post("/profiles")
async def create_profile(profile_data: ProfileCreate, current_user: dict = Depends(get_current_user)):
    profiles = current_user.get("profiles", [])
    
    new_profile = {
        "id": str(uuid.uuid4()),
        "name": profile_data.name,
        "avatar": profile_data.avatar or f"https://api.dicebear.com/7.x/avataaars/svg?seed={profile_data.name}{uuid.uuid4().hex[:4]}",
        "is_kids": profile_data.is_kids,
        "allow_mature_content": False if profile_data.is_kids else False,  # Toujours False par défaut
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    profiles.append(new_profile)
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"profiles": profiles}})
    
    return new_profile

@api_router.put("/profiles/{profile_id}")
async def update_profile(profile_id: str, profile_data: ProfileUpdate, current_user: dict = Depends(get_current_user)):
    profiles = current_user.get("profiles", [])
    
    for i, p in enumerate(profiles):
        if p["id"] == profile_id:
            if profile_data.name:
                profiles[i]["name"] = profile_data.name
            if profile_data.avatar:
                profiles[i]["avatar"] = profile_data.avatar
            if profile_data.is_kids is not None:
                profiles[i]["is_kids"] = profile_data.is_kids
            if profile_data.allow_mature_content is not None:
                profiles[i]["allow_mature_content"] = profile_data.allow_mature_content
            break
    else:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"profiles": profiles}})
    return profiles[i]

@api_router.delete("/profiles/{profile_id}")
async def delete_profile(profile_id: str, current_user: dict = Depends(get_current_user)):
    profiles = current_user.get("profiles", [])
    
    if len(profiles) <= 1:
        raise HTTPException(status_code=400, detail="Vous devez garder au moins un profil")
    
    profiles = [p for p in profiles if p["id"] != profile_id]
    
    update_data = {"profiles": profiles}
    if current_user.get("active_profile_id") == profile_id:
        update_data["active_profile_id"] = profiles[0]["id"]
    
    await db.users.update_one({"id": current_user["id"]}, {"$set": update_data})
    return {"message": "Profil supprimé"}

@api_router.post("/profiles/{profile_id}/select")
async def select_profile(profile_id: str, current_user: dict = Depends(get_current_user)):
    profiles = current_user.get("profiles", [])
    profile = next((p for p in profiles if p["id"] == profile_id), None)
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"active_profile_id": profile_id}})
    
    token = create_token(current_user["id"], profile_id)
    return {"access_token": token, "profile": profile}

# ============ SUBSCRIPTION ROUTES ============
@api_router.get("/subscriptions/plans")
async def get_subscription_plans():
    return list(SUBSCRIPTION_PLANS.values())

@api_router.get("/subscriptions/current")
async def get_current_subscription(current_user: dict = Depends(get_current_user)):
    plan_id = current_user.get("subscription", "decouverte")
    plan = SUBSCRIPTION_PLANS.get(plan_id)
    return {
        "plan": plan,
        "subscription_end": current_user.get("subscription_end"),
        "bonus_minutes": current_user.get("bonus_minutes", 0)
    }

# ============ REFERRAL ROUTES ============
@api_router.get("/referral/stats")
async def get_referral_stats(current_user: dict = Depends(get_current_user)):
    referral_count = await db.users.count_documents({"referred_by": current_user["id"]})
    return {
        "referral_code": current_user.get("referral_code"),
        "referral_count": referral_count,
        "bonus_minutes": current_user.get("bonus_minutes", 0),
        "referral_link": f"https://flixvibe.com/register?ref={current_user.get('referral_code')}"
    }

@api_router.get("/referral/referred-users")
async def get_referred_users(current_user: dict = Depends(get_current_user)):
    """Get list of users referred by current user with their status"""
    referred_users = await db.users.find(
        {"referred_by": current_user["id"]},
        {
            "_id": 0,
            "id": 1,
            "username": 1,
            "email": 1,
            "created_at": 1,
            "is_suspicious": 1,
            "suspicious_reason": 1,
            "referral_bonus_denied": 1
        }
    ).to_list(100)
    
    return referred_users

# ============ ONLINE USERS ============
@api_router.get("/online-users")
async def get_online_users_count():
    cleanup_online_users()
    return {"count": len(online_users)}

@api_router.post("/online/ping")
async def ping_online(current_user: dict = Depends(get_current_user)):
    online_users[current_user["id"]] = datetime.now(timezone.utc)
    return {"online": True}

# ============ VIEW TRACKING & TRENDING ============
@api_router.post("/content/track-view")
async def track_view(view_data: ViewTrack):
    """Track view count for trending algorithm"""
    try:
        # Enregistrer la vue avec timestamp
        view_record = {
            "content_id": view_data.content_id,
            "content_type": view_data.content_type,
            "viewed_at": datetime.now(timezone.utc).isoformat(),
            "user_id": None  # Anonymous pour guest
        }
        await db.view_history.insert_one(view_record)
        return {"success": True}
    except Exception as e:
        return {"success": False, "error": str(e)}

@api_router.get("/trending/global")
async def get_global_trending(limit: int = 20):
    """Top contenus basés sur vues totales"""
    try:
        # Compter les vues par contenu
        pipeline = [
            {"$group": {"_id": {"content_id": "$content_id", "content_type": "$content_type"}, "views": {"$sum": 1}}},
            {"$sort": {"views": -1}},
            {"$limit": limit}
        ]
        view_stats = await db.view_history.aggregate(pipeline).to_list(limit)
        
        movies = get_movies_data()
        series = get_series_data()
        
        trending_content = []
        for stat in view_stats:
            content_id = stat["_id"]["content_id"]
            content_type = stat["_id"]["content_type"]
            
            if content_type == "movie":
                item = next((m for m in movies if m.get('id') == content_id), None)
                if item:
                    formatted = format_content(item, False)
                    formatted["views"] = stat["views"]
                    trending_content.append(formatted)
            else:
                item = next((s for s in series if s.get('id') == content_id), None)
                if item:
                    formatted = format_content(item, True)
                    formatted["views"] = stat["views"]
                    trending_content.append(formatted)
        
        return trending_content
    except Exception as e:
        # Fallback si pas de données
        movies = get_movies_data()
        return [format_content(m) for m in movies[:limit]]

@api_router.get("/trending/week")
async def get_weekly_trending(limit: int = 20):
    """Top tendances des 7 derniers jours"""
    try:
        week_ago = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
        
        pipeline = [
            {"$match": {"viewed_at": {"$gte": week_ago}}},
            {"$group": {"_id": {"content_id": "$content_id", "content_type": "$content_type"}, "views": {"$sum": 1}}},
            {"$sort": {"views": -1}},
            {"$limit": limit}
        ]
        view_stats = await db.view_history.aggregate(pipeline).to_list(limit)
        
        movies = get_movies_data()
        series = get_series_data()
        
        trending_content = []
        for stat in view_stats:
            content_id = stat["_id"]["content_id"]
            content_type = stat["_id"]["content_type"]
            
            if content_type == "movie":
                item = next((m for m in movies if m.get('id') == content_id), None)
                if item:
                    formatted = format_content(item, False)
                    formatted["views"] = stat["views"]
                    trending_content.append(formatted)
            else:
                item = next((s for s in series if s.get('id') == content_id), None)
                if item:
                    formatted = format_content(item, True)
                    formatted["views"] = stat["views"]
                    trending_content.append(formatted)
        
        return trending_content
    except Exception as e:
        # Fallback
        movies = get_movies_data()
        return [format_content(m) for m in movies[:limit]]

# ============ CONTENT HELPERS ============
def format_content(item: dict, is_series: bool = False) -> dict:
    release_year = None
    if item.get('release_date'):
        try:
            release_year = int(item['release_date'][:4])
        except:
            release_year = 2024
    
    duration = item.get('duration_minutes', 0)
    hours = duration // 60 if duration else 0
    mins = duration % 60 if duration else 0
    duration_str = f"{hours}h {mins:02d}m" if hours > 0 else f"{mins}m" if mins else ""
    
    result = {
        "id": item.get('id'),
        "title": item.get('title', ''),
        "slug": item.get('slug', ''),
        "description": item.get('description', ''),
        "type": "series" if is_series else "movie",
        "year": release_year,
        "duration": duration_str,
        "duration_minutes": duration,
        "poster": item.get('poster_url') or item.get('poster_formobile', ''),
        "poster_mobile": item.get('poster_formobile', ''),
        "backdrop": item.get('backdrop_url', ''),
        "logo": item.get('logo_url'),
        "trailer_url": item.get('trailer_url'),
        "rating": item.get('rating'),
        "genres": item.get('genres', []),
        "director": item.get('director'),
        "cast": item.get('cast') or [],
        "videos": item.get('videos', []),
        "is_featured": item.get('id', 0) % 5 == 0,
        "is_avant_premiere": item.get('id', 0) % 20 == 0,
        "is_mature": item.get('is_mature', detect_mature_content(
            item.get('title', ''), 
            item.get('description', ''), 
            item.get('genres', [])
        ))
    }
    
    if is_series:
        episodes_data = item.get('episodes_data', {})
        seasons = episodes_data.get('seasons', [])
        
        # Filter episodes without thumbnail_url (not released yet) and empty seasons
        filtered_seasons = []
        for season in seasons:
            episodes = season.get('episodes', [])
            # Filter episodes with thumbnail_url
            available_episodes = [ep for ep in episodes if ep.get('thumbnail_url')]
            
            # Only include season if it has available episodes
            if available_episodes:
                season_copy = season.copy()
                season_copy['episodes'] = available_episodes
                filtered_seasons.append(season_copy)
        
        result["seasons_count"] = len(filtered_seasons)
        result["episodes_count"] = sum(len(s.get('episodes', [])) for s in filtered_seasons)
        result["seasons"] = filtered_seasons
    
    return result

# ============ CONTENT ROUTES ============
async def filter_mature_content_for_user(content_list: list, current_user: Optional[dict] = None) -> list:
    """Filtre le contenu mature selon les paramètres du profil utilisateur"""
    if not current_user:
        # Pour les invités, masquer tout le contenu mature
        return [c for c in content_list if not c.get('is_mature', False)]
    
    # Récupérer le profil actif
    active_profile_id = current_user.get('active_profile_id')
    profiles = current_user.get('profiles', [])
    active_profile = next((p for p in profiles if p['id'] == active_profile_id), None)
    
    # Si profil enfant, toujours masquer mature
    if active_profile and active_profile.get('is_kids', False):
        return [c for c in content_list if not c.get('is_mature', False)]
    
    # Sinon vérifier le paramètre allow_mature_content
    allow_mature = active_profile.get('allow_mature_content', False) if active_profile else False
    
    if not allow_mature:
        return [c for c in content_list if not c.get('is_mature', False)]
    
    return content_list

@api_router.get("/movies")
async def get_movies(
    genre: Optional[str] = None, 
    search: Optional[str] = None, 
    limit: Optional[int] = None,
    current_user: Optional[dict] = None
):
    movies = get_movies_data()
    result = [format_content(m) for m in movies]
    
    # Filtrer le contenu mature
    try:
        from fastapi import Request
        # Essayer de récupérer l'utilisateur si authentifié
        result = await filter_mature_content_for_user(result, current_user)
    except:
        # Si pas authentifié, filtrer par défaut
        result = [m for m in result if not m.get('is_mature', False)]
    
    if genre:
        result = [m for m in result if genre.lower() in [g.lower() for g in m.get('genres', [])]]
    if search:
        search_lower = search.lower()
        result = [m for m in result if search_lower in m['title'].lower() or search_lower in m.get('description', '').lower()]
    if limit:
        result = result[:limit]
    
    return result

@api_router.get("/movies/featured")
async def get_featured_movies():
    movies = get_movies_data()
    with_trailer = [m for m in movies if m.get('trailer_url')]
    result = [format_content(m) for m in (with_trailer[:5] if with_trailer else movies[:5])]
    return result

@api_router.get("/movies/genres")
async def get_movie_genres():
    movies = get_movies_data()
    genres = set()
    for movie in movies:
        genres.update(movie.get('genres', []))
    return sorted(list(genres))

@api_router.get("/movies/{movie_id}")
async def get_movie(movie_id: int):
    movies = get_movies_data()
    movie = next((m for m in movies if m.get('id') == movie_id), None)
    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found")
    return format_content(movie)

@api_router.get("/movies/category/{category}")
async def get_movies_by_category(category: str):
    movies = get_movies_data()
    all_movies = [format_content(m) for m in movies]
    
    category_filters = {
        "trending": lambda m: True,
        "new-releases": lambda m: m['year'] and m['year'] >= 2023,
        "top-rated": lambda m: m['rating'] and m['rating'] >= 8.0,
        "avant-premiere": lambda m: m['is_avant_premiere'],
    }
    
    if category.lower() in category_filters:
        return [m for m in all_movies if category_filters[category.lower()](m)][:20]
    
    return [m for m in all_movies if category.lower() in [g.lower() for g in m.get('genres', [])]][:20]

# ============ SERIES ROUTES ============
@api_router.get("/series")
async def get_series(
    genre: Optional[str] = None, 
    search: Optional[str] = None, 
    limit: Optional[int] = None,
    current_user: Optional[dict] = None
):
    series = get_series_data()
    result = [format_content(s, is_series=True) for s in series]
    
    # Filtrer le contenu mature
    try:
        result = await filter_mature_content_for_user(result, current_user)
    except:
        result = [s for s in result if not s.get('is_mature', False)]
    
    if genre:
        result = [s for s in result if genre.lower() in [g.lower() for g in s.get('genres', [])]]
    if search:
        search_lower = search.lower()
        result = [s for s in result if search_lower in s['title'].lower() or search_lower in s.get('description', '').lower()]
    if limit:
        result = result[:limit]
    
    return result

@api_router.get("/series/featured")
async def get_featured_series():
    series = get_series_data()
    with_trailer = [s for s in series if s.get('trailer_url')]
    result = [format_content(s, is_series=True) for s in (with_trailer[:5] if with_trailer else series[:5])]
    return result

@api_router.get("/series/genres")
async def get_series_genres():
    series = get_series_data()
    genres = set()
    for s in series:
        genres.update(s.get('genres', []))
    return sorted(list(genres))

@api_router.get("/series/{series_id}")
async def get_single_series(series_id: int):
    series = get_series_data()
    s = next((item for item in series if item.get('id') == series_id), None)
    if not s:
        raise HTTPException(status_code=404, detail="Series not found")
    return format_content(s, is_series=True)

@api_router.get("/series/{series_id}/season/{season_num}")
async def get_season_episodes(series_id: int, season_num: int, current_user: Optional[dict] = None):
    """Get episodes with lock status based on subscription"""
    # Try to get current user if authenticated
    try:
        from fastapi import Request
        # User might not be authenticated, that's ok
        pass
    except:
        pass
    
    series = get_series_data()
    s = next((item for item in series if item.get('id') == series_id), None)
    if not s:
        raise HTTPException(status_code=404, detail="Series not found")
    
    episodes_data = s.get('episodes_data', {})
    seasons = episodes_data.get('seasons', [])
    season = next((sea for sea in seasons if sea.get('season_number') == season_num), None)
    
    if not season:
        raise HTTPException(status_code=404, detail="Season not found")
    
    episodes = season.get('episodes', [])
    
    # Add lock status to each episode
    # Only episode 1 of season 1 is free for 'decouverte' plan
    for episode in episodes:
        episode['locked'] = False
        episode['lock_reason'] = None
        
        # Check if this episode should be locked (all except S1E1 for free users)
        is_first_episode = season_num == 1 and episode.get('episode_number') == 1
        
        if not is_first_episode:
            episode['locked'] = True
            episode['lock_reason'] = "Abonnez-vous pour débloquer cet épisode"
    
    return episodes


@api_router.get("/series/{series_id}/episode-access")
async def check_episode_access(
    series_id: int, 
    season_num: int, 
    episode_num: int,
    current_user: dict = Depends(get_current_user)
):
    """Check if user has access to a specific episode based on subscription"""
    subscription = current_user.get("subscription", "decouverte")
    plan = SUBSCRIPTION_PLANS.get(subscription)
    
    # Check if user has full series access
    has_full_access = plan.get("series_full_access", False)
    
    # Episode 1 of Season 1 is always free
    is_first_episode = season_num == 1 and episode_num == 1
    
    can_access = has_full_access or is_first_episode
    
    return {
        "can_access": can_access,
        "subscription": subscription,
        "has_full_access": has_full_access,
        "locked": not can_access,
        "lock_reason": None if can_access else "Passez à un abonnement Cinéphile ou Premium pour débloquer tous les épisodes"
    }


# ============ GUEST TIMER ROUTES ============
class GuestTimerCheck(BaseModel):
    session_start: str  # ISO timestamp

@api_router.post("/guest/check-time")
async def check_guest_time(timer_data: GuestTimerCheck):
    """Check if guest session is still valid (10 minutes limit)"""
    try:
        session_start = datetime.fromisoformat(timer_data.session_start.replace('Z', '+00:00'))
        current_time = datetime.now(timezone.utc)
        elapsed_seconds = (current_time - session_start).total_seconds()
        elapsed_minutes = elapsed_seconds / 60
        
        time_limit_minutes = 10
        remaining_minutes = max(0, time_limit_minutes - elapsed_minutes)
        is_expired = elapsed_minutes >= time_limit_minutes
        
        return {
            "is_expired": is_expired,
            "elapsed_minutes": int(elapsed_minutes),
            "remaining_minutes": int(remaining_minutes),
            "remaining_seconds": int(remaining_minutes * 60),
            "time_limit_minutes": time_limit_minutes
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid timestamp: {str(e)}")


# ============ COMBINED CONTENT ============
@api_router.get("/content")
async def get_all_content(content_type: Optional[str] = None, genre: Optional[str] = None, search: Optional[str] = None):
    result = []
    
    if content_type != "series":
        movies = get_movies_data()
        result.extend([format_content(m) for m in movies])
    
    if content_type != "movie":
        series = get_series_data()
        result.extend([format_content(s, is_series=True) for s in series])
    
    if genre:
        result = [c for c in result if genre.lower() in [g.lower() for g in c.get('genres', [])]]
    if search:
        search_lower = search.lower()
        result = [c for c in result if search_lower in c['title'].lower() or search_lower in c.get('description', '').lower()]
    
    return result

@api_router.get("/content/featured")
async def get_featured_content(current_user: Optional[dict] = None):
    """Get featured content - personalized if user has watch history, random otherwise"""
    movies = get_movies_data()
    series = get_series_data()
    
    # Try to get current user from authorization header if available
    all_content = []
    
    # If authenticated user with watch history, use personalized content
    if current_user:
        try:
            # Get user's watch history
            watch_history = await db.watch_progress.find(
                {"user_id": current_user["id"]},
                {"_id": 0}
            ).sort("updated_at", -1).limit(20).to_list(20)
            
            if watch_history and len(watch_history) >= 3:
                # Analyze genres from watch history
                genre_count = defaultdict(int)
                watched_ids = set()
                
                for item in watch_history:
                    watched_ids.add((item['content_id'], item['content_type']))
                    
                    if item['content_type'] == 'series':
                        s = next((x for x in series if x.get('id') == item['content_id']), None)
                        if s:
                            for genre in s.get('genres', []):
                                genre_count[genre.lower()] += 1
                    else:
                        m = next((x for x in movies if x.get('id') == item['content_id']), None)
                        if m:
                            for genre in m.get('genres', []):
                                genre_count[genre.lower()] += 1
                
                # Get top 3 genres
                top_genres = sorted(genre_count.items(), key=lambda x: x[1], reverse=True)[:3]
                top_genre_names = [g[0] for g in top_genres]
                
                # Find content matching those genres with trailers
                for movie in movies:
                    if (movie.get('id'), 'movie') in watched_ids:
                        continue
                    if movie.get('trailer_url'):
                        movie_genres = [g.lower() for g in movie.get('genres', [])]
                        if any(g in top_genre_names for g in movie_genres):
                            all_content.append(format_content(movie))
                
                for s in series:
                    if (s.get('id'), 'series') in watched_ids:
                        continue
                    if s.get('trailer_url'):
                        series_genres = [g.lower() for g in s.get('genres', [])]
                        if any(g in top_genre_names for g in series_genres):
                            all_content.append(format_content(s, is_series=True))
                
                if len(all_content) >= 5:
                    # Shuffle and return 5
                    import random
                    random.shuffle(all_content)
                    return all_content[:5]
        except Exception as e:
            print(f"Error getting personalized featured: {e}")
    
    # Fallback: random content with trailers
    import random
    movies_with_trailer = [m for m in movies if m.get('trailer_url')]
    series_with_trailer = [s for s in series if s.get('trailer_url')]
    
    # Get random selection
    random.shuffle(movies_with_trailer)
    random.shuffle(series_with_trailer)
    
    selected_movies = movies_with_trailer[:3] if len(movies_with_trailer) >= 3 else movies_with_trailer
    selected_series = series_with_trailer[:2] if len(series_with_trailer) >= 2 else series_with_trailer
    
    all_content = [format_content(m) for m in selected_movies] + [format_content(s, is_series=True) for s in selected_series]
    
    # Shuffle final selection
    random.shuffle(all_content)
    return all_content[:5]

# ============ WATCHLIST ROUTES ============
@api_router.get("/watchlist")
async def get_watchlist(current_user: dict = Depends(get_current_user)):
    watchlist = await db.watchlist.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(100)
    
    result = []
    movies = get_movies_data()
    series = get_series_data()
    
    for item in watchlist:
        if item.get('content_type') == 'series':
            s = next((x for x in series if x.get('id') == item['content_id']), None)
            if s:
                result.append(format_content(s, is_series=True))
        else:
            m = next((x for x in movies if x.get('id') == item['content_id']), None)
            if m:
                result.append(format_content(m))
    
    return result

@api_router.post("/watchlist")
async def add_to_watchlist(item: WatchlistAdd, current_user: dict = Depends(get_current_user)):
    existing = await db.watchlist.find_one({
        "user_id": current_user["id"],
        "content_id": item.content_id,
        "content_type": item.content_type
    })
    if existing:
        raise HTTPException(status_code=400, detail="Already in watchlist")
    
    watchlist_item = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "content_id": item.content_id,
        "content_type": item.content_type,
        "added_at": datetime.now(timezone.utc).isoformat()
    }
    await db.watchlist.insert_one(watchlist_item)
    return {"message": "Added to watchlist"}

@api_router.delete("/watchlist/{content_id}")
async def remove_from_watchlist(content_id: int, content_type: str = "movie", current_user: dict = Depends(get_current_user)):
    result = await db.watchlist.delete_one({
        "user_id": current_user["id"],
        "content_id": content_id
    })
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not in watchlist")
    return {"message": "Removed from watchlist"}

@api_router.get("/watchlist/check/{content_id}")
async def check_watchlist(content_id: int, current_user: dict = Depends(get_current_user)):
    existing = await db.watchlist.find_one({
        "user_id": current_user["id"],
        "content_id": content_id
    })
    return {"in_watchlist": existing is not None}

# ============ WATCH PROGRESS ROUTES ============
@api_router.post("/watch-progress")
async def save_watch_progress(progress: WatchProgressSave, current_user: dict = Depends(get_current_user)):
    """Save or update watch progress for a user"""
    progress_doc = {
        "user_id": current_user["id"],
        "content_id": progress.content_id,
        "content_type": progress.content_type,
        "progress_seconds": progress.progress_seconds,
        "duration_seconds": progress.duration_seconds,
        "season_number": progress.season_number,
        "episode_number": progress.episode_number,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.watch_progress.update_one(
        {
            "user_id": current_user["id"],
            "content_id": progress.content_id,
            "content_type": progress.content_type
        },
        {"$set": progress_doc},
        upsert=True
    )
    
    return {"message": "Progress saved"}

@api_router.get("/watch-progress/{content_id}")
async def get_watch_progress(content_id: int, content_type: str = "movie", current_user: dict = Depends(get_current_user)):
    """Get watch progress for a specific content"""
    progress = await db.watch_progress.find_one({
        "user_id": current_user["id"],
        "content_id": content_id,
        "content_type": content_type
    }, {"_id": 0})
    
    return progress or {}

@api_router.get("/continue-watching")
async def get_continue_watching(current_user: dict = Depends(get_current_user)):
    """Get all content that user can continue watching"""
    progress_items = await db.watch_progress.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("updated_at", -1).limit(20).to_list(20)
    
    result = []
    movies = get_movies_data()
    series = get_series_data()
    
    for item in progress_items:
        # Only show if watched at least 5% and less than 95%
        if item.get('duration_seconds'):
            progress_percent = (item['progress_seconds'] / item['duration_seconds']) * 100
            if progress_percent < 5 or progress_percent > 95:
                continue
        
        if item.get('content_type') == 'series':
            s = next((x for x in series if x.get('id') == item['content_id']), None)
            if s:
                content_data = format_content(s, is_series=True)
                content_data['watch_progress'] = {
                    'progress_seconds': item.get('progress_seconds', 0),
                    'duration_seconds': item.get('duration_seconds'),
                    'season_number': item.get('season_number'),
                    'episode_number': item.get('episode_number'),
                    'updated_at': item.get('updated_at')
                }
                result.append(content_data)
        else:
            m = next((x for x in movies if x.get('id') == item['content_id']), None)
            if m:
                content_data = format_content(m)
                content_data['watch_progress'] = {
                    'progress_seconds': item.get('progress_seconds', 0),
                    'duration_seconds': item.get('duration_seconds'),
                    'updated_at': item.get('updated_at')
                }
                result.append(content_data)
    
    return result

# ============ PERSONALIZED TRENDING ============
@api_router.get("/content/personalized-trending")
async def get_personalized_trending(current_user: dict = Depends(get_current_user)):
    """Get personalized trending based on user's watch history"""
    # Get user's watch history
    watch_history = await db.watch_progress.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("updated_at", -1).limit(50).to_list(50)
    
    if not watch_history:
        # If no history, return general trending
        movies = get_movies_data()
        return [format_content(m) for m in movies[:20]]
    
    # Analyze genres from watch history
    genre_count = defaultdict(int)
    movies = get_movies_data()
    series = get_series_data()
    watched_ids = set()
    
    for item in watch_history:
        watched_ids.add((item['content_id'], item['content_type']))
        
        if item['content_type'] == 'series':
            s = next((x for x in series if x.get('id') == item['content_id']), None)
            if s:
                for genre in s.get('genres', []):
                    genre_count[genre.lower()] += 1
        else:
            m = next((x for x in movies if x.get('id') == item['content_id']), None)
            if m:
                for genre in m.get('genres', []):
                    genre_count[genre.lower()] += 1
    
    # Get top 3 genres
    top_genres = sorted(genre_count.items(), key=lambda x: x[1], reverse=True)[:3]
    top_genre_names = [g[0] for g in top_genres]
    
    # Find content matching those genres
    recommendations = []
    
    for movie in movies:
        # Skip if already watched
        if (movie.get('id'), 'movie') in watched_ids:
            continue
        
        movie_genres = [g.lower() for g in movie.get('genres', [])]
        match_count = sum(1 for g in movie_genres if g in top_genre_names)
        
        if match_count > 0:
            content = format_content(movie)
            content['match_score'] = match_count
            recommendations.append(content)
    
    for s in series:
        # Skip if already watched
        if (s.get('id'), 'series') in watched_ids:
            continue
        
        series_genres = [g.lower() for g in s.get('genres', [])]
        match_count = sum(1 for g in series_genres if g in top_genre_names)
        
        if match_count > 0:
            content = format_content(s, is_series=True)
            content['match_score'] = match_count
            recommendations.append(content)
    
    # Sort by match score and return top 20
    recommendations.sort(key=lambda x: x.get('match_score', 0), reverse=True)
    
    # Remove match_score before returning
    for rec in recommendations:
        rec.pop('match_score', None)
    
    return recommendations[:20]

# ============ WATCH TOGETHER ROUTES ============
watch_together_sessions: Dict[str, dict] = {}  # session_code: session_data

@api_router.post("/watch-together/create")
async def create_watch_together_session(data: WatchTogetherCreate, current_user: dict = Depends(get_current_user)):
    """Create a watch together session"""
    # Check if user has watch_together access
    subscription = current_user.get("subscription", "decouverte")
    plan = SUBSCRIPTION_PLANS.get(subscription)
    
    if not plan.get("watch_together", False):
        raise HTTPException(status_code=403, detail="Cette fonctionnalité est réservée aux abonnés Premium VIP")
    
    # Generate unique session code
    session_code = str(uuid.uuid4())[:8].upper()
    
    session_data = {
        "session_code": session_code,
        "host_id": current_user["id"],
        "content_id": data.content_id,
        "content_type": data.content_type,
        "content_title": data.content_title,
        "video_url": data.video_url,
        "participants": [{"id": current_user["id"], "name": current_user["username"]}],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    watch_together_sessions[session_code] = session_data
    
    return session_data

@api_router.post("/watch-together/join")
async def join_watch_together_session(data: WatchTogetherJoin, current_user: dict = Depends(get_current_user)):
    """Join an existing watch together session"""
    session = watch_together_sessions.get(data.session_code)
    
    if not session:
        raise HTTPException(status_code=404, detail="Session non trouvée")
    
    # Check if user has watch_together access
    subscription = current_user.get("subscription", "decouverte")
    plan = SUBSCRIPTION_PLANS.get(subscription)
    
    if not plan.get("watch_together", False):
        raise HTTPException(status_code=403, detail="Cette fonctionnalité est réservée aux abonnés Premium VIP")
    
    # Add user to participants if not already in
    participant_ids = [p["id"] for p in session["participants"]]
    if current_user["id"] not in participant_ids:
        session["participants"].append({"id": current_user["id"], "name": current_user["username"]})
    
    return session

@api_router.get("/watch-together/{session_code}")
async def get_watch_together_session(session_code: str, current_user: dict = Depends(get_current_user)):
    """Get watch together session details"""
    session = watch_together_sessions.get(session_code)
    
    if not session:
        raise HTTPException(status_code=404, detail="Session non trouvée")
    
    return session

@api_router.delete("/watch-together/{session_code}")
async def end_watch_together_session(session_code: str, current_user: dict = Depends(get_current_user)):
    """End a watch together session"""
    session = watch_together_sessions.get(session_code)
    
    if not session:
        raise HTTPException(status_code=404, detail="Session non trouvée")
    
    if session["host_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Seul l'hôte peut terminer la session")
    
    del watch_together_sessions[session_code]
    return {"message": "Session terminée"}

# ============ TV LIVE ROUTES ============
TV_CHANNELS = [
    {
        "id": 1,
        "name": "M6",
        "logo": "https://i.ibb.co/wgJTdGY/m6.png",
        "stream_url": "https://viamotionhsi.netplus.ch/live/eds/m6hd/browser-HLS8/m6hd.m3u8",
        "category": "Généraliste",
        "description": "Divertissement et actualité"
    }
]

@api_router.get("/tv-live/channels")
async def get_tv_channels(current_user: dict = Depends(get_current_user)):
    """Get TV live channels - VIP only"""
    subscription = current_user.get("subscription", "decouverte")
    plan = SUBSCRIPTION_PLANS.get(subscription)
    
    if not plan.get("watch_together", False):  # Using watch_together as VIP indicator
        raise HTTPException(status_code=403, detail="La TV en direct est réservée aux abonnés Premium VIP")
    
    return TV_CHANNELS

@api_router.get("/tv-live/channels/{channel_id}")
async def get_tv_channel(channel_id: int, current_user: dict = Depends(get_current_user)):
    """Get specific TV channel details - VIP only"""
    subscription = current_user.get("subscription", "decouverte")
    plan = SUBSCRIPTION_PLANS.get(subscription)
    
    if not plan.get("watch_together", False):
        raise HTTPException(status_code=403, detail="La TV en direct est réservée aux abonnés Premium VIP")
    
    channel = next((ch for ch in TV_CHANNELS if ch["id"] == channel_id), None)
    if not channel:
        raise HTTPException(status_code=404, detail="Chaîne non trouvée")
    
    return channel

# ============ AI RECOMMENDATIONS ============
# ============ SYSTÈME DE RECOMMANDATION MAISON INTELLIGENT ============

import unicodedata

# Mappings intelligents pour améliorer les recherches
EMOTION_KEYWORDS = {
    'adrenaline': ['action', 'thriller', 'suspense', 'course-poursuite', 'combat'],
    'peur': ['horreur', 'epouvante', 'thriller', 'suspense', 'paranormal'],
    'rire': ['comedie', 'humour', 'drole', 'amusant'],
    'pleurer': ['drame', 'emouvant', 'triste', 'melancolique'],
    'romance': ['amour', 'romantique', 'couple', 'passion'],
    'reflexion': ['psychologique', 'philosophique', 'cerebral', 'intelligent'],
    'famille': ['enfant', 'animation', 'tout-public', 'familial'],
    'mystere': ['enquete', 'policier', 'detective', 'intrigue']
}

THEME_SYNONYMS = {
    'poupee malefique': ['horreur', 'poupee', 'possession', 'demon', 'supernatural', 'annabelle', 'chucky'],
    'super-heros': ['marvel', 'dc', 'super-pouvoir', 'justicier', 'comic'],
    'zombie': ['mort-vivant', 'apocalypse', 'horreur', 'survie'],
    'vampire': ['sang', 'immortel', 'nuit', 'gothic'],
    'espace': ['science-fiction', 'vaisseau', 'extraterrestre', 'cosmos', 'planete'],
    'robot': ['intelligence-artificielle', 'cyborg', 'androide', 'futur'],
    'magie': ['fantastique', 'sorcier', 'pouvoir', 'enchantement'],
    'guerre': ['militaire', 'combat', 'bataille', 'conflit', 'soldat'],
    'espionnage': ['agent-secret', 'cia', 'mission', 'infiltration']
}

TEMPORAL_KEYWORDS = {
    'tendance': True,
    'populaire': True,
    'recent': True,
    '2024': True,
    '2025': True,
    'nouveau': True,
    'sortie': True
}


def normalize_text(text: str) -> str:
    """Normalise le texte pour la recherche"""
    if not text:
        return ""

    text = text.lower()

    # Supprimer les accents
    text = ''.join(
        c for c in unicodedata.normalize('NFD', text)
        if unicodedata.category(c) != 'Mn'
    )

    # Garder seulement lettres, chiffres et espaces
    text = re.sub(r'[^a-z0-9\s]', ' ', text)

    # Normaliser les espaces multiples
    text = ' '.join(text.split())

    return text


def simple_stem(word: str) -> str:
    """Stemming simple pour le français"""

    # Retirer les pluriels simples
    if word.endswith('s') and len(word) > 3:
        word = word[:-1]

    # Retirer les terminaisons courantes
    if word.endswith('eur') and len(word) > 5:
        word = word[:-3]
    elif word.endswith('tion') and len(word) > 6:
        word = word[:-4]
    elif word.endswith('ment') and len(word) > 6:
        word = word[:-4]

    return word


def extract_keywords(text: str) -> set:
    """Extrait les mots-clés d'un texte avec intelligence améliorée"""

    stop_words = {
        'le', 'la', 'les', 'un', 'une', 'des', 'de', 'du', 'et', 'ou', 'mais',
        'dans', 'sur', 'avec', 'pour', 'par', 'est', 'son', 'sa', 'ses',
        'ce', 'ces', 'qui', 'que', 'quoi', 'dont', 'il', 'elle', 'on',
        'nous', 'vous', 'ils', 'elles', 'au', 'aux', 'a', 'en', 'y',
        'ont', 'ete', 'avoir', 'etre', 'plus', 'tres', 'je', 'tu',
        'se', 'ne', 'pas', 'tout', 'tous', 'toute', 'toutes',
        'mon', 'ton', 'quel', 'quelle', 'quels', 'quelles', 'chez',
        'film', 'serie', 'cherche', 'veux', 'veut', 'peut', 'faire',
        'voir', 'regarder', 'me', 'te', 'moi', 'toi', 'truc', 'chose'
    }

    normalized = normalize_text(text)
    
    # Ajouter les mots-clés émotionnels
    expanded_keywords = set()
    for emotion, synonyms in EMOTION_KEYWORDS.items():
        if emotion in normalized:
            expanded_keywords.update(synonyms)
    
    # Ajouter les synonymes thématiques
    for theme, synonyms in THEME_SYNONYMS.items():
        if theme.replace('-', ' ') in normalized or theme.replace('-', '') in normalized:
            expanded_keywords.update(synonyms)
    
    words = normalized.split()
    keywords = {
        simple_stem(w)
        for w in words
        if len(w) > 2 and w not in stop_words
    }
    
    # Fusionner avec les mots-clés étendus
    keywords.update(expanded_keywords)

    return keywords


def is_temporal_query(text: str) -> bool:
    """Détecte si la requête demande du contenu récent/tendance"""
    normalized = normalize_text(text)
    return any(keyword in normalized for keyword in TEMPORAL_KEYWORDS.keys())


def calculate_match_score(
    query_keywords: set,
    content_item: dict,
    is_temporal: bool = False
) -> Tuple[float, dict]:
    """Calcule le score de correspondance entre la requête et un contenu"""

    score = 0
    matches = {
        'title': 0,
        'description': 0,
        'genres': 0,
        'cast': 0,
        'director': 0,
        'temporal_bonus': 0,
        'popularity_bonus': 0
    }

    title = content_item.get('title', '')
    description = content_item.get('description', '')
    genres = content_item.get('genres', [])
    cast = content_item.get('cast', [])
    director = content_item.get('director', '')
    release_year = content_item.get('year', 0)
    views = content_item.get('views', 0)

    title_keywords = extract_keywords(title)
    description_keywords = extract_keywords(description)
    genres_keywords = extract_keywords(' '.join(genres))
    cast_keywords = extract_keywords(
        ' '.join(cast) if isinstance(cast, list) else str(cast)
    )
    director_keywords = extract_keywords(director)

    title_matches = query_keywords & title_keywords
    description_matches = query_keywords & description_keywords
    genre_matches = query_keywords & genres_keywords
    cast_matches = query_keywords & cast_keywords
    director_matches = query_keywords & director_keywords

    if title_matches:
        matches['title'] = len(title_matches)
        score += len(title_matches) * 50

    if description_matches:
        matches['description'] = len(description_matches)
        score += len(description_matches) * 20

    if genre_matches:
        matches['genres'] = len(genre_matches)
        score += len(genre_matches) * 30

    if cast_matches:
        matches['cast'] = len(cast_matches)
        score += len(cast_matches) * 15

    if director_matches:
        matches['director'] = len(director_matches)
        score += len(director_matches) * 25
    
    # Bonus pour contenu récent si requête temporelle
    if is_temporal and release_year:
        current_year = 2025
        years_diff = current_year - release_year
        if years_diff <= 2:  # Films des 2 dernières années
            temporal_bonus = (3 - years_diff) * 30  # Plus c'est récent, plus le bonus est élevé
            score += temporal_bonus
            matches['temporal_bonus'] = temporal_bonus
    
    # Bonus de popularité (basé sur les vues)
    if views > 0:
        # Logarithmic scaling pour éviter que les super populaires écrasent tout
        import math
        popularity_bonus = min(math.log10(views + 1) * 10, 50)  # Max 50 points
        score += popularity_bonus
        matches['popularity_bonus'] = int(popularity_bonus)

    return score, matches


@api_router.post("/content/ai-recommend")
async def ai_recommend_content(
    request: AIRecommendRequest,
    current_user: dict = Depends(get_current_user)
):
    """Recommandation de contenu intelligente basée sur mots-clés avec IA avancée"""

    subscription = current_user.get("subscription", "decouverte")
    if subscription not in ["cinephile", "premium"]:
        raise HTTPException(
            status_code=403,
            detail=(
                "Cette fonctionnalité est réservée aux abonnés "
                "Cinéphile et Premium VIP."
            )
        )

    try:
        content_list = (
            get_movies_data()
            if request.content_type == "movie"
            else get_series_data()
        )

        if not content_list:
            return {
                "recommendations": [],
                "query": request.query,
                "count": 0
            }

        query_keywords = extract_keywords(request.query)
        is_temporal = is_temporal_query(request.query)
        
        if not query_keywords:
            return {
                "recommendations": [],
                "query": request.query,
                "count": 0,
                "error": "Aucun mot-clé trouvé"
            }

        scored_content = []
        for item in content_list:
            score, matches = calculate_match_score(query_keywords, item, is_temporal)
            if score > 0:
                scored_content.append({
                    "item": item,
                    "score": score,
                    "matches": matches
                })

        scored_content.sort(key=lambda x: x["score"], reverse=True)
        top_recommendations = scored_content[:10]
        max_score = top_recommendations[0]["score"] if top_recommendations else 1

        recommendations = []
        for item_data in top_recommendations:
            formatted = format_content(
                item_data["item"],
                request.content_type == "series"
            )

            match_percentage = int(
                (item_data["score"] / max_score) * 100
            ) if max_score > 0 else 0

            formatted["match_percentage"] = match_percentage
            formatted["match_details"] = item_data["matches"]
            formatted["match_score"] = item_data["score"]

            recommendations.append(formatted)

        return {
            "recommendations": recommendations,
            "query": request.query,
            "count": len(recommendations),
            "keywords_searched": list(query_keywords),
            "is_temporal_query": is_temporal
        }

    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Recommendation error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Erreur lors de la recommandation: {str(e)}"
        )


# Card2Crypto Configuration
CARD2CRYPTO_WALLET = os.environ.get('CARD2CRYPTO_WALLET_ADDRESS')
CARD2CRYPTO_API_BASE = "https://api.card2crypto.org/control"
CARD2CRYPTO_PAYMENT_BASE = "https://pay.card2crypto.org"

class PaymentInitiate(BaseModel):
    plan_id: str  # cinephile or premium

class PaymentCheckout(BaseModel):
    payment_id: str
    currency: str = "EUR"

@api_router.post("/payments/initiate")
async def initiate_payment(payment_data: PaymentInitiate, current_user: dict = Depends(get_current_user)):
    """Initiate a Card2Crypto payment"""
    
    # Validate plan
    if payment_data.plan_id not in ["cinephile", "premium"]:
        raise HTTPException(status_code=400, detail="Plan invalide")
    
    plan = SUBSCRIPTION_PLANS.get(payment_data.plan_id)
    if not plan or plan["price"] == 0:
        raise HTTPException(status_code=400, detail="Ce plan n'est pas payant")
    
    # Generate payment ID
    payment_id = str(uuid.uuid4())
    
    # Build callback URL with all necessary parameters
    callback_params = {
        "user_id": current_user["id"],
        "plan_id": payment_data.plan_id,
        "payment_id": payment_id
    }
    callback_url = f"https://paiement.flixvibe.fun/api/webhooks/card2crypto?{urllib.parse.urlencode(callback_params)}"
    
    # Call Card2Crypto wallet.php to generate encrypted wallet
    try:
        wallet_params = {
            "address": CARD2CRYPTO_WALLET,
            "callback": callback_url
        }
        wallet_response = requests.get(
            f"{CARD2CRYPTO_API_BASE}/wallet.php",
            params=wallet_params,
            timeout=10
        )
        wallet_response.raise_for_status()
        wallet_data = wallet_response.json()
        
        encrypted_wallet = wallet_data.get("address_in")
        polygon_wallet = wallet_data.get("polygon_address_in")
        
        if not encrypted_wallet:
            raise HTTPException(status_code=500, detail="Erreur lors de la génération du wallet")
        
        # Save payment in database
        payment_doc = {
            "id": payment_id,
            "user_id": current_user["id"],
            "plan_id": payment_data.plan_id,
            "amount_eur": plan["price"],
            "encrypted_wallet": encrypted_wallet,
            "polygon_wallet": polygon_wallet,
            "callback_url": callback_url,
            "status": "pending",
            "value_coin_received": None,
            "provider": None,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "completed_at": None,
            "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=30)).isoformat()
        }
        
        await db.payments.insert_one(payment_doc)
        
        return {
            "payment_id": payment_id,
            "encrypted_wallet": encrypted_wallet,
            "polygon_wallet": polygon_wallet,
            "amount_eur": plan["price"],
            "plan_name": plan["name"],
            "status": "pending"
        }
        
    except requests.RequestException as e:
        logging.error(f"Card2Crypto API error: {str(e)}")
        raise HTTPException(status_code=500, detail="Erreur de connexion au service de paiement")

@api_router.post("/payments/create-checkout")
async def create_checkout_url(checkout_data: PaymentCheckout, current_user: dict = Depends(get_current_user)):
    """Generate Card2Crypto checkout URL"""
    
    # Get payment from database
    payment = await db.payments.find_one({
        "id": checkout_data.payment_id,
        "user_id": current_user["id"]
    }, {"_id": 0})
    
    if not payment:
        raise HTTPException(status_code=404, detail="Paiement non trouvé")
    
    if payment["status"] != "pending":
        raise HTTPException(status_code=400, detail="Ce paiement a déjà été traité")
    
    # Check if payment expired
    expires_at = datetime.fromisoformat(payment["expires_at"])
    if datetime.now(timezone.utc) > expires_at:
        await db.payments.update_one(
            {"id": checkout_data.payment_id},
            {"$set": {"status": "expired"}}
        )
        raise HTTPException(status_code=400, detail="Ce paiement a expiré")
    
    # Build checkout URL using smart hosted page (pay.php)
    checkout_params = {
        "address": payment["encrypted_wallet"],
        "amount": payment["amount_eur"],
        "email": current_user["email"],
        "currency": checkout_data.currency,
        "domain": "pay.card2crypto.org"
    }
    
    checkout_url = f"{CARD2CRYPTO_PAYMENT_BASE}/pay.php?{urllib.parse.urlencode(checkout_params)}"
    
    return {
        "checkout_url": checkout_url,
        "payment_id": payment["id"],
        "amount": payment["amount_eur"],
        "currency": checkout_data.currency
    }

@api_router.get("/webhooks/card2crypto")
async def card2crypto_webhook(
    user_id: str,
    plan_id: str,
    payment_id: str,
    value_coin: Optional[float] = None
):
    """Webhook endpoint for Card2Crypto payment confirmation"""
    
    try:
        # Get payment from database
        payment = await db.payments.find_one({"id": payment_id}, {"_id": 0})
        
        if not payment:
            logging.error(f"Payment not found: {payment_id}")
            return {"status": "error", "message": "Payment not found"}
        
        # Check if already processed
        if payment["status"] == "completed":
            logging.info(f"Payment already processed: {payment_id}")
            return {"status": "success", "message": "Already processed"}
        
        # Get user
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            logging.error(f"User not found: {user_id}")
            return {"status": "error", "message": "User not found"}
        
        # Validate plan
        plan = SUBSCRIPTION_PLANS.get(plan_id)
        if not plan:
            logging.error(f"Invalid plan: {plan_id}")
            return {"status": "error", "message": "Invalid plan"}
        
        # Validate amount received (allow ±10% tolerance for fees)
        expected_amount_usd = plan["price"] * 1.05  # EUR to USD approx + fees
        if value_coin:
            tolerance = 0.10  # 10% tolerance
            min_amount = expected_amount_usd * (1 - tolerance)
            max_amount = expected_amount_usd * (1 + tolerance)
            
            if not (min_amount <= value_coin <= max_amount):
                logging.warning(f"Amount mismatch: expected ~{expected_amount_usd}, received {value_coin}")
                # Still process but log warning
        
        # Update user subscription
        subscription_end = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
        
        await db.users.update_one(
            {"id": user_id},
            {
                "$set": {
                    "subscription": plan_id,
                    "subscription_end": subscription_end
                }
            }
        )
        
        # Mark payment as completed
        await db.payments.update_one(
            {"id": payment_id},
            {
                "$set": {
                    "status": "completed",
                    "value_coin_received": value_coin,
                    "completed_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        logging.info(f"Payment successful: user={user_id}, plan={plan_id}, amount={value_coin} USDC")
        
        return {
            "status": "success",
            "message": "Subscription activated",
            "subscription": plan_id,
            "subscription_end": subscription_end
        }
        
    except Exception as e:
        logging.error(f"Webhook error: {str(e)}")
        return {"status": "error", "message": str(e)}

@api_router.get("/payments/{payment_id}/status")
async def get_payment_status(payment_id: str, current_user: dict = Depends(get_current_user)):
    """Check payment status"""
    
    payment = await db.payments.find_one({
        "id": payment_id,
        "user_id": current_user["id"]
    }, {"_id": 0})
    
    if not payment:
        raise HTTPException(status_code=404, detail="Paiement non trouvé")
    
    # Get updated user data
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0, "password": 0})
    
    return {
        "payment_id": payment["id"],
        "status": payment["status"],
        "plan_id": payment["plan_id"],
        "amount_eur": payment["amount_eur"],
        "value_coin_received": payment.get("value_coin_received"),
        "created_at": payment["created_at"],
        "completed_at": payment.get("completed_at"),
        "user_subscription": user.get("subscription"),
        "subscription_end": user.get("subscription_end")
    }

# ============ STATS ============
@api_router.get("/")
async def root():
    return {"message": "FlixVibe API", "version": "4.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

@api_router.get("/stats")
async def get_stats():
    cleanup_online_users()
    movies = get_movies_data()
    series = get_series_data()
    return {
        "total_movies": len(movies),
        "total_series": len(series),
        "total_content": len(movies) + len(series),
        "online_users": len(online_users)
    }

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Point d'entrée pour exécution directe
if __name__ == "__main__":
    import uvicorn
    print("🚀 Démarrage du serveur FlixVibe sur http://localhost:8001")
    print("📚 Documentation API: http://localhost:8001/docs")
    print("⏹️  Appuyez sur CTRL+C pour arrêter")
    uvicorn.run(app, host="0.0.0.0", port=8001, reload=True)

