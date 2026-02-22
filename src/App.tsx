import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  MapPin, 
  Shield, 
  Users, 
  AlertCircle, 
  LogOut, 
  Menu, 
  X,
  Plus,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  User as UserIcon,
  ChevronRight,
  LayoutDashboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { User, HealthRecord, UserRole } from './types';
import { cn } from './lib/utils';

// Fix Leaflet marker icons
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const getStatusColor = (status: string, processStatus: string) => {
  if (status === 'Emergency') {
    if (processStatus === 'Pending') return 'bg-red-500';
    if (processStatus === 'In Progress') return 'bg-orange-500';
    return 'bg-green-500';
  }
  return 'bg-blue-500';
};

const getMarkerIcon = (status: string, processStatus: string) => {
  let color = '#3b82f6'; // Default blue
  if (status === 'Emergency') {
    if (processStatus === 'Pending') color = '#ef4444'; // Red
    else if (processStatus === 'In Progress') color = '#f97316'; // Orange
    else color = '#22c55e'; // Green
  }
  
  return L.divIcon({
    className: 'custom-div-icon',
    html: `<div style="background-color: ${color}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.3);"></div>`,
    iconSize: [12, 12],
    iconAnchor: [6, 6]
  });
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [view, setView] = useState<'login' | 'signup' | 'dashboard'>('login');
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (token) {
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
        setView('dashboard');
      }
    }
  }, [token]);

  useEffect(() => {
    if (user && token) {
      fetchRecords();
    }
  }, [user, token]);

  const fetchRecords = async () => {
    try {
      const res = await fetch('/api/health/records', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setRecords(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email');
    const password = formData.get('password');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setToken(data.token);
        setUser(data.user);
        setView('dashboard');
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert('Login failed');
    }
  };

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        alert('Signup successful! Please login.');
        setView('login');
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (err) {
      alert('Signup failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setView('login');
  };

  const getRoleTheme = () => {
    switch (user?.role) {
      case 'asha': return { primary: 'bg-indigo-600', text: 'text-indigo-600', border: 'border-indigo-200', light: 'bg-indigo-50' };
      case 'government': return { primary: 'bg-slate-800', text: 'text-slate-800', border: 'border-slate-200', light: 'bg-slate-50' };
      default: return { primary: 'bg-emerald-500', text: 'text-emerald-600', border: 'border-emerald-200', light: 'bg-emerald-50' };
    }
  };

  const theme = getRoleTheme();

  if (view === 'login') return <LoginView onLogin={handleLogin} onSwitch={() => setView('signup')} />;
  if (view === 'signup') return <SignupView onSignup={handleSignup} onSwitch={() => setView('login')} />;

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 text-white transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0",
        user?.role === 'asha' ? "bg-indigo-950" : user?.role === 'government' ? "bg-slate-950" : "bg-emerald-950",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex flex-col h-full">
          <div className="flex items-center gap-3 mb-10">
            <div className={cn("p-2 rounded-lg", theme.primary)}>
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Health Guard</h1>
          </div>

          <nav className="flex-1 space-y-1">
            <NavItem icon={<LayoutDashboard className="w-5 h-5" />} label="Dashboard" active theme={theme} />
            {user?.role === 'citizen' && <NavItem icon={<Plus className="w-5 h-5" />} label="New Report" theme={theme} />}
            <NavItem icon={<MapPin className="w-5 h-5" />} label="Live Map" theme={theme} />
            <NavItem icon={<Users className="w-5 h-5" />} label="Directory" theme={theme} />
          </nav>

          <div className="mt-auto pt-6 border-t border-slate-800">
            <div className="flex items-center gap-3 mb-6 px-2">
              <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center">
                <UserIcon className="w-6 h-6 text-slate-300" />
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-medium truncate">{user?.username}</p>
                <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-2 py-2 text-slate-400 hover:text-white transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-sm font-medium">Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 lg:px-8">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden p-2 -ml-2">
            <Menu className="w-6 h-6 text-slate-600" />
          </button>
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-bold text-slate-800">
              {user?.role === 'citizen' ? 'Citizen Portal' : user?.role === 'asha' ? 'ASHA Worker Portal' : 'Government Official Portal'}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className={cn("text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider", theme.light, theme.text)}>
              {user?.district || 'Central'}
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 lg:p-8">
          {user?.role === 'citizen' && <CitizenDashboard user={user} records={records} onRefresh={fetchRecords} token={token!} />}
          {user?.role === 'asha' && <ASHADashboard user={user} records={records} onRefresh={fetchRecords} token={token!} />}
          {user?.role === 'government' && <GovernmentDashboard user={user} records={records} onRefresh={fetchRecords} token={token!} />}
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active = false, theme }: { icon: React.ReactNode, label: string, active?: boolean, theme: any }) {
  return (
    <a href="#" className={cn(
      "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
      active ? theme.primary + " text-white" : "text-slate-400 hover:text-white hover:bg-white/10"
    )}>
      {icon}
      {label}
    </a>
  );
}

function LoginView({ onLogin, onSwitch }: { onLogin: (e: React.FormEvent<HTMLFormElement>) => void, onSwitch: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-slate-200/50 p-8 border border-slate-100"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 bg-emerald-500 rounded-xl mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Health Guard</h1>
          <p className="text-slate-500 text-sm mt-1">Sign in to your account</p>
        </div>

        <form onSubmit={onLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
            <input 
              name="email" 
              type="email" 
              required 
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
              placeholder="name@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input 
              name="password" 
              type="password" 
              required 
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
              placeholder="••••••••"
            />
          </div>
          <button 
            type="submit"
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2 rounded-lg transition-colors shadow-lg shadow-emerald-500/20"
          >
            Sign In
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Don't have an account?{' '}
          <button onClick={onSwitch} className="text-emerald-600 font-semibold hover:underline">Sign up</button>
        </p>
      </motion.div>
    </div>
  );
}

function SignupView({ onSignup, onSwitch }: { onSignup: (e: React.FormEvent<HTMLFormElement>) => void, onSwitch: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg bg-white rounded-2xl shadow-xl shadow-slate-200/50 p-8 border border-slate-100"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 bg-emerald-500 rounded-xl mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Create Account</h1>
          <p className="text-slate-500 text-sm mt-1">Join the Health Guard network</p>
        </div>

        <form onSubmit={onSignup} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
            <input name="username" required className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input name="email" type="email" required className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input name="password" type="password" required className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
            <select name="role" required className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500">
              <option value="citizen">Citizen</option>
              <option value="asha">ASHA Worker</option>
              <option value="government">Government Official</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">District</label>
            <input name="district" placeholder="e.g. Mumbai" className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <button 
            type="submit"
            className="md:col-span-2 w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2 rounded-lg transition-colors mt-4"
          >
            Create Account
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{' '}
          <button onClick={onSwitch} className="text-emerald-600 font-semibold hover:underline">Sign in</button>
        </p>
      </motion.div>
    </div>
  );
}

function CitizenDashboard({ user, records, onRefresh, token }: { user: User, records: HealthRecord[], onRefresh: () => void, token: string }) {
  const [showForm, setShowForm] = useState(false);
  const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  const fetchLocation = () => {
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      (err) => {
        console.error(err);
        alert("Could not get location. Please enable location permissions.");
        setLocating(false);
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());
    
    const payload = {
      ...data,
      age: parseInt(data.age as string),
      latitude: parseFloat(data.latitude as string) || 0,
      longitude: parseFloat(data.longitude as string) || 0,
      status: data.status || 'Normal'
    };

    try {
      const res = await fetch('/api/health/submit', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert('Report submitted successfully');
        setShowForm(false);
        onRefresh();
      }
    } catch (err) {
      alert('Submission failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">Citizen Portal</h3>
          <p className="text-slate-500">Submit health report and view map</p>
        </div>
        <button 
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-emerald-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-emerald-600 transition-colors"
        >
          <Plus className="w-5 h-5" />
          New Health Report
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                Recent Reports
              </h4>
            </div>
            <div className="divide-y divide-slate-100">
              {records.length === 0 ? (
                <div className="p-8 text-center text-slate-400">No reports found. Submit your first report.</div>
              ) : (
                records.map(record => (
                  <div key={record.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{record.problem}</p>
                      <p className="text-xs text-slate-500">{new Date(record.created_at).toLocaleDateString()} • {record.village}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        "text-xs font-bold px-2 py-1 rounded-full uppercase",
                        record.status === 'Emergency' ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"
                      )}>
                        {record.status}
                      </span>
                      <span className={cn(
                        "text-xs font-medium px-2 py-1 rounded-full border",
                        record.process_status === 'Resolved' ? "border-green-200 text-green-600 bg-green-50" :
                        record.process_status === 'In Progress' ? "border-orange-200 text-orange-600 bg-orange-50" :
                        "border-slate-200 text-slate-500 bg-slate-50"
                      )}>
                        {record.process_status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm h-[300px]">
            <h4 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-500" />
              Your Location
            </h4>
            <div className="h-[220px] rounded-lg overflow-hidden border border-slate-100">
              {location && (
                <MapContainer center={[location.lat, location.lng]} zoom={13} scrollWheelZoom={false}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker position={[location.lat, location.lng]}>
                    <Popup>You are here</Popup>
                  </Marker>
                </MapContainer>
              )}
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <h3 className="text-xl font-bold text-slate-900">New Health Report</h3>
                <button onClick={() => setShowForm(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                    <input name="name" required className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Age</label>
                    <input name="age" type="number" required className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
                    <select name="gender" className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500">
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Ward Number</label>
                    <input name="ward_no" className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Village / City</label>
                    <input name="village" required className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">District</label>
                    <input name="district" required className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Latitude</label>
                    <input name="latitude" value={location?.lat || ''} readOnly required className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Longitude</label>
                    <input name="longitude" value={location?.lng || ''} readOnly required className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none" />
                  </div>
                </div>

                <button 
                  type="button"
                  onClick={fetchLocation}
                  disabled={locating}
                  className="flex items-center justify-center gap-2 w-full py-3 border-2 border-dashed border-emerald-200 text-emerald-600 rounded-xl hover:bg-emerald-50 transition-all font-medium disabled:opacity-50"
                >
                  <MapPin className={cn("w-5 h-5", locating && "animate-bounce")} />
                  {locating ? "Fetching Location..." : "Use Current Location"}
                </button>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Problem Facing</label>
                    <textarea name="problem" required rows={2} className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Symptoms</label>
                    <textarea name="symptoms" rows={2} className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" />
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" name="status" value="Emergency" className="w-5 h-5 text-red-600 rounded border-slate-300 focus:ring-red-500" />
                    <div>
                      <p className="font-bold text-red-600">Mark as Emergency</p>
                      <p className="text-xs text-slate-500">This will trigger immediate alerts to ASHA workers and officials.</p>
                    </div>
                  </label>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-emerald-500/20"
                >
                  Submit Health Report
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ASHADashboard({ user, records, onRefresh, token }: { user: User, records: HealthRecord[], onRefresh: () => void, token: string }) {
  const [filter, setFilter] = useState<'all' | 'Emergency' | 'Normal'>('all');
  
  const filteredRecords = records.filter(r => filter === 'all' || r.status === filter);
  const emergencyCount = records.filter(r => r.status === 'Emergency' && r.process_status !== 'Resolved').length;

  const updateStatus = async (id: number, status: string) => {
    try {
      await fetch(`/api/health/status/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ process_status: status })
      });
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h3 className="text-2xl font-bold text-slate-900">ASHA Worker Portal</h3>
        <p className="text-slate-500">View citizen alerts and live map</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard icon={<Users className="text-blue-500" />} label="Total Citizens" value={records.length} />
        <StatCard icon={<AlertTriangle className="text-red-500" />} label="Active Emergencies" value={emergencyCount} highlight={emergencyCount > 0} />
        <StatCard icon={<CheckCircle2 className="text-emerald-500" />} label="Resolved Cases" value={records.filter(r => r.process_status === 'Resolved').length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[600px]">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h4 className="font-semibold text-slate-700">Citizen Health Map</h4>
            <div className="flex gap-2">
              <button onClick={() => setFilter('all')} className={cn("px-2 py-1 text-xs rounded-md", filter === 'all' ? "bg-slate-200" : "hover:bg-slate-100")}>All</button>
              <button onClick={() => setFilter('Emergency')} className={cn("px-2 py-1 text-xs rounded-md", filter === 'Emergency' ? "bg-red-100 text-red-600" : "hover:bg-slate-100")}>Emergency</button>
            </div>
          </div>
          <div className="flex-1 relative">
            <MapContainer center={[19.0760, 72.8777]} zoom={10} className="h-full w-full">
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {filteredRecords.map(record => (
                <Marker 
                  key={record.id} 
                  position={[record.latitude, record.longitude]}
                  icon={getMarkerIcon(record.status, record.process_status)}
                >
                  <Popup>
                    <div className="p-1">
                      <p className="font-bold text-slate-900">{record.name}</p>
                      <p className="text-xs text-slate-500">{record.problem}</p>
                      <p className={cn("text-xs font-bold mt-1", record.status === 'Emergency' ? "text-red-500" : "text-blue-500")}>
                        {record.status}
                      </p>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[600px]">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h4 className="font-semibold text-slate-700">Recent Activity</h4>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredRecords.map(record => (
              <div key={record.id} className="p-4 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-bold text-slate-900">{record.name}</p>
                    <p className="text-xs text-slate-500">{record.village}, {record.district}</p>
                  </div>
                  <span className={cn(
                    "text-[10px] font-black px-2 py-0.5 rounded-full uppercase",
                    record.status === 'Emergency' ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"
                  )}>
                    {record.status}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mb-3 line-clamp-2">{record.problem}</p>
                <div className="flex items-center justify-between">
                  <div className="flex gap-2">
                    <button 
                      onClick={() => updateStatus(record.id, 'In Progress')}
                      className={cn(
                        "text-[10px] font-bold px-2 py-1 rounded border transition-colors",
                        record.process_status === 'In Progress' ? "bg-orange-500 text-white border-orange-500" : "border-slate-200 text-slate-500 hover:bg-slate-100"
                      )}
                    >
                      In Progress
                    </button>
                    <button 
                      onClick={() => updateStatus(record.id, 'Resolved')}
                      className={cn(
                        "text-[10px] font-bold px-2 py-1 rounded border transition-colors",
                        record.process_status === 'Resolved' ? "bg-green-500 text-white border-green-500" : "border-slate-200 text-slate-500 hover:bg-slate-100"
                      )}
                    >
                      Resolve
                    </button>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {new Date(record.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function GovernmentDashboard({ user, records, onRefresh, token }: { user: User, records: HealthRecord[], onRefresh: () => void, token: string }) {
  const [districtFilter, setDistrictFilter] = useState<string>('All');
  const districts = ['All', ...new Set(records.map(r => r.district))];
  
  const filteredRecords = records.filter(r => districtFilter === 'All' || r.district === districtFilter);
  const emergencyCount = filteredRecords.filter(r => r.status === 'Emergency').length;

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h3 className="text-2xl font-bold text-slate-900">Government Official Portal</h3>
        <p className="text-slate-500">Monitor all health data</p>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-slate-400" />
          <select 
            value={districtFilter} 
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {districts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="flex gap-4">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
            <div className="w-3 h-3 rounded-full bg-red-500"></div> Emergency
          </div>
          <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div> Normal
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-[500px]">
          <MapContainer center={[20.5937, 78.9629]} zoom={5} className="h-full w-full">
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {filteredRecords.map(record => (
              <Marker 
                key={record.id} 
                position={[record.latitude, record.longitude]}
                icon={getMarkerIcon(record.status, record.process_status)}
              >
                <Popup>
                  <div className="p-2">
                    <p className="font-bold text-slate-900">{record.name}</p>
                    <p className="text-xs text-slate-500">{record.district}, {record.village}</p>
                    <hr className="my-2" />
                    <p className="text-xs font-medium text-slate-700">{record.problem}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        <div className="space-y-4">
          <div className="bg-red-50 border border-red-100 rounded-xl p-4">
            <p className="text-red-600 text-xs font-bold uppercase tracking-wider mb-1">Active Emergencies</p>
            <p className="text-3xl font-black text-red-700">{emergencyCount}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Total Records</p>
            <p className="text-3xl font-black text-slate-900">{filteredRecords.length}</p>
          </div>
          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
            <p className="text-emerald-600 text-xs font-bold uppercase tracking-wider mb-1">Resolution Rate</p>
            <p className="text-3xl font-black text-emerald-700">
              {filteredRecords.length > 0 ? Math.round((filteredRecords.filter(r => r.process_status === 'Resolved').length / filteredRecords.length) * 100) : 0}%
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Citizen</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Location</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Progress</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRecords.slice(0, 10).map(record => (
              <tr key={record.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4">
                  <p className="text-sm font-bold text-slate-900">{record.name}</p>
                  <p className="text-xs text-slate-500">{record.age} yrs • {record.gender}</p>
                </td>
                <td className="px-6 py-4">
                  <p className="text-sm text-slate-700">{record.village}</p>
                  <p className="text-xs text-slate-500">{record.district}</p>
                </td>
                <td className="px-6 py-4">
                  <span className={cn(
                    "text-[10px] font-black px-2 py-0.5 rounded-full uppercase",
                    record.status === 'Emergency' ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"
                  )}>
                    {record.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className={cn("w-2 h-2 rounded-full", 
                      record.process_status === 'Resolved' ? "bg-green-500" : 
                      record.process_status === 'In Progress' ? "bg-orange-500" : "bg-slate-300"
                    )}></div>
                    <span className="text-sm text-slate-600">{record.process_status}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-slate-500">
                  {new Date(record.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, highlight = false }: { icon: React.ReactNode, label: string, value: number | string, highlight?: boolean }) {
  return (
    <div className={cn(
      "bg-white p-6 rounded-2xl border transition-all shadow-sm",
      highlight ? "border-red-200 bg-red-50/50 shadow-red-100/50" : "border-slate-200"
    )}>
      <div className="flex items-center gap-4">
        <div className="p-3 bg-white rounded-xl shadow-sm border border-slate-100">
          {icon}
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="text-2xl font-bold text-slate-900">{value}</p>
        </div>
      </div>
    </div>
  );
}
