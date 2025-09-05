import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// Declare mermaid on window for TypeScript
declare global {
  interface Window {
    mermaid?: any;
  }
}

export default function DiagramsPage() {
  const [activeTab, setActiveTab] = useState('user-flow');
  const userFlowRef = useRef<HTMLDivElement>(null);
  const techArchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const renderDiagrams = async () => {
      if (typeof window !== 'undefined' && window.mermaid) {
        try {
          // Clear any existing content
          if (userFlowRef.current) userFlowRef.current.innerHTML = userFlowChart;
          if (techArchRef.current) techArchRef.current.innerHTML = techArchChart;
          
          // Initialize and render
          await window.mermaid.init();
        } catch (error) {
          console.warn('Mermaid rendering error:', error);
        }
      } else {
        // Fallback: retry after a short delay
        setTimeout(renderDiagrams, 100);
      }
    };

    renderDiagrams();
  }, [activeTab]);

  const userFlowChart = `
    graph TD
        A[New Musician Signs Up] --> B[Complete Profile Setup]
        B --> C[Dashboard Overview]
        C --> D{What do they want to do?}
        
        D -->|Track Performance| E[Create New Gig]
        D -->|Manage Money| F[Add Expense]
        D -->|Get Paid| G[Create Invoice]
        D -->|View Progress| H[Analytics Dashboard]
        
        E --> E1[Enter Gig Details]
        E1 --> E2[Set Payment Terms]
        E2 --> E3[Add Location Info]
        E3 --> E4[Save Gig]
        E4 --> E5[Gig Added to Calendar]
        E5 --> I[Real-time Dashboard Update]
        
        F --> F1[Choose Expense Type]
        F1 --> F2[Upload Receipt Photo]
        F2 --> F3[Categorize Expense]
        F3 --> F4[Link to Gig Optional]
        F4 --> I
        
        G --> G1[Select Client/Venue]
        G1 --> G2[Add Services & Rates]
        G2 --> G3[Generate Professional PDF]
        G3 --> G4[Send Invoice]
        G4 --> I
        
        H --> H1[View Income Trends]
        H1 --> H2[Expense Analysis]
        H2 --> H3[Profit Margins]
        H3 --> H4[Tax Preparation Data]
        
        I --> J[Updated Statistics]
        J --> K{Continue Using App?}
        K -->|Yes| D
        K -->|No| L[Log Out]
        
        style A fill:#e1f5fe
        style I fill:#f3e5f5
        style J fill:#e8f5e8
        style D fill:#fff3e0
        style K fill:#fff3e0
  `;

  const techArchChart = `
    graph TB
        subgraph "Frontend Layer"
            A[React + TypeScript]
            A1[Wouter Routing]
            A2[TanStack Query]
            A3[Shadcn/UI Components]
            A4[Tailwind CSS]
        end
        
        subgraph "Backend Services"
            B[Express.js Server]
            B1[Authentication Middleware]
            B2[API Routes]
            B3[File Upload Handler]
            B4[Session Management]
        end
        
        subgraph "Database Layer"
            C[PostgreSQL Database]
            C1[Drizzle ORM]
            C2[User Data Schema]
            C3[Gigs & Expenses Tables]
            C4[Invoices & Activities]
        end
        
        subgraph "External Services"
            D[Supabase Auth]
            D1[Google Calendar API]
            D2[Stripe Payments]
            D3[File Storage]
        end
        
        subgraph "Core Features"
            E[Gig Management]
            E1[Expense Tracking]
            E2[Invoice Generation]
            E3[Analytics Dashboard]
            E4[Calendar Integration]
            E5[Location Management]
        end
        
        A --> A1
        A1 --> A2
        A2 --> A3
        A3 --> A4
        
        A2 --> B2
        B --> B1
        B1 --> B2
        B2 --> B3
        B3 --> B4
        
        B2 --> C1
        C1 --> C
        C --> C2
        C2 --> C3
        C3 --> C4
        
        B1 --> D
        B2 --> D1
        B2 --> D2
        B3 --> D3
        
        B2 --> E
        E --> E1
        E1 --> E2
        E2 --> E3
        E3 --> E4
        E4 --> E5
        
        style A fill:#e3f2fd
        style B fill:#f3e5f5
        style C fill:#e8f5e8
        style D fill:#fff8e1
        style E fill:#fce4ec
  `;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">JamJar Pro System Diagrams</h1>
          <p className="text-gray-600">Interactive flow charts showing user experience and technical architecture</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="user-flow">User Experience Flow</TabsTrigger>
            <TabsTrigger value="tech-arch">Technical Architecture</TabsTrigger>
          </TabsList>

          <TabsContent value="user-flow">
            <Card>
              <CardHeader>
                <CardTitle>User Experience Journey</CardTitle>
                <CardDescription>
                  Follow a musician's journey through JamJar Pro from signup to daily usage
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mermaid-container bg-white p-6 rounded-lg border">
                  <div ref={userFlowRef} className="mermaid text-sm">
                    {userFlowChart}
                  </div>
                </div>
                <div className="mt-4 text-sm text-gray-600">
                  <h4 className="font-medium mb-2">Key User Paths:</h4>
                  <ul className="space-y-1 list-disc list-inside">
                    <li><strong>Performance Tracking:</strong> Create gigs → Set details → Calendar integration</li>
                    <li><strong>Financial Management:</strong> Add expenses → Upload receipts → Link to performances</li>
                    <li><strong>Client Billing:</strong> Generate invoices → Professional PDFs → Payment tracking</li>
                    <li><strong>Career Insights:</strong> Analytics dashboard → Income trends → Tax preparation</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tech-arch">
            <Card>
              <CardHeader>
                <CardTitle>Technical Architecture</CardTitle>
                <CardDescription>
                  System components, data flow, and technology stack overview
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mermaid-container bg-white p-6 rounded-lg border">
                  <div ref={techArchRef} className="mermaid text-sm">
                    {techArchChart}
                  </div>
                </div>
                <div className="mt-4 text-sm text-gray-600">
                  <h4 className="font-medium mb-2">Architecture Highlights:</h4>
                  <ul className="space-y-1 list-disc list-inside">
                    <li><strong>Frontend:</strong> React with TypeScript, TanStack Query for state management</li>
                    <li><strong>Backend:</strong> Express.js with PostgreSQL database via Drizzle ORM</li>
                    <li><strong>Authentication:</strong> Supabase for user management and security</li>
                    <li><strong>Integrations:</strong> Google Calendar API, Stripe payments, file storage</li>
                    <li><strong>Features:</strong> Gig tracking, expense management, invoice generation, analytics</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500 mb-4">
            These diagrams are automatically updated as the application evolves
          </p>
          <Button onClick={() => window.history.back()} variant="outline">
            Back to App
          </Button>
        </div>
      </div>
    </div>
  );
}