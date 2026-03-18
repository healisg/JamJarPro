import Stripe from "stripe";
import type { Request, Response } from "express";
import { storage } from "./storage";
import type { User } from "../shared/schema";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-03-31.basil",
});

export const STRIPE_PRICE_IDS = {
  pro: process.env.STRIPE_PRO_PRICE_ID || 'price_pro_placeholder',
  manager: process.env.STRIPE_MANAGER_PRICE_ID || 'price_manager_placeholder',
};

export async function createCheckoutSession(req: Request, res: Response) {
  if (!req.isAuthenticated()) {
    return res.sendStatus(401);
  }

  const { priceId, plan } = req.body;
  const user = req.user as User;

  if (!user.email) {
    return res.status(400).json({ error: 'User email is required' });
  }

  try {
    let customerId = user.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.fullName || user.username,
        metadata: {
          userId: user.id.toString(),
        },
      });
      customerId = customer.id;
      await storage.updateUserStripeInfo(user.id, { stripeCustomerId: customerId });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${process.env.REPL_SLUG ? `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}` : 'http://localhost:5000'}/subscription?success=true`,
      cancel_url: `${process.env.REPL_SLUG ? `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}` : 'http://localhost:5000'}/pricing`,
      metadata: {
        userId: user.id.toString(),
        plan,
      },
      subscription_data: {
        metadata: {
          userId: user.id.toString(),
          plan,
        },
      },
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (error: any) {
    console.error('Error creating checkout session:', error);
    res.status(500).json({ error: error.message });
  }
}

export async function handleWebhook(req: Request, res: Response) {
  const sig = req.headers['stripe-signature'];

  if (!sig) {
    return res.status(400).send('Missing stripe-signature header');
  }

  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.error('Missing STRIPE_WEBHOOK_SECRET');
    return res.status(500).send('Webhook secret not configured');
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutSessionCompleted(session);
        break;
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionUpdate(subscription);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionDeleted(subscription);
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        await handleInvoicePaymentSucceeded(invoice);
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        await handleInvoicePaymentFailed(invoice);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error: any) {
    console.error('Error handling webhook:', error);
    res.status(500).json({ error: error.message });
  }
}

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId;
  const plan = session.metadata?.plan;

  if (!userId) {
    console.error('No userId in session metadata');
    return;
  }

  const subscriptionId = session.subscription as string;

  if (subscriptionId) {
    await storage.updateUserStripeInfo(parseInt(userId), {
      stripeSubscriptionId: subscriptionId,
      stripeCustomerId: session.customer as string,
      subscriptionStatus: 'active',
    });
    
    // Update subscription tier separately
    await storage.updateUser(parseInt(userId), {
      subscriptionTier: plan as any,
    });
  }
}

async function handleSubscriptionUpdate(subscription: Stripe.Subscription) {
  const userId = subscription.metadata?.userId;

  if (!userId) {
    const customer = await stripe.customers.retrieve(subscription.customer as string);
    if ('deleted' in customer || !customer.metadata?.userId) {
      console.error('No userId found in subscription or customer metadata');
      return;
    }
  }

  const plan = subscription.metadata?.plan || 'pro';
  const status = subscription.status;

  let subscriptionStatus: User['subscriptionStatus'] = 'active';
  if (status === 'past_due') {
    subscriptionStatus = 'past_due';
  } else if (status === 'canceled' || status === 'unpaid') {
    subscriptionStatus = 'cancelled';
  } else if (status === 'trialing') {
    subscriptionStatus = 'free_trial';
  }

  const endDate = (subscription as any).current_period_end
    ? new Date((subscription as any).current_period_end * 1000)
    : undefined;

  await storage.updateUserStripeInfo(parseInt(userId || subscription.metadata?.userId!), {
    stripeSubscriptionId: subscription.id,
    subscriptionStatus,
    subscriptionEndDate: endDate,
  });
  
  // Update subscription tier separately
  await storage.updateUser(parseInt(userId || subscription.metadata?.userId!), {
    subscriptionTier: plan as any,
  });
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const userId = subscription.metadata?.userId;

  if (!userId) {
    console.error('No userId in subscription metadata');
    return;
  }

  await storage.updateUserStripeInfo(parseInt(userId), {
    subscriptionStatus: 'cancelled',
    stripeSubscriptionId: undefined,
  });
  
  // Update subscription tier separately
  await storage.updateUser(parseInt(userId), {
    subscriptionTier: 'free',
  });
}

async function handleInvoicePaymentSucceeded(invoice: Stripe.Invoice) {
  const subscriptionId = (invoice as any).subscription as string;

  if (!subscriptionId) {
    return;
  }

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  await handleSubscriptionUpdate(subscription);
}

async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  const subscriptionId = (invoice as any).subscription as string;

  if (!subscriptionId) {
    return;
  }

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const userId = subscription.metadata?.userId;

  if (!userId) {
    console.error('No userId in subscription metadata');
    return;
  }

  await storage.updateUserStripeInfo(parseInt(userId), {
    subscriptionStatus: 'past_due',
  });
}

export async function createCustomerPortalSession(req: Request, res: Response) {
  if (!req.isAuthenticated()) {
    return res.sendStatus(401);
  }

  const user = req.user as User;

  if (!user.stripeCustomerId) {
    return res.status(400).json({ error: 'No Stripe customer ID found' });
  }

  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${process.env.REPL_SLUG ? `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}` : 'http://localhost:5000'}/subscription`,
    });

    res.json({ url: session.url });
  } catch (error: any) {
    console.error('Error creating portal session:', error);
    res.status(500).json({ error: error.message });
  }
}
