# Dinver AI - Setup Instructions

## Environment Variables

Create a `.env.local` file in the root directory with the following variables:

### Required Variables

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Dinver API
X_API_KEY=your_dinver_api_key

# Google Places API (for location search)
NEXT_PUBLIC_GOOGLE_PLACES_API=your_google_places_api_key
```

### How to get the API keys:

1. **Supabase**: Get these from your Supabase project dashboard
2. **Dinver API**: Get this from your Dinver API account
3. **Google Places API**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Enable the Places API
   - Create credentials (API Key)
   - Add the key to your environment variables

## Database Migrations

Run the following migrations in order:

1. `001_initial_schema.sql` - Initial database setup
2. `002_add_image_versions.sql` - Image editing functionality
3. `003_add_user_credits.sql` - User credits system
4. `004_add_thread_location.sql` - Thread location support for Dinver AI

## Features

- **Google Authentication**: Users can sign in with Google
- **Dinver AI Chat**: Location-based restaurant recommendations
- **Image Editor**: AI-powered image generation and editing
- **Multi-language Support**: Croatian and English
- **Thread Management**: Each chat has its own location and history
