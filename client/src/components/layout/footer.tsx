import { EditorialWordmark } from "@/components/ui/editorial-wordmark";
import { Link } from "wouter";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-border bg-card py-4 px-8">
      <div className="flex flex-col lg:flex-row justify-between items-center">
        <div className="flex items-center mb-4 lg:mb-0 gap-3">
          <EditorialWordmark size="sm" />
          <span className="text-xs text-muted-foreground">
            © {currentYear} JamJar Pro. All rights reserved.
          </span>
        </div>
        
        <div className="flex flex-wrap justify-center space-x-5">
          <Link 
            href="/privacy" 
            className="text-xs text-muted-foreground hover:text-primary transition-colors duration-200"
          >
            Privacy
          </Link>
          <Link 
            href="/terms" 
            className="text-xs text-muted-foreground hover:text-primary transition-colors duration-200"
          >
            Terms
          </Link>
          <Link 
            href="/help" 
            className="text-xs text-muted-foreground hover:text-primary transition-colors duration-200"
          >
            Help
          </Link>
          <Link 
            href="/contact" 
            className="text-xs text-muted-foreground hover:text-primary transition-colors duration-200"
          >
            Contact
          </Link>
        </div>
      </div>
    </footer>
  );
}
