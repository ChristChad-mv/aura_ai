-- Insert common third-party services for integrations
INSERT INTO services (id, name, description, logo_url, auth_url, token_url, api_base_url, available_scopes, default_scopes, category)
VALUES 
-- Gmail
('gmail', 
 'Gmail', 
 'Gérez vos emails Google Mail avec Aura AI. Recherchez, envoyez et répondez à vos emails directement depuis le chat.',
 'https://upload.wikimedia.org/wikipedia/commons/7/7e/Gmail_icon_%282020%29.svg',
 'https://accounts.google.com/o/oauth2/v2/auth',
 'https://oauth2.googleapis.com/token',
 'https://gmail.googleapis.com/gmail/v1/users',
 ARRAY['https://www.googleapis.com/auth/gmail.readonly', 'https://www.googleapis.com/auth/gmail.send', 'https://www.googleapis.com/auth/gmail.compose'],
 ARRAY['https://www.googleapis.com/auth/gmail.readonly'],
 'communication'),

-- Google Calendar
('google_calendar', 
 'Google Calendar', 
 'Gérez votre agenda Google. Consultez vos événements, créez des réunions et gérez votre emploi du temps via Aura AI.',
 'https://upload.wikimedia.org/wikipedia/commons/a/a5/Google_Calendar_icon_%282020%29.svg',
 'https://accounts.google.com/o/oauth2/v2/auth',
 'https://oauth2.googleapis.com/token',
 'https://www.googleapis.com/calendar/v3',
 ARRAY['https://www.googleapis.com/auth/calendar.readonly', 'https://www.googleapis.com/auth/calendar.events'],
 ARRAY['https://www.googleapis.com/auth/calendar.readonly'],
 'productivity'),
 
-- Google Drive
('google_drive', 
 'Google Drive', 
 'Accédez à vos fichiers Google Drive. Recherchez, partagez et gérez vos documents facilement.',
 'https://upload.wikimedia.org/wikipedia/commons/1/12/Google_Drive_icon_%282020%29.svg',
 'https://accounts.google.com/o/oauth2/v2/auth',
 'https://oauth2.googleapis.com/token',
 'https://www.googleapis.com/drive/v3',
 ARRAY['https://www.googleapis.com/auth/drive.readonly', 'https://www.googleapis.com/auth/drive.file'],
 ARRAY['https://www.googleapis.com/auth/drive.readonly'],
 'storage'),

-- Spotify
('spotify', 
 'Spotify', 
 'Contrôlez votre musique Spotify. Lancez des chansons, créez des playlists et découvrez de nouveaux artistes.',
 'https://upload.wikimedia.org/wikipedia/commons/1/19/Spotify_logo_without_text.svg',
 'https://accounts.spotify.com/authorize',
 'https://accounts.spotify.com/api/token',
 'https://api.spotify.com/v1',
 ARRAY['user-read-private', 'user-read-email', 'playlist-read-private', 'user-library-read'],
 ARRAY['user-read-private', 'user-read-email'],
 'media'),

-- Microsoft Outlook
('outlook', 
 'Microsoft Outlook', 
 'Gérez votre boîte mail Outlook/Microsoft 365. Lisez et envoyez des emails facilement.',
 'https://upload.wikimedia.org/wikipedia/commons/d/df/Microsoft_Office_Outlook_%282018%E2%80%93present%29.svg',
 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
 'https://graph.microsoft.com/v1.0/me',
 ARRAY['Mail.Read', 'Mail.Send', 'Calendars.Read'],
 ARRAY['Mail.Read'],
 'communication'),

-- Microsoft Calendar
('microsoft_calendar', 
 'Microsoft Calendar', 
 'Gérez votre calendrier Microsoft 365. Consultez vos événements et organisez des réunions facilement.',
 'https://upload.wikimedia.org/wikipedia/commons/3/30/Microsoft_Office_Outlook_%282018%E2%80%93present%29.svg',
 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
 'https://graph.microsoft.com/v1.0/me/calendar',
 ARRAY['Calendars.Read', 'Calendars.ReadWrite'],
 ARRAY['Calendars.Read'],
 'productivity'),

-- Weather API
('openweather', 
 'OpenWeather', 
 'Obtenez les prévisions météorologiques pour n\'importe quelle localisation dans le monde.',
 'https://openweathermap.org/themes/openweathermap/assets/img/logo_white_cropped.png',
 '', -- No OAuth required, API key based
 '',
 'https://api.openweathermap.org/data/2.5',
 ARRAY['weather'],
 ARRAY['weather'],
 'lifestyle'),

-- Notion
('notion', 
 'Notion', 
 'Accédez à vos documents Notion. Gérez vos notes, projets et bases de données directement dans le chat.',
 'https://upload.wikimedia.org/wikipedia/commons/4/45/Notion_app_logo.png',
 'https://api.notion.com/v1/oauth/authorize',
 'https://api.notion.com/v1/oauth/token',
 'https://api.notion.com/v1',
 ARRAY['read', 'write'],
 ARRAY['read'],
 'productivity');