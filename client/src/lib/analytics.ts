// Google Analytics 4 implementation for JamJar Pro
// Tracks conversion funnel, user behavior, and business metrics

interface GAEvent {
  action: string;
  category?: string;
  label?: string;
  value?: number;
}

interface GAUserProperties {
  user_type?: string;
  subscription_status?: string;
  signup_source?: string;
}

declare global {
  interface Window {
    gtag: (command: string, ...args: any[]) => void;
    dataLayer: any[];
  }
}

class Analytics {
  private measurementId: string;
  private isInitialized = false;
  private isProduction = false;

  constructor() {
    this.measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID || '';
    this.isProduction = import.meta.env.PROD;
    
    // Always initialize if measurement ID exists (both production and development)
    if (this.measurementId) {
      this.checkConsentAndInitialize();
    }
  }

  private async checkConsentAndInitialize() {
    // Check for stored consent
    const hasConsent = localStorage.getItem('analytics_consent') === 'granted';
    
    if (hasConsent) {
      this.initialize();
    } else {
      // Wait for DOM to be ready, then show consent banner
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.showConsentBanner());
      } else {
        // DOM is already ready
        setTimeout(() => this.showConsentBanner(), 100);
      }
    }
  }

  private showConsentBanner() {
    // Only show if not already shown
    if (document.getElementById('analytics-consent-banner')) return;
    
    console.log('[Analytics] Showing consent banner');
    
    const banner = document.createElement('div');
    banner.id = 'analytics-consent-banner';
    banner.style.cssText = `
      position: fixed !important;
      bottom: 20px !important;
      left: 20px !important;
      right: 20px !important;
      background: rgba(0, 0, 0, 0.95) !important;
      color: white !important;
      padding: 16px !important;
      border-radius: 8px !important;
      z-index: 999999 !important;
      font-size: 14px !important;
      display: flex !important;
      justify-content: space-between !important;
      align-items: center !important;
      gap: 16px !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3) !important;
      opacity: 1 !important;
      visibility: visible !important;
      transform: none !important;
      max-width: calc(100vw - 40px) !important;
      margin: 0 auto !important;
    `;
    
    banner.innerHTML = `
      <span style="flex: 1;">We use analytics to improve your experience. <a href="/privacy" style="color: #60a5fa; text-decoration: underline;">Privacy Policy</a></span>
      <div style="display: flex; gap: 8px; flex-shrink: 0;">
        <button id="analytics-accept" style="background: #3b82f6; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-size: 14px;">Accept</button>
        <button id="analytics-decline" style="background: transparent; color: white; border: 1px solid #6b7280; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-size: 14px;">Decline</button>
      </div>
    `;
    
    document.body.appendChild(banner);
    console.log('[Analytics] Banner added to DOM');
    
    document.getElementById('analytics-accept')?.addEventListener('click', () => {
      console.log('[Analytics] User accepted consent');
      localStorage.setItem('analytics_consent', 'granted');
      banner.remove();
      this.initialize();
    });
    
    document.getElementById('analytics-decline')?.addEventListener('click', () => {
      console.log('[Analytics] User declined consent');
      localStorage.setItem('analytics_consent', 'denied');
      banner.remove();
    });
  }

  private async initialize() {
    if (this.isInitialized || !this.measurementId) return;

    try {
      // Initialize dataLayer
      window.dataLayer = window.dataLayer || [];
      window.gtag = function() {
        window.dataLayer.push(arguments);
      };

      // Set consent mode first
      window.gtag('consent', 'default', {
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
      });

      // Configure initial gtag
      window.gtag('js', new Date());
      window.gtag('config', this.measurementId, {
        page_title: 'JamJar Pro',
        page_location: window.location.href,
        anonymize_ip: true,
        allow_google_signals: false, // Disabled for privacy
        send_page_view: false // We'll handle this manually
      });

      // Load GA4 script
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${this.measurementId}`;
      document.head.appendChild(script);

      this.isInitialized = true;
      console.log('[Analytics] Google Analytics initialized with consent:', this.measurementId);
    } catch (error) {
      console.error('[Analytics] Initialization failed:', error);
    }
  }

  // Core event tracking
  track(event: string, parameters: Record<string, any> = {}) {
    if (!this.isInitialized) return;

    window.gtag('event', event, {
      event_category: parameters.category || 'general',
      event_label: parameters.label,
      value: parameters.value,
      custom_parameter_1: parameters.custom_1,
      custom_parameter_2: parameters.custom_2,
      ...parameters
    });

    console.log('[Analytics] Event tracked:', event, parameters);
  }

  // Page view tracking
  pageView(pageName: string, pageTitle?: string) {
    if (!this.isInitialized) return;

    window.gtag('event', 'page_view', {
      page_title: pageTitle || pageName,
      page_location: window.location.href,
      page_path: window.location.pathname
    });

    console.log('[Analytics] Page view:', pageName);
  }

  // User identification and properties
  setUser(userId: string, properties: GAUserProperties = {}) {
    if (!this.isInitialized) return;

    // Set user ID for GA4
    window.gtag('config', this.measurementId, {
      user_id: userId
    });

    // Set user properties correctly for GA4
    window.gtag('set', 'user_properties', {
      user_type: properties.user_type,
      subscription_status: properties.subscription_status,
      signup_source: properties.signup_source
    });

    console.log('[Analytics] User set:', userId, properties);
  }

  // CONVERSION FUNNEL TRACKING

  // Landing page interactions
  trackHeroCTA(cta_type: 'get_started' | 'try_dashboard' | 'learn_more') {
    this.track('cta_click', {
      category: 'landing_page',
      label: `hero_${cta_type}`,
      location: 'hero_section'
    });
  }

  trackWaitlistSignup(source: string, role: string) {
    this.track('sign_up', {
      method: 'waitlist',
      category: 'conversion',
      source: source,
      user_type: role,
      value: 1 // Assign value to waitlist signups
    });
  }

  trackUserRegistration(method: string) {
    this.track('sign_up', {
      method: method,
      category: 'conversion',
      value: 10 // Higher value for actual registrations
    });
  }

  trackUserLogin() {
    this.track('login', {
      method: 'email',
      category: 'engagement'
    });
  }

  // USER BEHAVIOR IN APP

  trackGigCreated(gigType?: string) {
    this.track('create_gig', {
      category: 'user_action',
      gig_type: gigType,
      value: 1
    });
  }

  trackExpenseAdded(category?: string, hasReceipt: boolean = false) {
    this.track('add_expense', {
      category: 'user_action',
      expense_category: category,
      has_receipt: hasReceipt,
      value: 1
    });
  }

  trackInvoiceGenerated(invoiceType?: string) {
    this.track('generate_invoice', {
      category: 'user_action',
      invoice_type: invoiceType,
      value: 5 // Higher value for business features
    });
  }

  trackCalendarSync(provider: string) {
    this.track('calendar_sync', {
      category: 'integration',
      provider: provider,
      value: 3
    });
  }

  // ENGAGEMENT METRICS

  trackFeatureUsage(feature: string) {
    this.track('feature_usage', {
      category: 'engagement',
      feature_name: feature
    });
  }

  trackSessionDuration(duration: number) {
    this.track('session_duration', {
      category: 'engagement',
      value: Math.round(duration / 1000) // Convert to seconds
    });
  }

  trackError(error: string, location?: string) {
    this.track('exception', {
      category: 'error',
      description: error,
      location: location,
      fatal: false
    });
  }

  // BUSINESS METRICS (Future subscription tracking)

  trackSubscriptionUpgrade(plan: string, value: number) {
    this.track('purchase', {
      transaction_id: `sub_${Date.now()}`,
      value: value,
      currency: 'USD',
      items: [{
        item_id: plan,
        item_name: `JamJar Pro ${plan}`,
        category: 'subscription',
        quantity: 1,
        price: value
      }]
    });
  }

  // SCROLL AND ENGAGEMENT TRACKING

  trackScrollDepth(depth: number, page: string) {
    this.track('scroll', {
      category: 'engagement',
      label: page,
      value: depth,
      scroll_depth: depth
    });
  }

  trackTimeOnPage(duration: number, page: string) {
    this.track('timing_complete', {
      name: 'time_on_page',
      value: duration,
      category: 'engagement',
      label: page
    });
  }

  // CONVERSION GOALS

  trackGoalCompletion(goal: string, value?: number) {
    this.track('conversion', {
      send_to: `${this.measurementId}/${goal}`,
      value: value || 1
    });
  }

  // Enhanced e-commerce for future use
  trackPurchaseIntent(item: string) {
    this.track('begin_checkout', {
      category: 'ecommerce',
      currency: 'USD',
      value: 0,
      items: [{
        item_id: item,
        item_name: item,
        category: 'subscription'
      }]
    });
  }
}

// Export singleton instance
export const analytics = new Analytics();

// Convenience functions for common tracking
export const trackPageView = (page: string, title?: string) => analytics.pageView(page, title);
export const trackEvent = (event: string, params?: Record<string, any>) => analytics.track(event, params);
export const trackUser = (userId: string, props?: GAUserProperties) => analytics.setUser(userId, props);

// Export for external use
export default analytics;