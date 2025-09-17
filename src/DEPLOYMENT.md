# Deployment Guide

This guide explains how to deploy your table ordering system to external platforms.

## Environment Configuration

The application is currently configured to work with hardcoded Supabase credentials for immediate deployment. However, for production use, you should set up environment variables.

### Current Configuration

The app will work immediately with the included Supabase project:
- **Project URL**: `https://lftzulzxztwzpmwwswoy.supabase.co`
- **Anon Key**: Included in the code

### Setting Up Your Own Supabase Project

If you want to use your own Supabase project:

1. **Create a new Supabase project** at [supabase.com](https://supabase.com)

2. **Get your project credentials** from Settings > API:
   - Project URL
   - Anonymous public key
   - Service role key (for server functions)

3. **Update environment variables**:
   
   For **development**, create a `.env.local` file:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your_anon_key_here
   ```

   For **production deployment**, set these environment variables in your hosting platform.

4. **Update the fallback values** in the code:
   - Edit `App.tsx` and all component files
   - Replace the hardcoded URLs in `getEnvVar()` calls with your project's URLs

## Deployment Platforms

### Vercel

1. **Push your code** to GitHub/GitLab/Bitbucket
2. **Connect your repository** to Vercel
3. **Set environment variables** in Vercel dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. **Deploy**

### Netlify

1. **Push your code** to GitHub/GitLab/Bitbucket
2. **Connect your repository** to Netlify
3. **Set environment variables** in Netlify dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. **Deploy**

### Other Platforms

For other platforms (AWS, Google Cloud, etc.), make sure to:
1. Set the environment variables in your platform's configuration
2. Ensure the build process has access to `VITE_*` prefixed variables
3. Configure your platform to serve the built files

## Server Functions

The application includes Supabase Edge Functions in `/supabase/functions/server/`. To deploy these:

1. **Install Supabase CLI**:
   ```bash
   npm install -g supabase
   ```

2. **Login to Supabase**:
   ```bash
   supabase login
   ```

3. **Link your project**:
   ```bash
   supabase link --project-ref your-project-id
   ```

4. **Deploy functions**:
   ```bash
   supabase functions deploy server
   ```

5. **Set environment variables** for the function:
   ```bash
   supabase secrets set SUPABASE_URL=https://your-project-id.supabase.co
   supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```

## Build Configuration

If you're using a different build system, ensure:

1. **Environment variables** are properly injected at build time
2. **Static files** are served correctly
3. **Routing** is configured for single-page application (SPA)
4. **HTTPS** is enabled for wallet connections

## Testing Deployment

1. **Test wallet connection** - ensure Phantom wallet can connect
2. **Test store creation** - verify API calls work
3. **Test QR code scanning** - check URL parameter handling
4. **Test all user flows** - both store owner and customer paths

## Security Notes

- Never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code
- Use HTTPS in production for wallet security
- Set up proper CORS policies in Supabase
- Enable RLS (Row Level Security) policies in your database

## Support

If you encounter issues:
1. Check browser console for errors
2. Verify environment variables are set correctly
3. Ensure Supabase project is active and accessible
4. Test API endpoints directly if needed

The application is designed to work out-of-the-box with the included configuration, but following this guide will help you set up your own production environment.