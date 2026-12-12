import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, useScroll, useSpring } from 'framer-motion';
import { 
  MapPin, 
  TrendingUp, 
  Activity, 
  BarChart3, 
  ArrowRight, 
  Sparkles,
  Lock,
  BookOpen,
  X,
  Code2,
  Terminal,
  ShieldCheck,
  Cpu
} from 'lucide-react';

// --- Google AI Studio Dynamic Neural Network Canvas Component ---
function AIStudioConstellationCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);

    const handleResize = () => {
      if (!canvas || !canvas.parentElement) return;
      width = canvas.width = canvas.parentElement.clientWidth;
      height = canvas.height = canvas.parentElement.clientHeight;
    };
    window.addEventListener('resize', handleResize);

    const nodeCount = 65;
    const nodes: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      baseAlpha: number;
      pulse: number;
      pulseSpeed: number;
      color: string;
    }> = [];

    const colors = ['#6366f1', '#38bdf8', '#818cf8', '#34d399', '#a78bfa'];

    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        radius: Math.random() * 2.5 + 1,
        baseAlpha: Math.random() * 0.5 + 0.3,
        pulse: Math.random() * Math.PI * 2,
        pulseSpeed: Math.random() * 0.03 + 0.01,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }

    let mouseX = -1000;
    let mouseY = -1000;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    };

    const handleMouseLeave = () => {
      mouseX = -1000;
      mouseY = -1000;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(30, 41, 59, 0.25)';
      ctx.lineWidth = 1;
      const gridSize = 60;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      nodes.forEach((node, i) => {
        node.x += node.vx;
        node.y += node.vy;

        if (node.x < 0 || node.x > width) node.vx *= -1;
        if (node.y < 0 || node.y > height) node.vy *= -1;

        node.pulse += node.pulseSpeed;
        const currentAlpha = node.baseAlpha + Math.sin(node.pulse) * 0.2;

        const dx = mouseX - node.x;
        const dy = mouseY - node.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 140) {
          const force = (140 - dist) / 140;
          node.x -= (dx / dist) * force * 2;
          node.y -= (dy / dist) * force * 2;
        }

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius * 2, 0, Math.PI * 2);
        ctx.fillStyle = node.color;
        ctx.globalAlpha = Math.max(0, currentAlpha * 0.3);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = Math.min(1, currentAlpha + 0.2);
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const other = nodes[j];
          const ndx = node.x - other.x;
          const ndy = node.y - other.y;
          const ndist = Math.sqrt(ndx * ndx + ndy * ndy);

          if (ndist < 130) {
            const lineAlpha = (1 - ndist / 130) * 0.25;
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(other.x, other.y);
            ctx.strokeStyle = node.color;
            ctx.globalAlpha = lineAlpha;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="absolute inset-0 w-full h-full pointer-events-none z-0" 
    />
  );
}

// --- Interactive AI Studio Card Spotlight Effect ---
function AIStudioSpotlightCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const divRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={`relative overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/40 backdrop-blur-xl transition-all duration-300 ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(600px circle at ${position.x}px ${position.y}px, rgba(99, 102, 241, 0.15), transparent 40%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

export default function LandingPage() {
  const [showDocs, setShowDocs] = useState(false);

  // Scroll Progress Bar Setup
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  const metrics = [
    { label: 'Fuel Savings', value: '24%', change: '+4.2% vs last month' },
    { label: 'On-Time Deliveries', value: '99.4%', change: 'Industry Leading' },
    { label: 'ETA Accuracy Boost', value: '40%', change: 'Powered by ML' },
    { label: 'Active Fleet Tracked', value: '12,500+', change: 'Pan-India Operations' },
  ];

  const features = [
    {
      icon: <MapPin className="w-6 h-6 text-indigo-400" />,
      title: 'AI Route Optimization',
      description: 'Dynamic graph algorithms recalculate routes in real-time, cutting idle transit time and fuel burn.',
      link: '/login?redirect=/route'
    },
    {
      icon: <Activity className="w-6 h-6 text-emerald-400" />,
      title: 'Predictive Fleet Health',
      description: 'Machine learning models analyze vehicle telemetry to predict maintenance before failures happen.',
      link: '/login?redirect=/risk-scoring'
    },
    {
      icon: <TrendingUp className="w-6 h-6 text-blue-400" />,
      title: 'Demand Forecasting',
      description: 'Anticipate regional logistics surge with high-precision time-series predictive analytics.',
      link: '/login?redirect=/predict'
    },
    {
      icon: <BarChart3 className="w-6 h-6 text-rose-400" />,
      title: 'Operational Analytics',
      description: 'Consolidated executive dashboard with operational KPIs, fuel loss detection, and fleet performance metrics.',
      link: '/login?redirect=/analytics'
    }
  ];

  // Scroll Animation Variants
  const scrollFadeUp = {
    hidden: { opacity: 0, y: 50 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
    }
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white relative overflow-hidden">
      {/* Scroll Progress Bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 z-50 transform-origin-left"
        style={{ scaleX }}
      />

      {/* Background Ambient Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[500px] bg-gradient-to-tr from-indigo-600/20 via-sky-500/10 to-purple-600/10 blur-[120px] pointer-events-none" />

      {/* Navigation */}
      <header className="relative z-20 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="/sudarshan-logo.png" 
              alt="SUDARSHAN AI" 
              className="h-9 w-auto object-contain"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <span className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-400">
              SUDARSHAN AI
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#metrics" className="hover:text-white transition-colors">Performance</a>
            <button 
              onClick={() => setShowDocs(true)}
              className="flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 font-semibold transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              Documentation
            </button>
          </nav>

          <div className="flex items-center gap-4">
            <Link 
              href="/login" 
              className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
            >
              Sign In
            </Link>
            <Link 
              href="/login?redirect=/dashboard" 
              className="px-5 py-2.5 text-sm font-medium text-white rounded-lg bg-indigo-600 hover:bg-indigo-500 transition-all shadow-md shadow-indigo-600/30 flex items-center gap-2"
            >
              <Lock className="w-3.5 h-3.5" />
              Launch Platform
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 pt-24 pb-20 px-6 max-w-7xl mx-auto text-center flex flex-col items-center justify-center min-h-[85vh]">
        <AIStudioConstellationCanvas />

        <motion.div
          initial="hidden"
          animate="visible"
          variants={scrollFadeUp}
          className="relative z-10"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-indigo-500/30 bg-slate-900/80 text-indigo-300 text-xs font-mono mb-8 backdrop-blur-xl shadow-lg shadow-indigo-950/50">
            <Cpu className="w-4 h-4 text-indigo-400 animate-pulse" />
            <span>sudarshan-ai/model: <strong className="text-emerald-400">v4.2-fleet-prod</strong></span>
          </div>

          <h1 className="text-4xl md:text-7xl font-extrabold tracking-tight max-w-5xl mx-auto leading-tight md:leading-tight text-white">
            Next-Gen Fleet Intelligence <br className="hidden md:block"/>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-sky-300 to-emerald-400">
              Powered by Neural AI
            </span>
          </h1>

          <p className="mt-6 text-lg md:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Unify real-time route optimization, predictive telemetry diagnostics, and operational analytics in one secure logtech system.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link 
              href="/login?redirect=/dashboard" 
              className="w-full sm:w-auto px-8 py-4 text-base font-semibold text-white rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 hover:opacity-95 transition-all shadow-xl shadow-indigo-500/25 flex items-center justify-center gap-2"
            >
              Login to Access Dashboard
              <ArrowRight className="w-5 h-5" />
            </Link>
            <button
              onClick={() => setShowDocs(true)}
              className="w-full sm:w-auto px-8 py-4 text-base font-semibold text-slate-300 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-800/80 hover:text-white transition-all flex items-center justify-center gap-2 cursor-pointer backdrop-blur-md"
            >
              <BookOpen className="w-5 h-5 text-indigo-400" />
              Read Documentation
            </button>
          </div>
        </motion.div>

        {/* Scroll Animated KPI Metrics Grid */}
        <motion.div 
          id="metrics" 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, margin: "-100px" }}
          variants={staggerContainer}
          className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto z-10 w-full"
        >
          {metrics.map((m, idx) => (
            <motion.div key={idx} variants={scrollFadeUp}>
              <AIStudioSpotlightCard>
                <div className="p-5 text-left h-full flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-mono text-slate-400">{m.label}</p>
                    <p className="text-2xl md:text-3xl font-extrabold text-white mt-1.5">{m.value}</p>
                  </div>
                  <span className="inline-block text-[11px] font-medium text-emerald-400 mt-3 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/40 w-fit">
                    {m.change}
                  </span>
                </div>
              </AIStudioSpotlightCard>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Feature Grid with Viewport Scroll Trigger */}
      <section id="features" className="relative z-10 py-24 px-6 max-w-7xl mx-auto border-t border-slate-800/60">
        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, margin: "-100px" }}
          variants={scrollFadeUp}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <h2 className="text-3xl font-bold text-white tracking-tight">
            Engineered for End-to-End Fleet Efficiency
          </h2>
          <p className="mt-3 text-slate-400 text-sm md:text-base">
            Eliminate operational blindspots with dedicated modules built specifically for fleet managers and logistics operators.
          </p>
        </motion.div>

        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, margin: "-100px" }}
          variants={staggerContainer}
          className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto"
        >
          {features.map((item, index) => (
            <motion.div key={index} variants={scrollFadeUp}>
              <AIStudioSpotlightCard>
                <div className="p-8 flex flex-col justify-between h-full">
                  <div>
                    <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 w-fit">
                      {item.icon}
                    </div>
                    <h3 className="text-xl font-semibold text-white mt-6 mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <Link 
                    href={item.link} 
                    className="mt-8 text-sm font-medium text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1.5 transition-colors"
                  >
                    Sign In to View <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </AIStudioSpotlightCard>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Scroll Animated Conversion Banner */}
      <motion.section 
        initial="hidden"
        whileInView="visible"
        viewport={{ once: false }}
        variants={scrollFadeUp}
        className="relative z-10 py-16 px-6 max-w-7xl mx-auto"
      >
        <div className="rounded-3xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950/60 via-slate-900 to-slate-950 p-8 md:p-12 text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
          <div className="max-w-xl">
            <h2 className="text-3xl font-bold text-white">Ready to modernize your logistics pipeline?</h2>
            <p className="text-slate-400 mt-2 text-sm md:text-base">
              Sign in to monitor routes, reduce maintenance costs, and optimize fleet utilization today.
            </p>
          </div>
          <Link 
            href="/login?redirect=/dashboard"
            className="px-8 py-4 text-base font-semibold text-white rounded-xl bg-indigo-600 hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-600/30 shrink-0 flex items-center gap-2"
          >
            <Lock className="w-4 h-4" />
            Login to Access
          </Link>
        </div>
      </motion.section>

      {/* Documentation Modal */}
      {showDocs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-lg">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl shadow-indigo-950/40 animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-400" />
                <h3 className="text-lg font-bold text-white">SUDARSHAN AI Architecture & Technical Docs</h3>
              </div>
              <button 
                onClick={() => setShowDocs(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 text-slate-300 text-sm leading-relaxed">
              <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-200 text-xs">
                <strong>System Overview:</strong> SUDARSHAN AI is a next-generation logistics optimization platform leveraging Machine Learning algorithms and real-time graph routing for enterprise fleet management.
              </div>

              <div>
                <h4 className="text-base font-semibold text-white mb-2 flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-emerald-400" /> 1. System Typography & Theme Config
                </h4>
                <p className="text-slate-400">
                  The application is styled with JetBrains Mono for telemetry analytics and Inter for UI components. Dark mode context is enforced globally across the frontend.
                </p>
                <div className="mt-2 bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-xs text-indigo-300">
                  font-family: 'Inter', 'JetBrains Mono', sans-serif;
                </div>
              </div>

              <div>
                <h4 className="text-base font-semibold text-white mb-2 flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-sky-400" /> 2. Core Modules Included
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-slate-400">
                  <li><strong className="text-slate-200">AI Route Optimization:</strong> Uses Dijkstra/A* graph modifications for real-time congestion rerouting.</li>
                  <li><strong className="text-slate-200">Predictive Fleet Health:</strong> ML risk scoring algorithm based on telemetry data.</li>
                  <li><strong className="text-slate-200">Demand Forecasting:</strong> Time-series prediction model for regional order spikes.</li>
                  <li><strong className="text-slate-200">Operational Analytics:</strong> Consolidated KPI dashboard for fleet managers.</li>
                </ul>
              </div>

              <div>
                <h4 className="text-base font-semibold text-white mb-2 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-400" /> 3. Data Isolation & Security
                </h4>
                <p className="text-slate-400">
                  All enterprise client stores are isolated per session with client-side credential validation and route guards.
                </p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/50 flex justify-end">
              <button 
                onClick={() => setShowDocs(false)}
                className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors"
              >
                Close Documentation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-10 px-6 text-slate-500 text-sm relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img 
              src="/sudarshan-logo.png" 
              alt="SUDARSHAN AI" 
              className="h-6 w-auto object-contain"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <span className="font-semibold text-slate-300">SUDARSHAN AI Logistics Platform</span>
          </div>
          <p>© {new Date().getFullYear()} SUDARSHAN AI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}