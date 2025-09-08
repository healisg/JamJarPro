import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PrivacyPage() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <Button
            onClick={() => navigate("/")}
            variant="ghost"
            className="mb-4 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
          
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Privacy Policy</h1>
          <p className="text-sm text-gray-500">Last updated: {new Date().toLocaleDateString()}</p>
        </div>

        <div className="prose prose-gray max-w-none">
          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-4">1. Information We Collect</h2>
          <p className="text-gray-700 mb-4">
            When you join our waitlist, we collect:
          </p>
          <ul className="list-disc pl-6 text-gray-700 mb-6">
            <li>Your email address</li>
            <li>Your role (Artist, Manager, Venue, etc.)</li>
            <li>The date and time you joined our waitlist</li>
          </ul>

          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-4">2. How We Use Your Information</h2>
          <p className="text-gray-700 mb-4">
            We use your information to:
          </p>
          <ul className="list-disc pl-6 text-gray-700 mb-6">
            <li>Notify you when JamJar Pro becomes available</li>
            <li>Send you updates about new features and improvements</li>
            <li>Provide you with early access to the platform</li>
            <li>Understand our user base and improve our product</li>
          </ul>

          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-4">3. Data Storage and Security</h2>
          <p className="text-gray-700 mb-6">
            Your data is stored securely in our database. We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-4">4. Your Rights</h2>
          <p className="text-gray-700 mb-4">
            Under GDPR and other applicable data protection laws, you have the right to:
          </p>
          <ul className="list-disc pl-6 text-gray-700 mb-6">
            <li>Access your personal data</li>
            <li>Rectify inaccurate personal data</li>
            <li>Erase your personal data</li>
            <li>Object to processing of your personal data</li>
            <li>Data portability</li>
            <li>Withdraw consent at any time</li>
          </ul>

          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-4">5. Unsubscribing</h2>
          <p className="text-gray-700 mb-6">
            You can unsubscribe from our waitlist at any time by clicking the unsubscribe link in any email we send you, or by contacting us directly at hello@jamjarpro.com.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-4">6. Data Sharing</h2>
          <p className="text-gray-700 mb-6">
            We do not sell, trade, or share your personal information with third parties without your consent, except as described in this privacy policy or as required by law.
          </p>

          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-4">7. Contact Us</h2>
          <p className="text-gray-700 mb-6">
            If you have any questions about this Privacy Policy or wish to exercise your rights, please contact us at:
          </p>
          <div className="bg-gray-50 p-4 rounded-lg mb-8">
            <p className="text-gray-700">
              <strong>Email:</strong> hello@jamjarpro.com<br />
              <strong>Subject:</strong> Privacy Policy Inquiry
            </p>
          </div>

          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-4">8. Changes to This Policy</h2>
          <p className="text-gray-700 mb-6">
            We may update this Privacy Policy from time to time. Any changes will be posted on this page with an updated revision date.
          </p>
        </div>
      </div>
    </div>
  );
}