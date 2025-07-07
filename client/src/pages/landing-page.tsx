
import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { HeroSection } from "@/components/ui/hero-section-dark";
import { Button } from "@/components/ui/button";
import { JamJarLogo } from "@/components/ui/jamjar-logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Music, 
  Calendar, 
  DollarSign, 
  FileText, 
  TrendingUp, 
  Users, 
  Clock,
  CheckCircle,
  ArrowRight,
  Star,
  Zap,
  Target,
  Coffee,
  Moon,
  Sun
} from "lucide-react";

export default function LandingPage() {
  const [, setLocation] = useLocation();

  const handleGetStarted = () => {
    setLocation("/auth");
  };

  const painPoints = [
    {
      icon: <Clock className="h-6 w-6 text-red-500" />,
      title: "Late nights, racing thoughts",
      description: "Staring at the ceiling, replaying receipts tumbling from your gig bag, wondering if you remembered to chase that £70 payment."
    },
    {
      icon: <FileText className="h-6 w-6 text-orange-500" />,
      title: "Crumpled paper chaos",
      description: "Stuffing bits of paper into your wallet, hoping they'll magically organize themselves into a coherent tax return."
    },
    {
      icon: <DollarSign className="h-6 w-6 text-yellow-500" />,
      title: "Financial fog",
      description: "Piecing together what you actually earned last month versus what you spent, feeling like you're always behind."
    }
  ];

  const identityTransformation = [
    {
      icon: <Target className="h-8 w-8 text-primary" />,
      title: "From Scattered to Strategic",
      description: "Transform from a musician drowning in paperwork to someone who confidently tracks every gig, expense, and opportunity."
    },
    {
      icon: <TrendingUp className="h-8 w-8 text-green-500" />,
      title: "From Surviving to Thriving",
      description: "Stop just getting by. Become the musician who makes informed decisions about which gigs to take and which to pass."
    },
    {
      icon: <Zap className="h-8 w-8 text-blue-500" />,
      title: "From Anxious to Assured",
      description: "Replace those 3am worry sessions with the confidence that comes from knowing exactly where your career stands."
    }
  ];

  const features = [
    {
      icon: <Calendar className="h-6 w-6" />,
      title: "Smart Gig Management",
      description: "Never double-book again. Track venues, payments, and performance notes in one place."
    },
    {
      icon: <DollarSign className="h-6 w-6" />,
      title: "Expense Tracking",
      description: "Snap photos of receipts, categorize expenses, and maximize your tax deductions."
    },
    {
      icon: <FileText className="h-6 w-6" />,
      title: "Financial Insights",
      description: "Understand your earning patterns and make data-driven decisions about your career."
    },
    {
      icon: <Users className="h-6 w-6" />,
      title: "Venue Relationships",
      description: "Build stronger connections with venue managers through professional tracking."
    }
  ];

  const testimonials = [
    {
      name: "Sarah M.",
      role: "Singer-Songwriter",
      content: "I went from losing receipts to having everything organized. Tax season is no longer a nightmare.",
      rating: 5
    },
    {
      name: "Mike R.",
      role: "Band Manager",
      content: "JamJar Pro helped me see which venues were actually profitable. Game changer for our touring decisions.",
      rating: 5
    },
    {
      name: "Emma L.",
      role: "Folk Musician",
      content: "Finally, I can sleep at night knowing exactly where my career stands financially.",
      rating: 5
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-sm border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <JamJarLogo size={32} />
            <span className="text-xl font-bold text-primary">JamJar Pro</span>
          </div>
          <Button onClick={handleGetStarted} className="bg-primary hover:bg-primary/90">
            Get Started
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <HeroSection
        title="Stop Losing Sleep Over Your Music Career"
        subtitle={{
          regular: "Transform from a stressed musician to a ",
          gradient: "confident professional"
        }}
        description="JamJar Pro helps you organize gigs, track expenses, and gain the financial clarity you need to thrive—not just survive—in the music industry."
        ctaText="Start Your Free Trial"
        onCtaClick={handleGetStarted}
        gridOptions={{
          angle: 65,
          cellSize: 80,
          opacity: 0.3,
          lightLineColor: "#e5e7eb",
          darkLineColor: "#374151"
        }}
      />

      {/* Pain Points Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Does This Sound Familiar?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              You're not alone. Every musician faces these challenges...
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {painPoints.map((point, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white p-6 rounded-lg shadow-lg"
              >
                <div className="flex items-center mb-4">
                  {point.icon}
                  <h3 className="text-lg font-semibold ml-3">{point.title}</h3>
                </div>
                <p className="text-gray-600">{point.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Identity Transformation Section */}
      <section className="py-20 bg-primary text-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Become the Musician You're Meant to Be
            </h2>
            <p className="text-xl opacity-90 max-w-2xl mx-auto">
              JamJar Pro doesn't just organize your business—it transforms how you see yourself as a professional musician.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {identityTransformation.map((transformation, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white/10 backdrop-blur-sm p-6 rounded-lg"
              >
                <div className="flex items-center mb-4">
                  {transformation.icon}
                  <h3 className="text-lg font-semibold ml-3">{transformation.title}</h3>
                </div>
                <p className="opacity-90">{transformation.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Everything You Need to Succeed
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Built by musicians, for musicians. Every feature solves a real problem you face.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="text-center p-6 rounded-lg hover:shadow-lg transition-shadow"
              >
                <div className="bg-primary/10 p-3 rounded-full w-fit mx-auto mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Join Musicians Who've Made the Switch
            </h2>
            <p className="text-xl text-gray-600">
              See how JamJar Pro has transformed careers
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white p-6 rounded-lg shadow-lg"
              >
                <div className="flex items-center mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-gray-600 mb-4">"{testimonial.content}"</p>
                <div>
                  <p className="font-semibold">{testimonial.name}</p>
                  <p className="text-sm text-gray-500">{testimonial.role}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary to-secondary text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to Transform Your Music Career?
          </h2>
          <p className="text-xl opacity-90 mb-8 max-w-2xl mx-auto">
            Join thousands of musicians who've already made the switch. Start your free trial today—no credit card required.
          </p>
          <Button
            onClick={handleGetStarted}
            size="lg"
            className="bg-white text-primary hover:bg-gray-100 text-lg px-8 py-3"
          >
            Start Free Trial
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
          <p className="mt-4 text-sm opacity-75">
            30-day free trial • No credit card required • Cancel anytime
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center space-x-2 mb-4 md:mb-0">
              <JamJarLogo size={24} variant="light" />
              <span className="text-lg font-bold">JamJar Pro</span>
            </div>
            <div className="text-sm text-gray-400">
              © 2025 JamJar Pro. Built for musicians, by musicians.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
