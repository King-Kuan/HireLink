import React, { useState, useEffect } from 'react';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc,
  onSnapshot,
  query,
  where,
  getDocs
} from 'firebase/firestore';
import { db } from '../firebase';
import { Candidate, AllowedCertificate } from '../types';
import { 
  Plus, 
  Award, 
  CheckCircle, 
  XCircle, 
  Search,
  BookOpen,
  UserCheck,
  Check,
  X,
  FileText,
  Clock,
  ShieldCheck,
  ExternalLink
} from 'lucide-react';

export default function RegistrarPanel() {
  const [certificates, setCertificates] = useState<AllowedCertificate[]>([]);
  const [loading, setLoading] = useState(true);

  // Search/Filter states
  const [certSearch, setCertSearch] = useState('');
  const [certCategoryFilter, setCertCategoryFilter] = useState('all');

  // New Certificate Form states
  const [certName, setCertName] = useState('');
  const [certCategory, setCertCategory] = useState<'Academic' | 'Professional' | 'Technical' | 'Other'>('Academic');
  const [certIssuer, setCertIssuer] = useState('');
  const [certDescription, setCertDescription] = useState('');
  const [certSuccess, setCertSuccess] = useState(false);
  const [editingCert, setEditingCert] = useState<AllowedCertificate | null>(null);

  useEffect(() => {
    // Listen to allowed certificates
    const unsubCerts = onSnapshot(collection(db, 'allowed_certificates'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AllowedCertificate));
      if (list.length === 0) {
        // Seed default certificates if empty
        seedDefaultCertificates();
      } else {
        setCertificates(list);
      }
    });

    setLoading(false);

    return () => {
      unsubCerts();
    };
  }, []);

  const seedDefaultCertificates = async () => {
    const defaults: AllowedCertificate[] = [
      {
        id: 'cert_cs_ur',
        name: "Bachelor's Degree in Computer Science",
        category: 'Academic',
        issuer: 'University of Rwanda',
        status: 'active',
        description: 'Standard 4-year undergraduate degree program focusing on algorithms, computing systems, and engineering software.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'cert_ba_ur',
        name: "Bachelor's Degree in Business Administration",
        category: 'Academic',
        issuer: 'University of Rwanda',
        status: 'active',
        description: 'Standard 4-year undergraduate degree program focusing on business economics, corporate finance, and administration.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'cert_aws_cp',
        name: "AWS Certified Cloud Practitioner",
        category: 'Professional',
        issuer: 'Amazon Web Services',
        status: 'active',
        description: 'Entry-level professional certification validating overall understanding of the AWS Cloud platform.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'cert_cisco_ccna',
        name: "Cisco Certified Network Associate (CCNA)",
        category: 'Technical',
        issuer: 'Cisco Systems',
        status: 'active',
        description: 'Professional certification demonstrating foundation knowledge of networking technologies, IP addressing, and routing.',
        createdAt: new Date().toISOString()
      }
    ];

    for (const cert of defaults) {
      await setDoc(doc(db, 'allowed_certificates', cert.id), cert);
    }
  };

  // Register a new Certificate or Edit an existing one
  const handleRegisterCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCertSuccess(false);

    if (!certName.trim() || !certIssuer.trim()) {
      alert("Please fill in all required fields.");
      return;
    }

    // Prevent certificate duplicates (case-insensitive check)
    const isDuplicate = certificates.some(c => 
      c.name.toLowerCase().trim() === certName.toLowerCase().trim() && 
      (!editingCert || c.id !== editingCert.id)
    );
    if (isDuplicate) {
      alert("A certificate standard with this name already exists. Duplicates are not allowed.");
      return;
    }

    try {
      if (editingCert) {
        const updatedCert: AllowedCertificate = {
          ...editingCert,
          name: certName.trim(),
          category: certCategory,
          issuer: certIssuer.trim(),
          description: certDescription.trim() || 'No description provided.'
        };
        await setDoc(doc(db, 'allowed_certificates', editingCert.id), updatedCert);
        setEditingCert(null);
        setCertSuccess(true);
      } else {
        const certId = `cert_${Date.now()}`;
        const newCert: AllowedCertificate = {
          id: certId,
          name: certName.trim(),
          category: certCategory,
          issuer: certIssuer.trim(),
          status: 'active',
          description: certDescription.trim() || 'No description provided.',
          createdAt: new Date().toISOString()
        };
        await setDoc(doc(db, 'allowed_certificates', certId), newCert);
        setCertSuccess(true);
      }
      setCertName('');
      setCertIssuer('');
      setCertDescription('');
    } catch (err) {
      console.error("Error saving certificate:", err);
    }
  };

  const startEditingCert = (cert: AllowedCertificate) => {
    setEditingCert(cert);
    setCertName(cert.name);
    setCertCategory(cert.category);
    setCertIssuer(cert.issuer);
    setCertDescription(cert.description);
    setCertSuccess(false);
  };

  const cancelEditingCert = () => {
    setEditingCert(null);
    setCertName('');
    setCertCategory('Academic');
    setCertIssuer('');
    setCertDescription('');
    setCertSuccess(false);
  };

  // Deprecate Certificate
  const handleToggleDeprecateCertificate = async (cert: AllowedCertificate) => {
    try {
      const updatedStatus = cert.status === 'active' ? 'deprecated' : 'active';
      await setDoc(doc(db, 'allowed_certificates', cert.id), {
        status: updatedStatus
      }, { merge: true });
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Certificate
  const handleDeleteCertificate = async (certId: string) => {
    if (window.confirm("Are you sure you want to delete this certificate from system standards?")) {
      try {
        await deleteDoc(doc(db, 'allowed_certificates', certId));
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Filtered Certificates sorted alphabetically
  const filteredCertificates = certificates
    .filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(certSearch.toLowerCase()) || 
                            c.issuer.toLowerCase().includes(certSearch.toLowerCase());
      const matchesCategory = certCategoryFilter === 'all' || c.category === certCategoryFilter;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="space-y-8" id="registrar_panel_root">
      
      {/* Metrics Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Registered System Standards</p>
            <p className="text-2xl font-black text-indigo-400 mt-1">{certificates.length}</p>
          </div>
          <Award className="h-8 w-8 text-indigo-500 bg-slate-850 p-1.5 rounded-xl" />
        </div>
        <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Active Standards</p>
            <p className="text-2xl font-black text-emerald-400 mt-1">
              {certificates.filter(c => c.status === 'active').length}
            </p>
          </div>
          <CheckCircle className="h-8 w-8 text-emerald-500 bg-slate-850 p-1.5 rounded-xl" />
        </div>
        <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Deprecated Standards</p>
            <p className="text-2xl font-black text-slate-400 mt-1">
              {certificates.filter(c => c.status === 'deprecated').length}
            </p>
          </div>
          <XCircle className="h-8 w-8 text-slate-400 bg-slate-850 p-1.5 rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: Manage allowed system certificates */}
        <div className="space-y-6 lg:col-span-1">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-5">
            <div>
              <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider">
                {editingCert ? "Edit System Standard" : "Register System Standard"}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                {editingCert 
                  ? "Modifying an established certified academic credential or certification standard."
                  : "Establish new validated academic credentials or certifications allowed in system filters."}
              </p>
            </div>

            {certSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-semibold">
                ✓ Certificate standard successfully {editingCert ? "updated" : "registered"}!
              </div>
            )}

            <form onSubmit={handleRegisterCertificate} className="space-y-4 text-xs">
              {editingCert && (
                <div className="p-2.5 bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/40 rounded-xl text-amber-800 dark:text-amber-400 flex items-center justify-between font-medium">
                  <span>Currently Editing Standard</span>
                  <button 
                    type="button" 
                    onClick={cancelEditingCert} 
                    className="text-xs underline hover:text-amber-600 font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Certificate Standard Name *</label>
                <input 
                  type="text" 
                  value={certName}
                  onChange={(e) => setCertName(e.target.value)}
                  placeholder="AWS Certified Solutions Architect"
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Issuing Body / School *</label>
                <input 
                  type="text" 
                  value={certIssuer}
                  onChange={(e) => setCertIssuer(e.target.value)}
                  placeholder="Amazon Web Services"
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Standard Category *</label>
                <select
                  value={certCategory}
                  onChange={(e) => setCertCategory(e.target.value as any)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                >
                  <option value="Academic">Academic (University/School)</option>
                  <option value="Professional">Professional (Corporate/Org)</option>
                  <option value="Technical">Technical Skills Badge</option>
                  <option value="Other">Other / Vocational</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Description</label>
                <textarea 
                  value={certDescription}
                  onChange={(e) => setCertDescription(e.target.value)}
                  rows={3}
                  placeholder="Details regarding course duration, syllabus focus, and validation methodologies..."
                  className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex gap-2">
                {editingCert && (
                  <button
                    type="button"
                    onClick={cancelEditingCert}
                    className="flex-1 bg-slate-150 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer text-center"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer"
                >
                  {editingCert ? "Update Standard" : "Register Standard"}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right 2 columns: Standard lists alphabetically */}
        <div className="lg:col-span-2 space-y-6">
          {/* List of Registered System Certificates */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider">System Allowed Certificates Pool</h4>
                <p className="text-[10px] text-slate-400">Standard references allowed in system recruitment filters.</p>
              </div>

              {/* Filter */}
              <div className="flex gap-2">
                <input 
                  type="text"
                  value={certSearch}
                  onChange={(e) => setCertSearch(e.target.value)}
                  placeholder="Search standard..."
                  className="px-2.5 py-1 text-[11px] border border-slate-200 dark:border-slate-750 rounded-lg dark:bg-slate-800 text-slate-100"
                />
                <select
                  value={certCategoryFilter}
                  onChange={(e) => setCertCategoryFilter(e.target.value)}
                  className="px-1.5 py-1 text-[11px] border border-slate-200 dark:border-slate-750 rounded-lg bg-white dark:bg-slate-800 text-slate-100"
                >
                  <option value="all">All types</option>
                  <option value="Academic">Academic</option>
                  <option value="Professional">Professional</option>
                  <option value="Technical">Technical</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-1">
              {filteredCertificates.map((c) => (
                <div key={c.id} className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-850 rounded-xl space-y-2 text-xs relative group flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-start gap-2">
                      <span className={`text-[9px] font-black px-1.5 py-0.2 rounded uppercase ${
                        c.status === 'active' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                        {c.category} • {c.status}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEditingCert(c)}
                          className="text-[9px] hover:underline font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer"
                        >
                          Edit
                        </button>
                        <span className="text-slate-300">•</span>
                        <button
                          onClick={() => handleToggleDeprecateCertificate(c)}
                          className="text-[9px] hover:underline font-bold text-slate-500 cursor-pointer"
                          title="Toggle deprecate status"
                        >
                          {c.status === 'active' ? 'Deprecate' : 'Activate'}
                        </button>
                        <span className="text-slate-300">•</span>
                        <button
                          onClick={() => handleDeleteCertificate(c.id)}
                          className="text-[9px] font-bold text-rose-500 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <div>
                      <p className="font-extrabold text-slate-800 dark:text-white leading-tight">{c.name}</p>
                      <p className="text-[10px] text-indigo-600 font-bold pt-0.5">Issuer: {c.issuer}</p>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-relaxed italic">"{c.description}"</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
