
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SuccessNotification } from '@/components/ui/success-notification';
import { ArrowRight } from 'lucide-react';

export function WaitlistForm() {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Artist');
  const [showNotification, setShowNotification] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Handle waitlist signup here
      console.log('Waitlist signup:', { email, role });
      
      // Show success notification
      setShowNotification(true);
      
      // Reset form
      setEmail('');
      setRole('Artist');
    } catch (error) {
      console.error('Waitlist signup failed:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseNotification = () => {
    setShowNotification(false);
  };

  return (
    <>
      <div className="w-full max-w-2xl mx-auto">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 sm:gap-2">
          <Input
            type="email"
            placeholder="you@artistmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1 h-12 rounded-full bg-white border-gray-200 px-4 text-gray-900 placeholder:text-gray-500"
            required
            disabled={isSubmitting}
          />
          
          <Select value={role} onValueChange={setRole} disabled={isSubmitting}>
            <SelectTrigger className="w-full sm:w-32 h-12 rounded-full bg-white border-gray-200 px-4 text-[#6b7280]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Artist">Artist</SelectItem>
              <SelectItem value="Band">Band</SelectItem>
              <SelectItem value="Manager">Manager</SelectItem>
              <SelectItem value="Producer">Producer</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
          
          <Button
            type="submit"
            disabled={isSubmitting}
            className="justify-center text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 py-2 h-12 px-6 rounded-full hover:bg-gray-800 flex items-center gap-2 whitespace-nowrap bg-[#ffffff] text-[#000000]"
          >
            {isSubmitting ? 'Joining...' : 'Join the waitlist'}
            {!isSubmitting && <ArrowRight className="w-4 h-4" />}
          </Button>
        </form>
        
        <p className="text-center text-sm text-gray-500 mt-3">
          Early access rolling out soon • No spam, unsubscribe anytime
        </p>
      </div>

      <SuccessNotification
        isVisible={showNotification}
        onClose={handleCloseNotification}
        title="Welcome to JamJar Pro!"
        message="Thanks for joining our waitlist! We'll notify you as soon as early access is available. Get ready to take control of your music career."
      />
    </>
  );
}
