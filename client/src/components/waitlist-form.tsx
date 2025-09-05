import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowRight } from 'lucide-react';

export function WaitlistForm() {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Artist');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle waitlist signup here
    console.log('Waitlist signup:', { email, role });
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 sm:gap-2">
        <Input
          type="email"
          placeholder="you@artistmail.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 h-12 rounded-full bg-white border-gray-200 px-4 text-gray-900 placeholder:text-gray-500"
          required
        />
        
        <Select value={role} onValueChange={setRole}>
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
          className="justify-center text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 py-2 h-12 px-6 rounded-full hover:bg-gray-800 flex items-center gap-2 whitespace-nowrap bg-[#ffffff] text-[#000000]"
        >
          Join the waitlist
          <ArrowRight className="w-4 h-4" />
        </Button>
      </form>
      
      <p className="text-center text-sm text-gray-500 mt-3">
        Early access rolling out soon • No spam, unsubscribe anytime
      </p>
    </div>
  );
}