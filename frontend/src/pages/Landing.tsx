import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ArrowRight, Calendar, Mail, Images, Mic, Shield, Zap, Users, CheckCircle, MessageSquare, Menu, FileText } from "lucide-react";
import { useState, useEffect } from "react";

// Composant Orbit pour afficher les services tournant autour d'Aura
const OrbitalServices = () => {
  const [rotation, setRotation] = useState(0);

  // Animation de rotation
  useEffect(() => {
    const interval = setInterval(() => {
      setRotation(prev => (prev + 0.15) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  // Services en orbite avec des logos personnalisés
  const services = [
    { name: "Gmail", logo: "/gmail.png", angle: 0 },
    { name: "Calendar", logo: "/calendar.png", angle: 72 },
    { name: "Notion", logo: "/notion.png", angle: 144 },
    { name: "Drive", logo: "/drive.png", angle: 216 },
    { name: "M365", logo: "/m365.png", angle: 288 },
  ];

  return (
    <div className="relative w-full max-w-4xl mx-auto flex items-center justify-center mt-40 mb-32">
      {/* Cercles d'orbite */}
      <div className="absolute w-full h-full rounded-full border border-border/30 opacity-30"></div>
      <div className="absolute w-[85%] h-[85%] rounded-full border border-border/20 opacity-20"></div>
      <div className="absolute w-[70%] h-[70%] rounded-full border border-border/10 opacity-10"></div>
      
      {/* Aura au centre - ENCORE PLUS GRAND */}
      <div className="relative z-30 flex flex-col items-center">
        <div className="w-64 h-64 bg-gradient-primary rounded-full flex items-center justify-center shadow-glow mb-6">
          <div className="w-60 h-60 overflow-hidden rounded-full flex items-center justify-center">
            <img src="/logo.png" alt="Aura Logo" className="w-full h-full object-contain" />
          </div>
        </div>
        
        {/* Texte sous le logo d'Aura */}
        <div className="bg-background/80 backdrop-blur-sm rounded-2xl p-4 border border-border/30 max-w-xs shadow-lg">
          <p className="text-center text-foreground text-base font-medium">
            "Summarize my emails and schedule a meeting for next Tuesday"
          </p>
        </div>
      </div>
      
      {/* Services en orbite - ENCORE PLUS GRANDS */}
      {services.map((service, index) => {
        // Calcule la position sur l'orbite
        const orbitAngle = rotation + service.angle;
        const radian = (orbitAngle * Math.PI) / 180;
        const orbitSize = 260; // Rayon de l'orbite en pixels - agrandi davantage
        const x = Math.cos(radian) * orbitSize;
        const y = Math.sin(radian) * orbitSize;
        
        // Calcule la profondeur pour l'effet 3D
        const scale = Math.sin(radian) * 0.15 + 0.85;
        const zIndex = Math.sin(radian) > 0 ? 15 : 5;
        const opacity = Math.sin(radian) * 0.2 + 0.8;
        
        return (
          <div 
            key={index}
            className="absolute z-10 transition-all duration-300"
            style={{
              transform: `translate(${x}px, ${y}px) scale(${scale})`,
              opacity: opacity,
              zIndex: zIndex
            }}
          >
            <div className="flex flex-col items-center">
              <div className="w-32 h-32 bg-background/80 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-md border border-border/30 overflow-hidden">
                <img 
                  src={service.logo} 
                  alt={`${service.name} Logo`} 
                  className="w-24 h-24 object-contain"
                />
              </div>
              <span className="text-sm font-medium text-center block mt-2 text-muted-foreground bg-background/50 rounded-md px-3 py-1">
                {service.name}
              </span>
            </div>
          </div>
        );
      })}
      
      {/* Traînées lumineuses */}
      {services.map((service, index) => {
        // Position de départ sur l'orbite
        const startAngle = rotation + service.angle;
        const startRadian = (startAngle * Math.PI) / 180;
        const orbitSize = 260; // Même rayon que pour les services - agrandi
        const startX = Math.cos(startRadian) * orbitSize;
        const startY = Math.sin(startRadian) * orbitSize;
        
        return (
          <div 
            key={`trail-${index}`} 
            className="absolute w-full h-full pointer-events-none"
            style={{ zIndex: 3 }}
          >
            <div 
              className="absolute w-8 h-2 bg-gradient-to-r from-transparent to-primary/40 rounded-full blur-sm"
              style={{ 
                top: `calc(50% + ${startY}px - 4px)`, 
                left: `calc(50% + ${startX}px - 20px)`,
                transform: `rotate(${startAngle}deg)`,
                opacity: Math.sin(startRadian) > 0 ? 0.7 : 0.3,
              }}
            ></div>
          </div>
        );
      })}
    </div>
  );
};

const Landing = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/20">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 overflow-hidden rounded-full flex items-center justify-center">
                <img src="/logo.png" alt="Aura Logo" className="w-full h-full object-contain" />
              </div>
              <span className="font-bold text-xl text-foreground">Aura</span>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">Features</a>
              <a href="#integrations" className="text-muted-foreground hover:text-foreground transition-colors">Integrations</a>
              {/* <a href="#pricing" className="text-muted-foreground hover:text-foreground transition-colors">Pricing</a> */}
              
              <div className="flex items-center space-x-4">
                <Link to="/login">
                  <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
                    Sign In
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button className="shadow-glow hover:shadow-lg transition-all duration-300">
                    Get Started
                  </Button>
                </Link>
              </div>
            </div>
            
            {/* Theme Toggle & Mobile menu button */}
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => document.documentElement.classList.toggle('dark')}
                className="h-9 w-9"
              >
                <svg className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <svg className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
                <span className="sr-only">Toggle theme</span>
              </Button>
              
              <div className="md:hidden">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                  <Menu className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </div>
          
          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <div className="md:hidden py-4 border-t border-border/50">
              <div className="flex flex-col space-y-4">
                <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">Features</a>
                <a href="#integrations" className="text-muted-foreground hover:text-foreground transition-colors">Integrations</a>
                <a href="#pricing" className="text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
                
                <div className="flex flex-col space-y-2 pt-4 border-t border-border/50">
                  <Link to="/login">
                    <Button variant="ghost" className="w-full justify-start">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/signup">
                    <Button className="w-full">
                      Get Started
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-20 pb-16 px-4 text-center max-w-6xl mx-auto">
        <div className="animate-fade-in">
          <Badge variant="secondary" className="mb-6 text-sm font-medium px-4 py-2">
            <Zap className="w-4 h-4 mr-2" />
            Introducing Aura AI
          </Badge>
          
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-foreground mb-6 leading-tight">
            Your <span className="bg-gradient-to-r from-primary via-accent to-primary-hover bg-clip-text text-transparent">Voice-Powered</span> Digital Assistant & Workspace
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-3xl mx-auto leading-relaxed">
            An intelligent AI companion that manages your emails, calendar, documents, and studies with voice commands and seamless automation.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Link to="/signup">
              <Button size="lg" className="text-lg px-8 py-6 shadow-glow hover:shadow-lg transition-all duration-300">
                Get Started Free
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="lg" className="text-lg px-8 py-6 border-2 hover:bg-accent/50">
                Sign In
              </Button>
            </Link>
          </div>
          
          {/* Nouveau composant orbital */}
          <OrbitalServices />
        </div>
      </section>

      {/* What is Aura Section */}
      <section className="py-16 px-4 bg-gradient-secondary">
        <div className="max-w-6xl mx-auto text-center">
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
            What is Aura?
          </h2>
          <p className="text-xl text-muted-foreground mb-12 max-w-3xl mx-auto">
            Stop juggling multiple apps and endless notifications. Aura brings all your digital services into one intelligent conversation.
          </p>
          
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="p-8 text-center hover:shadow-md transition-all duration-300 hover:scale-105">
              <div className="w-16 h-16 bg-gradient-to-br from-primary to-primary-hover rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-md">
                <Mail className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-4">Email Intelligence</h3>
              <p className="text-muted-foreground">
                Get smart summaries, priority filtering, and draft assistance for your inbox.
              </p>
            </Card>
            
            <Card className="p-8 text-center hover:shadow-md transition-all duration-300 hover:scale-105">
              <div className="w-16 h-16 bg-gradient-to-br from-accent to-accent-foreground rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-md">
                <Calendar className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-4">Smart Scheduling</h3>
              <p className="text-muted-foreground">
                Natural language meeting planning with conflict detection and optimization.
              </p>
            </Card>
            
            <Card className="p-8 text-center hover:shadow-md transition-all duration-300 hover:scale-105">
              <div className="w-16 h-16 bg-gradient-to-br from-success to-success-foreground rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-md">
                <Images className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-4">Photo Organization</h3>
              <p className="text-muted-foreground">
                Automatic tagging, smart albums, and instant photo searches by description.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Core Features Section */}
      <section className="py-16 px-4" id="features">
        <div className="max-w-6xl mx-auto text-center">
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
            Everything You Need in One Place
          </h2>
          <p className="text-xl text-muted-foreground mb-12 max-w-3xl mx-auto">
            From conversations to document management and study assistance, Aura brings all your productivity tools together.
          </p>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="p-6 text-center hover:shadow-md transition-all duration-300 hover:scale-105">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-md">
                <MessageSquare className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-lg font-semibold mb-3">Smart Chat</h3>
              <p className="text-sm text-muted-foreground">
                Voice & text conversations with context-aware AI responses
              </p>
            </Card>
            
            <Card className="p-6 text-center hover:shadow-md transition-all duration-300 hover:scale-105">
              <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-md">
                <FileText className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-lg font-semibold mb-3">Study Mode</h3>
              <p className="text-sm text-muted-foreground">
                AI-powered study assistant with notes, flashcards, and quiz generation
              </p>
            </Card>
            
            <Card className="p-6 text-center hover:shadow-md transition-all duration-300 hover:scale-105">
              <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-md">
                <Images className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-lg font-semibold mb-3">Library</h3>
              <p className="text-sm text-muted-foreground">
                Organize and search through your documents and files effortlessly
              </p>
            </Card>
            
            <Card className="p-6 text-center hover:shadow-md transition-all duration-300 hover:scale-105">
              <div className="w-14 h-14 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-md">
                <Zap className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-lg font-semibold mb-3">Integrations</h3>
              <p className="text-sm text-muted-foreground">
                Connect Gmail, Calendar, Drive, Notion and more in one place
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Key Integrations Section */}
      <section className="py-16 px-4" id="integrations">
        <div className="max-w-6xl mx-auto text-center">
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
            Seamless Integrations
          </h2>
          <p className="text-xl text-muted-foreground mb-12 max-w-3xl mx-auto">
            Connect your favorite services securely and let Aura work across all of them.
          </p>
          
          <div className="grid md:grid-cols-3 gap-8">            
            <div className="text-center space-y-4">
              <div className="w-28 h-28 bg-background/80 backdrop-blur-sm rounded-3xl flex items-center justify-center mx-auto shadow-lg overflow-hidden border border-border/30">
                <img src="/google.png" alt="Google Calendar Logo" className="w-20 h-20 object-contain" />
              </div>
              <h3 className="text-2xl font-semibold">Google Workspace</h3>
              <p className="text-muted-foreground">
                Effortless scheduling, meeting coordination, and calendar optimization with voice commands.
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-28 h-28 bg-background/80 backdrop-blur-sm rounded-3xl flex items-center justify-center mx-auto shadow-lg overflow-hidden border border-border/30">
                <img src="/notion.png" alt="Notion Logo" className="w-20 h-20 object-contain" />
              </div>
              <h3 className="text-2xl font-semibold">Notion Workspace</h3>
              <p className="text-muted-foreground">
                Organize knowledge, tasks, and projects with voice-powered search and content creation.
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-28 h-28 bg-background/80 backdrop-blur-sm rounded-3xl flex items-center justify-center mx-auto shadow-lg overflow-hidden border border-border/30">
                <img src="/m365.png" alt="Microsoft 365 Logo" className="w-20 h-20 object-contain" />
              </div>
              <h3 className="text-2xl font-semibold">Microsoft 365</h3>
              <p className="text-muted-foreground">
                Seamless integration with Outlook, Teams, and other Microsoft productivity tools.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Experience Section */}
      <section className="py-16 px-4 bg-gradient-secondary">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
                Experience the Difference
              </h2>
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <CheckCircle className="w-6 h-6 text-success mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="text-xl font-semibold mb-2">Voice-First Interface</h3>
                    <p className="text-muted-foreground">
                      Natural conversations that feel like talking to a trusted assistant.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-4">
                  <CheckCircle className="w-6 h-6 text-success mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="text-xl font-semibold mb-2">Transparent Actions</h3>
                    <p className="text-muted-foreground">
                      See exactly what Aura is doing with clear confirmations and previews.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-4">
                  <CheckCircle className="w-6 h-6 text-success mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="text-xl font-semibold mb-2">Human-in-the-Loop</h3>
                    <p className="text-muted-foreground">
                      You remain in control with clear approval steps for important actions.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            <div>
              <Card className="p-6 shadow-custom-lg">
                <div className="space-y-4">
                  <div className="chat-bubble-user">
                    "Schedule a team meeting for next Thursday afternoon"
                  </div>
                  
                  <div className="chat-bubble-ai">
                    <div className="space-y-3">
                      <p>I found an available slot for Thursday, March 14th at 2:00 PM. All team members are free.</p>
                      
                      <div className="bg-accent/20 rounded-lg p-3 text-sm">
                        <div className="font-medium mb-2">📅 Meeting Preview:</div>
                        <div className="space-y-1 text-muted-foreground">
                          <div>• Title: Team Meeting</div>
                          <div>• Time: Thu, Mar 14, 2:00-3:00 PM</div>
                          <div>• Attendees: Sarah, Mike, Emma</div>
                        </div>
                      </div>
                      
                      <Button size="sm" className="w-full">
                        Confirm & Send Invites
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
              Built for Every Workflow
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Whether you're a student, professional, or just managing your personal life, Aura adapts to your needs.
            </p>
          </div>
          
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Student Use Case */}
            <Card className="p-8 hover:shadow-lg transition-all duration-300">
              <div className="mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center mb-4">
                  <FileText className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-semibold mb-2">For Students</h3>
                <Badge variant="secondary" className="mb-4">Study & Learn</Badge>
              </div>
              
              <p className="text-muted-foreground mb-6 italic">
                Tired of juggling multiple tabs and AI tools that lose context? Aura reads your documents with you, keeping everything in one place.
              </p>
              
              <ul className="space-y-3 text-muted-foreground">
                <li className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Upload course materials and get instant summaries</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Generate flashcards and quizzes automatically</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Ask questions about your study materials</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Organize assignments and deadlines</span>
                </li>
              </ul>
            </Card>
            
            {/* Professional Use Case */}
            <Card className="p-8 hover:shadow-lg transition-all duration-300">
              <div className="mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center mb-4">
                  <Mail className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-semibold mb-2">For Professionals</h3>
                <Badge variant="secondary" className="mb-4">Work & Productivity</Badge>
              </div>
              
              <p className="text-muted-foreground mb-6 italic">
                Overwhelmed by emails and calendar management? Control everything through simple voice commands and let Aura handle the busywork.
              </p>
              
              <ul className="space-y-3 text-muted-foreground">
                <li className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Manage emails with smart summaries and drafts</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Schedule meetings with natural language</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Connect Notion, Drive, and productivity tools</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Access everything through voice commands</span>
                </li>
              </ul>
            </Card>
            
            {/* Personal Use Case */}
            <Card className="p-8 hover:shadow-lg transition-all duration-300">
              <div className="mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center mb-4">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-semibold mb-2">For Personal Life</h3>
                <Badge variant="secondary" className="mb-4">Organize & Simplify</Badge>
              </div>
              
              <p className="text-muted-foreground mb-6 italic">
                Scattered files and too many apps to manage? Aura brings everything together in one intelligent workspace you can control by voice.
              </p>
              
              <ul className="space-y-3 text-muted-foreground">
                <li className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Organize photos and documents in one place</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Set reminders and manage your calendar</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Search across all your connected services</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Simplify daily digital tasks with AI</span>
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-16 px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
            Ready to Harmonize Your Digital Life?
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join thousands of users who've simplified their digital workflows with Aura's intelligent assistance.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/signup">
              <Button size="lg" className="text-lg px-8 py-6 shadow-glow hover:shadow-lg transition-all duration-300">
                Start Your Free Trial
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="lg" className="text-lg px-8 py-6 border-2 hover:bg-accent/50">
                Sign In to Your Account
              </Button>
            </Link>
          </div>
          
          <div className="flex items-center justify-center space-x-6 mt-8 text-sm text-muted-foreground">
            <div className="flex items-center space-x-2">
              <Shield className="w-4 h-4" />
              <span>Secure & Private</span>
            </div>
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4" />
              <span>10,000+ Active Users</span>
            </div>
            <div className="flex items-center space-x-2">
              <Zap className="w-4 h-4" />
              <span>Always Free Tier</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Landing;