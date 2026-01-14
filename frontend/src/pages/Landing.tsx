import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ArrowRight, Calendar, Mail, Images, Mic, Shield, Zap, Users, CheckCircle, MessageSquare, Menu } from "lucide-react";
import { useState } from "react";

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
              <div className="w-8 h-8 bg-gradient-primary rounded-full flex items-center justify-center">
                <Mic className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-xl text-foreground">Aura</span>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">Features</a>
              <a href="#integrations" className="text-muted-foreground hover:text-foreground transition-colors">Integrations</a>
              <a href="#pricing" className="text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
              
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
            Your Digital Life,{" "}
            <span className="bg-gradient-to-r from-primary via-accent to-primary-hover bg-clip-text text-transparent">
              Harmonized
            </span>{" "}
            by Aura
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-3xl mx-auto leading-relaxed">
            An intelligent AI companion that seamlessly manages your emails, calendar, and photos with voice commands and thoughtful automation.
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
          
          {/* Hero Visual */}
          <div className="relative max-w-4xl mx-auto">
            <div className="bg-gradient-to-br from-card via-card to-accent/10 rounded-3xl p-8 shadow-custom-lg border border-border/50">
              <div className="flex items-center justify-center space-x-8 mb-8">
                <div className="flex flex-col items-center space-y-2">
                  <div className="w-16 h-16 bg-gradient-to-br from-red-400 to-red-600 rounded-2xl flex items-center justify-center shadow-md">
                    <Mail className="w-8 h-8 text-white" />
                  </div>
                  <span className="text-sm font-medium text-muted-foreground">Gmail</span>
                </div>
                
                <div className="flex flex-col items-center space-y-2">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-2xl flex items-center justify-center shadow-md">
                    <Calendar className="w-8 h-8 text-white" />
                  </div>
                  <span className="text-sm font-medium text-muted-foreground">Calendar</span>
                </div>
                
                <div className="w-20 h-20 bg-gradient-primary rounded-full flex items-center justify-center shadow-glow">
                  <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                    <Mic className="w-6 h-6 text-white" />
                  </div>
                </div>
                
                <div className="flex flex-col items-center space-y-2">
                  <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-green-600 rounded-2xl flex items-center justify-center shadow-md">
                    <Images className="w-8 h-8 text-white" />
                  </div>
                  <span className="text-sm font-medium text-muted-foreground">Photos</span>
                </div>
                
                <div className="flex flex-col items-center space-y-2">
                  <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-md">
                    <MessageSquare className="w-8 h-8 text-white" />
                  </div>
                  <span className="text-sm font-medium text-muted-foreground">Chat</span>
                </div>
              </div>
              
              <div className="bg-gradient-secondary rounded-2xl p-6 border border-border/30">
                <p className="text-center text-foreground font-medium">
                  "Summarize my emails and schedule a meeting for next Tuesday"
                </p>
              </div>
            </div>
          </div>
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

      {/* Key Integrations Section */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
            Seamless Integrations
          </h2>
          <p className="text-xl text-muted-foreground mb-12 max-w-3xl mx-auto">
            Connect your favorite services securely and let Aura work across all of them.
          </p>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center space-y-4">
              <div className="w-24 h-24 bg-gradient-to-br from-red-400 to-red-600 rounded-3xl flex items-center justify-center mx-auto shadow-lg">
                <Mail className="w-12 h-12 text-white" />
              </div>
              <h3 className="text-2xl font-semibold">Gmail</h3>
              <p className="text-muted-foreground">
                Smart email management, drafting assistance, and intelligent filtering for your inbox.
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-blue-600 rounded-3xl flex items-center justify-center mx-auto shadow-lg">
                <Calendar className="w-12 h-12 text-white" />
              </div>
              <h3 className="text-2xl font-semibold">Google Calendar</h3>
              <p className="text-muted-foreground">
                Effortless scheduling, meeting coordination, and calendar optimization with voice commands.
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-24 h-24 bg-gradient-to-br from-green-400 to-green-600 rounded-3xl flex items-center justify-center mx-auto shadow-lg">
                <Images className="w-12 h-12 text-white" />
              </div>
              <h3 className="text-2xl font-semibold">Google Photos</h3>
              <p className="text-muted-foreground">
                Intelligent photo search, automatic organization, and memory creation from your collection.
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