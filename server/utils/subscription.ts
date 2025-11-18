import type { User } from "../../shared/schema";

export type SubscriptionTier = 'free' | 'pro' | 'manager';

export const TIER_LIMITS = {
  free: {
    maxGigs: 5,
    maxCollaborators: 0,
    maxArtists: 1,
    features: ['basic_expense_tracking', 'simple_dashboard', 'community_support'],
  },
  pro: {
    maxGigs: Infinity,
    maxCollaborators: 1,
    maxArtists: 1,
    features: [
      'unlimited_gigs',
      'advanced_expense_tracking',
      'financial_reports',
      'data_export',
      'multi_user_access',
      'priority_support',
      'advanced_dashboard',
    ],
  },
  manager: {
    maxGigs: Infinity,
    maxCollaborators: Infinity,
    maxArtists: 10,
    features: [
      'unlimited_gigs',
      'advanced_expense_tracking',
      'financial_reports',
      'data_export',
      'multi_artist_dashboard',
      'collaborative_calendar',
      'financial_overview_all_artists',
      'document_repository',
      'task_assignment',
      'permission_controls',
      'advanced_reporting',
      'dedicated_account_manager',
    ],
  },
};

export function getUserTier(user: User): SubscriptionTier {
  return (user.subscriptionTier as SubscriptionTier) || 'free';
}

export function canCreateGig(user: User, currentGigCount: number): boolean {
  const tier = getUserTier(user);
  const limit = TIER_LIMITS[tier].maxGigs;
  return currentGigCount < limit;
}

export function canAddCollaborator(user: User, currentCollaboratorCount: number): boolean {
  const tier = getUserTier(user);
  const limit = TIER_LIMITS[tier].maxCollaborators;
  return currentCollaboratorCount < limit;
}

export function hasFeature(user: User, feature: string): boolean {
  const tier = getUserTier(user);
  return TIER_LIMITS[tier].features.includes(feature);
}

export function getTierName(tier: SubscriptionTier): string {
  const names: Record<SubscriptionTier, string> = {
    free: 'Free',
    pro: 'JamJar Pro',
    manager: 'Manager',
  };
  return names[tier];
}

export function getTierPrice(tier: SubscriptionTier): string {
  const prices: Record<SubscriptionTier, string> = {
    free: '£0',
    pro: '£9.99',
    manager: '£15.99',
  };
  return prices[tier];
}
