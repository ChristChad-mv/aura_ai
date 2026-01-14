# 🚀 Guide de Déploiement - Aura AI Backend

## ✅ Préparation Complète

Votre backend est prêt pour le déploiement sur Google Cloud Run !

---

## 📋 Checklist Avant Déploiement

### ✅ Fichiers Préparés
- [x] `.env` - Configuration locale
- [x] `.env.production` - Configuration production (avec service account base64)
- [x] `service-account.json` - Service account GCP
- [x] `service-account-base64.txt` - Service account encodé
- [x] `.gitignore` - Protège les credentials

### ⚠️ À Faire Manuellement
- [ ] Vérifier que Google Cloud CLI est installé
- [ ] S'assurer d'être authentifié sur GCP
- [ ] Avoir les permissions nécessaires sur le projet `voice-agent-471312`

---

## 🚀 Étapes de Déploiement

### **Étape 1 : Vérifier Google Cloud CLI**

```bash
# Vérifier l'installation
gcloud --version

# Si pas installé :
# curl https://sdk.cloud.google.com | bash
# exec -l $SHELL

# Se connecter à GCP
gcloud auth login

# Configurer le projet
gcloud config set project voice-agent-471312
```

---

### **Étape 2 : Premier Déploiement Backend**

```bash
cd /home/audrey/Bureau/aura_ai/backend

# Déployer sur Cloud Run
gcloud run deploy aura-backend \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --platform managed \
  --memory 2Gi \
  --cpu 2 \
  --timeout 300s \
  --max-instances 10 \
  --min-instances 0 \
  --set-env-vars-file .env.production

# ⏱️ Durée estimée : 5-10 minutes
```

**✅ Résultat attendu :**
```
Service [aura-backend] revision [aura-backend-00001-xyz] has been deployed and is serving 100 percent of traffic.
Service URL: https://aura-backend-xxxxxxxxxxxx-uc.a.run.app
```

**🔗 IMPORTANT : Notez l'URL du service !**

---

### **Étape 3 : Mettre à Jour les URLs**

Une fois le backend déployé, mettez à jour `.env.production` :

```bash
# Remplacer dans .env.production :
API_BASE_URL=https://aura-backend-VOTRE_URL_REELLE.run.app
```

Puis redéployer :

```bash
gcloud run deploy aura-backend \
  --source . \
  --region us-central1 \
  --set-env-vars-file .env.production
```

---

### **Étape 4 : Configurer Google OAuth**

Allez sur : https://console.cloud.google.com/apis/credentials

1. Sélectionnez votre projet `voice-agent-471312`
2. Cliquez sur votre OAuth 2.0 Client ID
3. Ajoutez les **Authorized redirect URIs** :

```
https://aura-backend-VOTRE_URL.run.app/api/v1/oauth/callback/gmail
https://aura-backend-VOTRE_URL.run.app/api/v1/oauth/callback/google_calendar
https://aura-backend-VOTRE_URL.run.app/api/v1/oauth/callback/google_drive
```

4. Cliquez sur **Save**

---

### **Étape 5 : Tester le Backend**

```bash
# Health Check
curl https://aura-backend-VOTRE_URL.run.app/health

# Résultat attendu :
# {
#   "status": "healthy",
#   "checks": {
#     "database": "connected",
#     "config": "ok",
#     "adk_service": "initialized"
#   }
# }
```

---

### **Étape 6 : Voir les Logs**

```bash
# Logs en temps réel
gcloud run logs tail aura-backend --region us-central1

# Logs des 50 dernières lignes
gcloud run logs read aura-backend --region us-central1 --limit 50
```

---

## 📊 Monitoring

### **Cloud Run Console**
```
https://console.cloud.google.com/run?project=voice-agent-471312
```

### **Métriques à surveiller :**
- Request count
- Response time
- Error rate
- Memory usage
- CPU usage

---

## 🔄 Redéploiement (Après Modifications)

```bash
cd /home/audrey/Bureau/aura_ai/backend

# Option 1 : Avec .env.production
gcloud run deploy aura-backend \
  --source . \
  --region us-central1 \
  --set-env-vars-file .env.production

# Option 2 : Sans re-spécifier les env vars (garde les anciennes)
gcloud run deploy aura-backend \
  --source . \
  --region us-central1
```

---

## 🐛 Debugging

### **Problème : Service ne démarre pas**
```bash
# Voir les logs d'erreur
gcloud run logs read aura-backend --region us-central1 --limit 100

# Vérifier les variables d'environnement
gcloud run services describe aura-backend --region us-central1
```

### **Problème : OAuth ne fonctionne pas**
- Vérifier que les redirect URIs sont corrects dans Google Cloud Console
- Vérifier que `FRONTEND_URL` est correct dans `.env.production`
- Vérifier que `API_BASE_URL` est correct

### **Problème : GCS upload échoue**
- Vérifier que le service account a les permissions Storage Admin
- Vérifier que `GOOGLE_SERVICE_ACCOUNT_KEY_BASE64` est correct
- Vérifier que le bucket `bucket_aura_agent` existe

---

## 🎯 Prochaines Étapes

Après le déploiement backend réussi :

1. **Configurer le Frontend** avec l'URL backend
2. **Déployer le Frontend** sur Vercel
3. **Mettre à jour CORS** dans backend avec URL frontend Vercel
4. **Tester l'intégration** complète

---

## 💰 Estimation des Coûts

### **Cloud Run (Backend + Agent Embedded)**
- **Gratuit** : 2 millions requêtes/mois, 360 000 GB-secondes/mois
- **Payant** : ~$0.40 par million de requêtes supplémentaires
- **Estimation** : $10-30/mois pour 10,000-50,000 requêtes/jour

### **Google Cloud Storage**
- **Gratuit** : 5 GB stockage
- **Payant** : $0.02/GB/mois
- **Estimation** : $1-5/mois

### **Gemini API**
- Selon votre usage
- **Estimation** : $10-50/mois

**TOTAL ESTIMÉ : $20-85/mois** 💰

---

## 📞 Support

- **Google Cloud Documentation** : https://cloud.google.com/run/docs
- **Issues GitHub** : Votre repo
- **Stack Overflow** : Tag `google-cloud-run` + `fastapi`

---

## ✅ Validation Finale

Backend déployé avec succès si :
- [x] URL Cloud Run accessible
- [x] `/health` retourne `200 OK`
- [x] WebSocket `/ws/{user_id}` fonctionne
- [x] OAuth redirect fonctionne
- [x] Upload fichiers GCS fonctionne
- [x] Agent répond correctement

🎉 **Félicitations ! Votre backend est en production !**
