# PostPilot UI Design

*Automatically synced with your [v0.app](https://v0.app) deployments*

[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com/nathans-projects-7874ef98/v0-post-pilot-ui-design)
[![Built with v0](https://img.shields.io/badge/Built%20with-v0.app-black?style=for-the-badge)](https://v0.app/chat/tNOIJUJ1CDg)

## Overview

This repository will stay in sync with your deployed chats on [v0.app](https://v0.app).
Any changes you make to your deployed app will be automatically pushed to this repository from [v0.app](https://v0.app).

## Deployment

Your project is live at:

**[https://vercel.com/nathans-projects-7874ef98/v0-post-pilot-ui-design](https://vercel.com/nathans-projects-7874ef98/v0-post-pilot-ui-design)**

## Build your app

Continue building your app on:

**[https://v0.app/chat/tNOIJUJ1CDg](https://v0.app/chat/tNOIJUJ1CDg)**

## How It Works

1. Create and modify your project using [v0.app](https://v0.app)
2. Deploy your chats from the v0 interface
3. Changes are automatically pushed to this repository
4. Vercel deploys the latest version from this repository

## Stripe Payment Integration

This application includes Stripe payment integration for subscription management. To set up Stripe:

### Environment Variables

Add the following environment variables to your `.env.local` file:

```env
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Stripe Price ID for Pro plan (replace with your actual price ID)
NEXT_PUBLIC_STRIPE_PRICE_ID_PRO=price_...
```

### Setup Steps

1. **Create a Stripe Account**: Sign up at [stripe.com](https://stripe.com)

2. **Get API Keys**: 
   - Go to Stripe Dashboard > Developers > API keys
   - Copy your Publishable key and Secret key
   - Use test keys for development

3. **Create Products and Prices**:
   - Go to Stripe Dashboard > Products
   - Create your Pro subscription product
   - Copy the Price ID and add it to `NEXT_PUBLIC_STRIPE_PRICE_ID_PRO` in your environment variables

4. **Set up Webhooks**:
   - Go to Stripe Dashboard > Developers > Webhooks
   - Add endpoint: `https://yourdomain.com/api/stripe/webhook`
   - Select events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_succeeded`, `invoice.payment_failed`
   - Copy the webhook signing secret to `STRIPE_WEBHOOK_SECRET`

5. **Enable Billing Portal** (optional):
   - Go to Stripe Dashboard > Settings > Billing > Customer portal
   - Configure the portal settings
   - The portal allows customers to manage their subscriptions

### Features

- **Checkout Sessions**: Users can subscribe to plans via Stripe Checkout
- **Subscription Management**: View and manage subscriptions in the Billing page
- **Webhook Handling**: Automatic subscription status updates via webhooks
- **Customer Portal**: Users can manage billing, update payment methods, and cancel subscriptions

### Usage

1. Navigate to `/dashboard/billing` to view available plans
2. Click "Subscribe" on a plan to start checkout
3. After successful payment, subscription status is automatically updated
4. Users can manage their subscription via the "Manage Billing" button