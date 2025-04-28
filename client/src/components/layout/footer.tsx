import { JamJarLogo } from "@/components/ui/jamjar-logo";
import { Link } from "wouter";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-border py-6 px-6">
      <div className="flex flex-col lg:flex-row justify-between items-center">
        <div className="flex items-center mb-4 lg:mb-0">
          <JamJarLogo size={24} />
          <span className="ml-2 text-sm text-muted-foreground">
            © {currentYear} JamJar. All rights reserved.
          </span>
        </div>
        
        <div className="flex flex-wrap justify-center space-x-4">
          <Link 
            href="/privacy" 
            className="text-sm text-muted-foreground hover:text-primary transition-colors duration-200"
          >
            Privacy Policy
          </Link>
          <Link 
            href="/terms" 
            className="text-sm text-muted-foreground hover:text-primary transition-colors duration-200"
          >
            Terms of Service
          </Link>
          <Link 
            href="/help" 
            className="text-sm text-muted-foreground hover:text-primary transition-colors duration-200"
          >
            Help Center
          </Link>
          <Link 
            href="/contact" 
            className="text-sm text-muted-foreground hover:text-primary transition-colors duration-200"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </footer>
  );
}
