import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function TermsPage() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <Button
            onClick={() => navigate("/")}
            variant="ghost"
            className="mb-4 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
            data-testid="button-back-to-home"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
          
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4" data-testid="text-terms-title">Terms of Service</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400" data-testid="text-last-updated">Last updated: {new Date().toLocaleDateString()}</p>
          <p className="text-sm text-amber-600 dark:text-amber-500 mt-2 font-medium" data-testid="text-alpha-notice">Alpha Version - Terms Subject to Change</p>
        </div>

        <div className="prose prose-gray dark:prose-invert max-w-none">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4" data-testid="text-section-acceptance">1. Acceptance of Terms</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6" data-testid="text-acceptance-intro">
            By accessing and using JamJar Pro ("the Service"), you accept and agree to be bound by these Terms of Service. 
            If you do not agree to these terms, please do not use the Service.
          </p>
          <p className="text-gray-700 dark:text-gray-300 mb-6" data-testid="text-alpha-disclaimer">
            <strong>Alpha Version Notice:</strong> JamJar Pro is currently in alpha testing. Features may change, and the Service 
            may experience downtime or data loss. We recommend maintaining backup copies of important data.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4" data-testid="text-section-service">2. Description of Service</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            JamJar Pro provides musicians with tools to manage their professional music business, including:
          </p>
          <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 mb-6">
            <li>Gig and booking management</li>
            <li>Expense and income tracking</li>
            <li>Invoice generation</li>
            <li>Calendar integration</li>
            <li>Financial reporting and tax insights</li>
            <li>Budget planning</li>
          </ul>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4" data-testid="text-section-accounts">3. User Accounts</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            To use JamJar Pro, you must:
          </p>
          <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 mb-6">
            <li>Provide accurate and complete registration information</li>
            <li>Maintain the security of your account credentials</li>
            <li>Be at least 18 years old or have parental consent</li>
            <li>Use the Service only for lawful purposes</li>
            <li>Not share your account with others</li>
          </ul>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            You are responsible for all activities that occur under your account.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4" data-testid="text-section-payment">4. Subscription and Payment</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-4" data-testid="text-subscription-tiers-intro">
            JamJar Pro offers multiple subscription tiers:
          </p>
          <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 mb-6" data-testid="list-subscription-tiers">
            <li><strong>Free Tier:</strong> Limited features with 5 gig entries</li>
            <li><strong>Pro Tier:</strong> Full features at $9.99/month with 30-day free trial</li>
            <li><strong>Manager Tier:</strong> Advanced collaboration features at $15.99/month</li>
          </ul>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            Payment processing is handled securely through Stripe. By subscribing to a paid tier, you authorize us to charge 
            your payment method on a recurring basis. You may cancel your subscription at any time, and you will retain access 
            to premium features until the end of your current billing period.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4">5. Free Trial</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            Pro tier users receive a 30-day free trial with full access to all features. No payment information is required 
            during the trial period. We will notify you before your trial ends.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4">6. User Content and Data</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            You retain ownership of all data you upload to JamJar Pro, including gig information, expenses, invoices, and 
            receipts. We use your data solely to provide the Service to you. You grant us a limited license to use your 
            data to operate and improve the Service.
          </p>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            <strong>Alpha Version Data:</strong> During alpha testing, we cannot guarantee data persistence. Please maintain 
            backups of critical information.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4">7. Tax and Financial Information</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            JamJar Pro provides tax insights and financial reports as informational tools only. We are not tax professionals 
            or financial advisors. The tax calculations and suggestions provided by the Service should not be considered 
            professional tax or financial advice. Always consult with qualified tax professionals and accountants for your 
            specific situation.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4">8. Prohibited Uses</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            You agree not to:
          </p>
          <ul className="list-disc pl-6 text-gray-700 dark:text-gray-300 mb-6">
            <li>Use the Service for any illegal purpose</li>
            <li>Attempt to gain unauthorized access to any part of the Service</li>
            <li>Upload malicious code or viruses</li>
            <li>Harass, abuse, or harm other users</li>
            <li>Scrape or copy content without permission</li>
            <li>Reverse engineer or decompile the Service</li>
            <li>Use automated tools to access the Service without authorization</li>
          </ul>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4">9. Intellectual Property</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            The JamJar Pro name, logo, and all associated design elements are our intellectual property. You may not use 
            our branding without written permission.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4">10. Service Availability</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            We strive to maintain 99% uptime, but we do not guarantee uninterrupted access to the Service. We may perform 
            maintenance, updates, or experience technical issues that temporarily limit availability. During alpha testing, 
            expect occasional downtime and service interruptions.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4">11. Termination</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            We reserve the right to suspend or terminate your account if you violate these Terms of Service. You may 
            terminate your account at any time through your profile settings or by contacting support at hello@jamjarpro.com.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4">12. Limitation of Liability</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            To the maximum extent permitted by law, JamJar Pro and its creators shall not be liable for any indirect, 
            incidental, special, consequential, or punitive damages resulting from your use of or inability to use the Service. 
            This includes, but is not limited to, data loss, lost profits, or business interruption.
          </p>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            Our total liability for any claims related to the Service shall not exceed the amount you paid us in the 
            12 months preceding the claim.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4">13. Disclaimer of Warranties</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            The Service is provided "as is" and "as available" without warranties of any kind, either express or implied. 
            We do not warrant that the Service will be error-free, secure, or continuously available.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4">14. Changes to Terms</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            We may update these Terms of Service from time to time. We will notify you of significant changes via email 
            or through the Service. Your continued use of the Service after changes are posted constitutes acceptance of 
            the new terms.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4">15. Governing Law</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6">
            These Terms shall be governed by and construed in accordance with the laws of the jurisdiction in which 
            JamJar Pro operates, without regard to conflict of law principles.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-8 mb-4" data-testid="text-section-contact">16. Contact Information</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-6" data-testid="text-contact-intro">
            For questions about these Terms of Service, please contact us at:
          </p>
          <p className="text-gray-700 dark:text-gray-300 mb-2" data-testid="text-contact-email">
            <strong>Email:</strong> hello@jamjarpro.com
          </p>
          <p className="text-gray-700 dark:text-gray-300 mb-6" data-testid="text-contact-support">
            <strong>Support:</strong> Via the contact form at /contact
          </p>

          <div className="mt-12 p-6 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800" data-testid="card-alpha-acknowledgment">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              <strong>Alpha Version Acknowledgment:</strong>
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400" data-testid="text-alpha-acknowledgment">
              By using JamJar Pro during the alpha testing phase, you acknowledge that the Service is under active 
              development and may contain bugs, errors, or incomplete features. You agree to provide feedback and 
              report issues to help us improve the Service. Thank you for being an early adopter!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
