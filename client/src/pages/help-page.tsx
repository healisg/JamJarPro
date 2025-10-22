import { useLocation } from "wouter";
import { ArrowLeft, BookOpen, HelpCircle, PlayCircle, FileText, Mail, Calendar, DollarSign, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function HelpPage() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      <div className="max-w-5xl mx-auto px-4 py-8">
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
          
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4" data-testid="text-help-title">Help Center</h1>
          <p className="text-gray-600 dark:text-gray-400" data-testid="text-help-subtitle">
            Everything you need to know about using JamJar Pro
          </p>
        </div>

        {/* Quick Start Guide */}
        <div className="bg-gradient-to-br from-violet-50 to-fuchsia-50 dark:from-violet-950/30 dark:to-fuchsia-950/30 rounded-lg border border-violet-200 dark:border-violet-800 p-6 mb-8">
          <div className="flex items-start space-x-4">
            <PlayCircle className="w-8 h-8 text-violet-600 dark:text-violet-400 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3" data-testid="text-getting-started">Getting Started</h2>
              <ol className="space-y-3 text-gray-700 dark:text-gray-300">
                <li className="flex items-start">
                  <span className="font-semibold mr-2 text-violet-600 dark:text-violet-400">1.</span>
                  <span><strong>Create your account</strong> - Sign up at /auth and complete your profile with your music genre and professional details</span>
                </li>
                <li className="flex items-start">
                  <span className="font-semibold mr-2 text-violet-600 dark:text-violet-400">2.</span>
                  <span><strong>Add your first gig</strong> - Go to Gigs and click "Add Gig" to start tracking your performances</span>
                </li>
                <li className="flex items-start">
                  <span className="font-semibold mr-2 text-violet-600 dark:text-violet-400">3.</span>
                  <span><strong>Track expenses</strong> - Record business expenses in the Expenses section and mark them as tax-deductible</span>
                </li>
                <li className="flex items-start">
                  <span className="font-semibold mr-2 text-violet-600 dark:text-violet-400">4.</span>
                  <span><strong>Connect your calendar</strong> - Sync with Google Calendar to keep all your bookings in one place</span>
                </li>
                <li className="flex items-start">
                  <span className="font-semibold mr-2 text-violet-600 dark:text-violet-400">5.</span>
                  <span><strong>Generate invoices</strong> - Use the Documents section to create professional invoices for your clients</span>
                </li>
              </ol>
            </div>
          </div>
        </div>

        {/* Feature Guide Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-6">
            <Calendar className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-3" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Gig Management</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
              Track all your performances, set rates, manage venues, and avoid booking conflicts with intelligent conflict detection.
            </p>
            <Button variant="outline" size="sm" onClick={() => navigate("/gigs")} data-testid="button-go-to-gigs">
              Go to Gigs
            </Button>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-6">
            <ReceiptText className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mb-3" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Expense Tracking</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
              Record business expenses, upload receipts, categorize spending, and mark items as tax-deductible for easy tax filing.
            </p>
            <Button variant="outline" size="sm" onClick={() => navigate("/expenses")} data-testid="button-go-to-expenses">
              Go to Expenses
            </Button>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-6">
            <FileText className="w-8 h-8 text-purple-600 dark:text-purple-400 mb-3" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Invoice Generation</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
              Create professional invoices with your branding, track payment status, and export as PDF for clients.
            </p>
            <Button variant="outline" size="sm" onClick={() => navigate("/documents")} data-testid="button-go-to-documents">
              Go to Documents
            </Button>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-6">
            <DollarSign className="w-8 h-8 text-amber-600 dark:text-amber-400 mb-3" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Tax Insights</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
              View tax-deductible expenses, quarterly estimates, and tax health score to stay prepared for tax season.
            </p>
            <Button variant="outline" size="sm" onClick={() => navigate("/taxes")} data-testid="button-go-to-taxes">
              Go to Taxes
            </Button>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-6">
            <HelpCircle className="w-6 h-6 text-gray-700 dark:text-gray-300" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Frequently Asked Questions</h2>
          </div>

          <Accordion type="single" collapsible className="w-full space-y-2">
            <AccordionItem value="item-1" className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 px-6">
              <AccordionTrigger className="text-left font-semibold hover:no-underline" data-testid="accordion-trigger-add-gig">
                How do I add a new gig?
              </AccordionTrigger>
              <AccordionContent className="text-gray-600 dark:text-gray-400" data-testid="accordion-content-add-gig">
                Navigate to the Gigs page from the sidebar, then click the "Add Gig" button. Fill in the gig details including 
                venue name, date, time, and payment amount. JamJar Pro will automatically check for scheduling conflicts with 
                your existing gigs.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-2" className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 px-6">
              <AccordionTrigger className="text-left font-semibold hover:no-underline" data-testid="accordion-trigger-tax-deductible">
                Can I mark expenses as tax-deductible?
              </AccordionTrigger>
              <AccordionContent className="text-gray-600 dark:text-gray-400" data-testid="accordion-content-tax-deductible">
                Yes! When viewing your expenses list, you'll see a toggle switch next to each expense. Click it to mark an expense 
                as tax-deductible. These expenses will appear in your Tax Dashboard with a green "Tax OK" badge and count toward 
                your deductions.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-3" className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 px-6">
              <AccordionTrigger className="text-left font-semibold hover:no-underline" data-testid="accordion-trigger-google-calendar">
                How do I sync with Google Calendar?
              </AccordionTrigger>
              <AccordionContent className="text-gray-600 dark:text-gray-400" data-testid="accordion-content-google-calendar">
                Go to the Calendar page and click "Connect Google Calendar". You'll be prompted to authorize JamJar Pro to access 
                your Google Calendar. Once connected, you can export your gigs to Google Calendar or import calendar events as gigs.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-4" className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 px-6">
              <AccordionTrigger className="text-left font-semibold hover:no-underline" data-testid="accordion-trigger-subscription-tiers">
                What's the difference between the subscription tiers?
              </AccordionTrigger>
              <AccordionContent className="text-gray-600 dark:text-gray-400" data-testid="accordion-content-subscription-tiers">
                <ul className="list-disc pl-5 space-y-2">
                  <li><strong>Free:</strong> Up to 5 gigs, basic expense tracking, simple dashboard</li>
                  <li><strong>Pro ($9.99/month):</strong> Unlimited gigs, full expense tracking, financial reports, data export, 
                  tax insights, and priority support</li>
                  <li><strong>Manager ($15.99/month):</strong> All Pro features plus multi-artist dashboard for managing up to 
                  10 artists, collaborative tools, and dedicated account manager</li>
                </ul>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-5" className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 px-6">
              <AccordionTrigger className="text-left font-semibold hover:no-underline" data-testid="accordion-trigger-export-data">
                Can I export my data?
              </AccordionTrigger>
              <AccordionContent className="text-gray-600 dark:text-gray-400" data-testid="accordion-content-export-data">
                Yes! You can export your gigs as an iCal (.ics) file from the Calendar page, which can be imported into any 
                calendar application. Invoice PDFs can be generated from the Documents page. Additional export formats are 
                coming in future updates.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-6" className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 px-6">
              <AccordionTrigger className="text-left font-semibold hover:no-underline" data-testid="accordion-trigger-data-security">
                Is my data secure?
              </AccordionTrigger>
              <AccordionContent className="text-gray-600 dark:text-gray-400" data-testid="accordion-content-data-security">
                Absolutely. We use industry-standard encryption for all data transmission and storage. Your payment information 
                is processed securely through Stripe and never stored on our servers. Read our Privacy Policy for more details 
                about how we protect your data.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-7" className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 px-6">
              <AccordionTrigger className="text-left font-semibold hover:no-underline" data-testid="accordion-trigger-taxes">
                Can JamJar Pro handle my taxes?
              </AccordionTrigger>
              <AccordionContent className="text-gray-600 dark:text-gray-400" data-testid="accordion-content-taxes">
                JamJar Pro provides helpful tax insights and organizes your tax-deductible expenses, but we are not tax 
                professionals. The tax calculations and quarterly estimates are informational tools only. Always consult with 
                a qualified accountant or tax professional for your specific situation.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-8" className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 px-6">
              <AccordionTrigger className="text-left font-semibold hover:no-underline" data-testid="accordion-trigger-cancel-subscription">
                What happens if I cancel my subscription?
              </AccordionTrigger>
              <AccordionContent className="text-gray-600 dark:text-gray-400" data-testid="accordion-content-cancel-subscription">
                You can cancel your subscription at any time from your Profile settings. You'll continue to have access to premium 
                features until the end of your current billing period. After that, your account will revert to the Free tier with 
                limited features, but your data will be preserved.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Need More Help */}
        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/30 dark:to-cyan-950/30 rounded-lg border border-blue-200 dark:border-blue-800 p-8 text-center">
          <BookOpen className="w-12 h-12 text-blue-600 dark:text-blue-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-3">Still Need Help?</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-2xl mx-auto">
            Can't find what you're looking for? Our support team is here to help. Send us a message and we'll 
            get back to you within 24 hours.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              onClick={() => navigate("/contact")}
              className="bg-blue-600 hover:bg-blue-700 text-white"
              data-testid="button-contact-support"
            >
              <Mail className="w-4 h-4 mr-2" />
              Contact Support
            </Button>
            <Button
              variant="outline"
              onClick={() => window.location.href = "mailto:hello@jamjarpro.com"}
              data-testid="button-email-direct"
            >
              Email hello@jamjarpro.com
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
