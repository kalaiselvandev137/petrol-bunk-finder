import React, { useEffect, useMemo, useState } from 'react';
import {
  X, Check, User, Briefcase, ShieldCheck, ClipboardCheck, Camera, Trash2, Eye, EyeOff, RefreshCw,
  Mail, Phone, MapPin, ChevronLeft, ChevronRight, Loader2, AlertCircle,
} from 'lucide-react';
import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';
import LookupSelect, { LookupMultiSelect } from '../../utils/LookupSelect';
import { rbacApi, orgApi } from '../../../../shared/services/apiv2/api';

// ─────────────────────────────────────────────────────────────
// v2.1 — Employee form as 4 short steps instead of one long page.
// Same props as before, so EmployeePage.jsx works unchanged.
// ─────────────────────────────────────────────────────────────
const STEPS = [
  { key: 'personal', label: 'Personal', hint: 'Name, contact & photo', icon: User },
  { key: 'job', label: 'Job details', hint: 'Department, team, manager', icon: Briefcase },
  { key: 'access', label: 'Role & login', hint: 'What they can access', icon: ShieldCheck },
  { key: 'review', label: 'Review', hint: 'Check and save', icon: ClipboardCheck },
];

const inputCls = 'w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition';
const iconInput = 'w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition';

function Field({ label, required, error, hint, children, className = '' }) {
  return (
    <div className={className}>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

const Section = ({ title, children }) => (
  <div className="space-y-4">
    {title && <h4 className="text-xs font-semibold text-slate-500">{title}</h4>}
    {children}
  </div>
);

const makePassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$';
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

export default function EmployeeAddandEditForm({ visible, setVisible, loading, formdata, handlechange, handlesave, handleupdate }) {
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [imagePreview, setImagePreview] = useState(null);
  const [showPwd, setShowPwd] = useState(false);
  const [roles, setRoles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [teams, setTeams] = useState([]);
  const [people, setPeople] = useState([]);

  const isEditMode = !!formdata?._id;
  const idOf = (v) => (v && typeof v === 'object' ? v._id : v || '');
  const set = (name, value) => handlechange({ target: { name, value } });

  useEffect(() => {
    if (!visible) return;
    setStep(0);
    setErrors({});
    Promise.all([rbacApi.roleOptions(), orgApi.departments(), orgApi.teams(), orgApi.people()])
      .then(([r, d, t, p]) => {
        setRoles(r.roles || []);
        setDepartments(d.departments || []);
        setTeams(t.teams || []);
        setPeople(p.people || []);
      })
      .catch((e) => console.error('Failed to load org data', e));
  }, [visible]);

  // Edit mode: if the Super Admin can see the current password, show it as text (not dots)
  useEffect(() => {
    if (visible) setShowPwd(!!formdata?._id && !!formdata?.Password);
  }, [visible, formdata?._id]);

  // photo preview
  useEffect(() => {
    const img = formdata?.Image;
    if (!img) return setImagePreview(null);
    if (Array.isArray(img) && img.length) setImagePreview(`${apiendpoint()}/${img[0]}`);
    else if (typeof img === 'string') setImagePreview(`${apiendpoint()}/${img}`);
    else if (img instanceof File) {
      const reader = new FileReader();
      reader.onload = (e) => setImagePreview(e.target?.result);
      reader.readAsDataURL(img);
    }
  }, [formdata?.Image, formdata?._id]);

  const teamsInDept = teams.filter((t) => !formdata?.Department || idOf(t.Department) === idOf(formdata.Department));
  const selectedRole = roles.find((r) => r.Key === formdata?.Role);
  const managers = people.filter((p) => p._id !== formdata?._id);

  // validation per step
  const validate = (upto) => {
    const e = {};
    const f = formdata || {};
    if (upto >= 0) {
      if (!f.First_Name?.trim()) e.First_Name = 'First name is required';
      if (!f.Email?.trim()) e.Email = 'Email is required';
      else if (!/^\S+@\S+\.\S+$/.test(f.Email)) e.Email = 'Enter a valid email';
      if (!f.Mobilenumber?.trim()) e.Mobilenumber = 'Mobile number is required';
      else if (!/^\d{10}$/.test(f.Mobilenumber.replace(/\D/g, ''))) e.Mobilenumber = 'Enter a 10-digit mobile number';
    }
    if (upto >= 2) {
      if (!f.Role) e.Role = 'Choose a role';
      if (!f.Status) e.Status = 'Choose a status';
      if (!isEditMode && !f.Password) e.Password = 'Set a password for the first login';
      else if (!isEditMode && f.Password.length < 6) e.Password = 'At least 6 characters';
    }
    setErrors(e);
    return e;
  };

  const stepOfError = (e) => {
    if (['First_Name', 'Email', 'Mobilenumber'].some((k) => e[k])) return 0;
    if (['Role', 'Status', 'Password'].some((k) => e[k])) return 2;
    return null;
  };

  const next = () => {
    const e = validate(step);
    const bad = stepOfError(e);
    if (bad !== null && bad <= step) return setStep(bad);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const submit = (ev) => {
    const e = validate(2);
    const bad = stepOfError(e);
    if (bad !== null) return setStep(bad);
    if (isEditMode) handleupdate(ev); else handlesave(ev);
  };

  const close = () => { setVisible(false); setErrors({}); setImagePreview(null); };

  const onPhoto = (e) => {
    if (e.target.files?.[0]) handlechange(e);
  };

  const done = useMemo(() => {
    const f = formdata || {};
    return [
      !!(f.First_Name && f.Email && f.Mobilenumber),
      !!(f.Department || f.Designation || f.Joining_Date),
      !!(f.Role && f.Status && (isEditMode || f.Password)),
      false,
    ];
  }, [formdata, isEditMode]);

  if (!visible) return null;
  const f = formdata || {};
  const deptName = departments.find((d) => d._id === idOf(f.Department))?.Name;
  const teamName = teams.find((t) => t._id === idOf(f.Team))?.Name;
  const mgr = people.find((p) => p._id === idOf(f.Reports_To));

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-3 sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{isEditMode ? `Edit ${f.First_Name || 'employee'}` : 'Add new employee'}</h3>
            <p className="text-sm text-slate-500">Step {step + 1} of {STEPS.length} · {STEPS[step].label}</p>
          </div>
          <button type="button" onClick={close} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"><X className="w-5 h-5" /></button>
        </div>

        {/* Mobile step bar */}
        <div className="md:hidden flex gap-1 px-4 pt-3">
          {STEPS.map((s, i) => (
            <button key={s.key} type="button" onClick={() => setStep(i)} className={`flex-1 h-1.5 rounded-full ${i <= step ? 'bg-indigo-600' : 'bg-slate-200'}`} aria-label={s.label} />
          ))}
        </div>

        <div className="flex flex-1 min-h-0">
          {/* Step nav */}
          <nav className="hidden md:block w-60 shrink-0 border-r border-gray-200 bg-slate-50 p-4 space-y-1">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              const active = i === step;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setStep(i)}
                  className={`w-full flex items-start gap-3 p-3 rounded-lg text-left transition-colors ${active ? 'bg-white border border-gray-200 shadow-sm' : 'hover:bg-white/60'}`}
                >
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${active ? 'bg-indigo-600 text-white' : done[i] ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-500'}`}>
                    {done[i] && !active ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </span>
                  <span>
                    <span className={`block text-sm font-medium ${active ? 'text-slate-900' : 'text-slate-600'}`}>{s.label}</span>
                    <span className="block text-xs text-slate-400">{s.hint}</span>
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6">
            {step === 0 && (
              <div className="space-y-8">
                <div className="flex items-center gap-5">
                  <div className="relative">
                    {imagePreview ? (
                      <img src={imagePreview} alt="" className="w-24 h-24 rounded-full object-cover border border-gray-200" />
                    ) : (
                      <div className="w-24 h-24 rounded-full bg-slate-100 flex items-center justify-center text-2xl font-semibold text-slate-400">
                        {(f.First_Name || '?').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <label className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center cursor-pointer hover:bg-slate-700" title="Upload photo">
                      <Camera className="w-4 h-4" />
                      <input type="file" name="Image" accept="image/*" className="hidden" onChange={onPhoto} />
                    </label>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">Profile photo</p>
                    <p className="text-xs text-slate-500">JPG or PNG, square works best.</p>
                    {imagePreview && (
                      <button type="button" onClick={() => { set('Image', ''); setImagePreview(null); }} className="mt-1 text-xs text-red-600 inline-flex items-center gap-1 hover:underline">
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    )}
                  </div>
                </div>

                <Section title="Basic details">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="First name" required error={errors.First_Name}>
                      <input name="First_Name" value={f.First_Name || ''} onChange={handlechange} className={inputCls} placeholder="e.g. Priya" />
                    </Field>
                    <Field label="Last name">
                      <input name="Last_Name" value={f.Last_Name || ''} onChange={handlechange} className={inputCls} placeholder="e.g. Raman" />
                    </Field>
                    <Field label="Gender">
                      <LookupSelect category="gender" name="Gender" value={f.Gender || ''} onChange={handlechange} placeholder="Select" showColor={false} quickAdd={false} />
                    </Field>
                    <Field label="Date of birth">
                      <input type="date" name="Date_of_Birth" value={f.Date_of_Birth ? String(f.Date_of_Birth).slice(0, 10) : ''} onChange={handlechange} className={inputCls} />
                    </Field>
                  </div>
                </Section>

                <Section title="Contact">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Email" required error={errors.Email} hint="Also used to log in">
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input type="email" name="Email" value={f.Email || ''} onChange={handlechange} className={iconInput} placeholder="name@company.com" />
                      </div>
                    </Field>
                    <Field label="Mobile number" required error={errors.Mobilenumber}>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input name="Mobilenumber" inputMode="numeric" maxLength={10} value={f.Mobilenumber || ''} onChange={handlechange} className={iconInput} placeholder="10-digit number" />
                      </div>
                    </Field>
                    <Field label="Address" className="sm:col-span-2">
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <textarea name="Address" rows={2} value={f.Address || ''} onChange={handlechange} className={iconInput} placeholder="House, street, city" />
                      </div>
                    </Field>
                  </div>
                </Section>

                <Section title="Emergency contact">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Name"><input name="Emergency_Contact_Name" value={f.Emergency_Contact_Name || ''} onChange={handlechange} className={inputCls} /></Field>
                    <Field label="Phone"><input name="Emergency_Contact_Phone" inputMode="numeric" value={f.Emergency_Contact_Phone || ''} onChange={handlechange} className={inputCls} /></Field>
                  </div>
                </Section>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-8">
                <Section title="Position">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Employee code"><input name="Employee_Code" value={f.Employee_Code || ''} onChange={handlechange} className={inputCls} placeholder="e.g. PM-0012" /></Field>
                    <Field label="Designation"><LookupSelect category="designation" name="Designation" value={f.Designation || ''} onChange={handlechange} placeholder="Select designation" showColor={false} /></Field>
                    <Field label="Employment type"><LookupSelect category="employment_type" name="Employment_Type" value={f.Employment_Type || ''} onChange={handlechange} placeholder="Select" /></Field>
                    <Field label="Joining date"><input type="date" name="Joining_Date" value={f.Joining_Date ? String(f.Joining_Date).slice(0, 10) : ''} onChange={handlechange} className={inputCls} /></Field>
                    <Field label="Work location" className="sm:col-span-2"><input name="Work_Location" value={f.Work_Location || ''} onChange={handlechange} className={inputCls} placeholder="e.g. Chennai HQ / Field" /></Field>
                  </div>
                </Section>

                <Section title="Where they sit">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Field label="Department">
                      <select name="Department" value={idOf(f.Department)} onChange={(e) => { handlechange(e); }} className={inputCls}>
                        <option value="">— None —</option>
                        {departments.map((d) => <option key={d._id} value={d._id}>{d.Name}</option>)}
                      </select>
                    </Field>
                    <Field label="Team" hint={f.Department && !teamsInDept.length ? 'No teams in this department yet' : undefined}>
                      <select name="Team" value={idOf(f.Team)} onChange={handlechange} className={inputCls}>
                        <option value="">— None —</option>
                        {teamsInDept.map((t) => <option key={t._id} value={t._id}>{t.Name}</option>)}
                      </select>
                    </Field>
                    <Field label="Reports to" hint="Approves their leave">
                      <select name="Reports_To" value={idOf(f.Reports_To)} onChange={handlechange} className={inputCls}>
                        <option value="">— None —</option>
                        {managers.map((p) => <option key={p._id} value={p._id}>{p.First_Name} {p.Last_Name}{p.Designation ? ` · ${p.Designation}` : ''}</option>)}
                      </select>
                    </Field>
                  </div>
                </Section>

                <Section title="Skills">
                  <LookupMultiSelect category="skill" name="Skills" value={f.Skills || []} onChange={handlechange} placeholder="Add a skill" />
                </Section>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-8">
                <Section title="Role">
                  {errors.Role && <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.Role}</p>}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {roles.map((r) => {
                      const on = f.Role === r.Key;
                      return (
                        <button
                          type="button"
                          key={r.Key}
                          onClick={() => set('Role', r.Key)}
                          className={`text-left p-3 rounded-lg border transition-colors ${on ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500' : 'border-gray-200 hover:border-gray-300'}`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: r.Color }} />
                            <span className="text-sm font-medium text-slate-900 flex-1">{r.Name}</span>
                            {on && <Check className="w-4 h-4 text-slate-900" />}
                          </span>
                          {r.Description && <span className="block text-xs text-slate-500 mt-1 line-clamp-2">{r.Description}</span>}
                        </button>
                      );
                    })}
                    {f.Role && !roles.some((r) => r.Key === f.Role) && (
                      <div className="p-3 rounded-lg border border-amber-300 bg-amber-50 text-sm">Current role: <b>{f.Role}</b> (not in the role list)</div>
                    )}
                  </div>
                </Section>

                <Section title="Login">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Status" required error={errors.Status} hint="Only active employees can log in">
                      <div className="flex rounded-lg border border-gray-300 p-1 bg-slate-50">
                        {['Active', 'Inactive'].map((s) => (
                          <button key={s} type="button" onClick={() => set('Status', s)}
                            className={`flex-1 py-1.5 rounded-md text-sm font-medium ${f.Status === s ? (s === 'Active' ? 'bg-green-600 text-white' : 'bg-slate-700 text-white') : 'text-slate-600'}`}>
                            {s}
                          </button>
                        ))}
                      </div>
                    </Field>
                    <Field label="Password" required={!isEditMode} error={errors.Password} hint={isEditMode ? (f.Password ? 'Current password — edit it to change' : 'Type a new one to change it') : 'Share it with the employee securely'}>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type={showPwd ? 'text' : 'password'}
                            name="Password"
                            value={f.Password || ''}
                            onChange={handlechange}
                            className={`${inputCls} pr-10`}
                            placeholder={isEditMode ? '••••••••' : 'Min 6 characters'}
                            autoComplete="new-password"
                          />
                          <button type="button" onClick={() => setShowPwd((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700">
                            {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        <button type="button" title="Generate password" onClick={() => { set('Password', makePassword()); setShowPwd(true); }} className="px-3 rounded-lg border border-gray-300 text-slate-600 hover:bg-slate-50">
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      </div>
                    </Field>
                  </div>
                </Section>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div className="flex items-center gap-4 p-4 rounded-xl border border-gray-200">
                  {imagePreview ? <img src={imagePreview} alt="" className="w-16 h-16 rounded-full object-cover" /> : (
                    <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-xl font-semibold text-slate-400">{(f.First_Name || '?').charAt(0)}</div>
                  )}
                  <div className="min-w-0">
                    <p className="text-lg font-semibold text-slate-900">{f.First_Name} {f.Last_Name}</p>
                    <p className="text-sm text-slate-500">{f.Designation || 'No designation'}{deptName ? ` · ${deptName}` : ''}</p>
                    {selectedRole && <span className="inline-flex items-center gap-1.5 mt-1 text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: `${selectedRole.Color}1f`, color: selectedRole.Color }}><span className="w-1.5 h-1.5 rounded-full" style={{ background: selectedRole.Color }} />{selectedRole.Name}</span>}
                  </div>
                  <span className={`ml-auto text-xs font-semibold px-2.5 py-1 rounded-full ${f.Status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>{f.Status || 'No status'}</span>
                </div>

                {[
                  ['Personal', 0, [['Email', f.Email], ['Mobile', f.Mobilenumber], ['Gender', f.Gender], ['Date of birth', f.Date_of_Birth && String(f.Date_of_Birth).slice(0, 10)], ['Address', f.Address], ['Emergency contact', [f.Emergency_Contact_Name, f.Emergency_Contact_Phone].filter(Boolean).join(' · ')]]],
                  ['Job', 1, [['Employee code', f.Employee_Code], ['Employment type', f.Employment_Type], ['Joining date', f.Joining_Date && String(f.Joining_Date).slice(0, 10)], ['Team', teamName], ['Reports to', mgr && `${mgr.First_Name} ${mgr.Last_Name || ''}`], ['Work location', f.Work_Location], ['Skills', (f.Skills || []).join(', ')]]],
                ].map(([title, s, rows]) => (
                  <div key={title} className="rounded-xl border border-gray-200">
                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100">
                      <p className="text-sm font-semibold text-slate-900">{title}</p>
                      <button type="button" onClick={() => setStep(s)} className="text-xs text-blue-600 hover:underline">Edit</button>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 p-4 text-sm">
                      {rows.map(([k, v]) => (
                        <div key={k} className="flex gap-2"><dt className="text-slate-500 w-32 shrink-0">{k}</dt><dd className="text-slate-900 break-words">{v || <span className="text-slate-300">—</span>}</dd></div>
                      ))}
                    </dl>
                  </div>
                ))}
                {Object.keys(errors).length > 0 && (
                  <div className="p-3 rounded-lg bg-red-50 text-sm text-red-700">Please fix: {Object.values(errors).join(', ')}</div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-200 bg-white">
          <button type="button" onClick={() => (step === 0 ? close() : setStep(step - 1))} disabled={loading}
            className="inline-flex items-center gap-1 px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            {step === 0 ? 'Cancel' : <><ChevronLeft className="w-4 h-4" /> Back</>}
          </button>
          <div className="flex gap-2">
            {isEditMode && step < STEPS.length - 1 && (
              <button type="button" onClick={submit} disabled={loading} className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                Save now
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={next} className="inline-flex items-center gap-1 px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="button" onClick={submit} disabled={loading} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {isEditMode ? 'Update employee' : 'Create employee'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
