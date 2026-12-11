import { deleteAppVersion, getAllAppVersions, publishAppVersion, updateAppVersion } from '../../shared/services/apiappupdate/appUpdateApi';
import React, { useCallback, useEffect, useRef, useState } from 'react';

const mb = (b) => (b ? `${(b / 1024 / 1024).toFixed(1)} MB` : '-');
const fmtDate = (d) => (d ? new Date(d).toLocaleString() : '-');

export default function AppUpdateManager() {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [form, setForm] = useState({
    versionCode: '',
    versionName: '',
    releaseNotes: '',
    forceUpdate: false,
    minSupportedVersionCode: 0,
  });
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

    const load = useCallback(async () => {
    try {
        setLoading(true);
        const j = await getAllAppVersions();
        setVersions(j.data || []);
    } catch (e) {
        setMsg({ type: 'error', text: e.message });
    } finally {
        setLoading(false);
    }
    }, []);

  useEffect(() => {
    load();
  }, [load]);

  const latest = versions[0];
  useEffect(() => {
    // suggest the next versionCode
    if (latest && !form.versionCode) {
      setForm((f) => ({ ...f, versionCode: String(latest.versionCode + 1) }));
    }
  }, [latest]); // eslint-disable-line

  const set = (k) => (e) =>
    setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const publish = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });

    if (!file) {
        return setMsg({ type: 'error', text: 'Choose an APK file' });
    }

    if (!form.versionCode || !form.versionName) {
        return setMsg({
        type: 'error',
        text: 'Version code and name are required'
        });
    }

    const fd = new FormData();
    fd.append('apk', file);

    Object.entries(form).forEach(([k, v]) => {
        fd.append(k, v);
    });

    try {
        setUploading(true);
        setProgress(0);

        await publishAppVersion(fd, setProgress);

        setMsg({
        type: 'ok',
        text: `Version ${form.versionName} published successfully.`
        });

        setFile(null);
        if (fileRef.current) fileRef.current.value = '';

        setForm({
        versionCode: '',
        versionName: '',
        releaseNotes: '',
        forceUpdate: false,
        minSupportedVersionCode: 0
        });

        setProgress(0);
        await load();

    } catch (e) {
        setMsg({
        type: 'error',
        text: e.message || 'APK upload failed'
        });
    } finally {
        setUploading(false);
    }
    };

    const patch = async (v, body) => {
        try {
            await updateAppVersion(v._id, body);
            await load();
        } catch (e) {
            setMsg({ type: 'error', text: e.message });
        }
    };

    const remove = async (v) => {
        if (!window.confirm(
            `Delete version ${v.versionName} (code ${v.versionCode}) and its APK?`
        )) return;

        try {
            await deleteAppVersion(v._id);
            await load();
        } catch (e) {
            setMsg({ type: 'error', text: e.message });
        }
    };

  const setMinSupported = (v) => {
    const val = window.prompt('Block app versions below this versionCode (0 = none):', v.minSupportedVersionCode);
    if (val !== null) patch(v, { minSupportedVersionCode: Number(val) || 0 });
  };

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-blue-500';
  const label = 'block text-xs font-semibold text-slate-600 mb-1';

  return (
    <div className="p-2 max-w-full mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">App Updates</h1>
        <p className="text-sm text-slate-500">
          Publish a new APK. Users get a prompt in the app and can download and install it.
          {latest && (
            <>
              {' '}Current live version: <b>{latest.versionName}</b> (code {latest.versionCode})
            </>
          )}
        </p>
      </div>

      {msg.text && (
        <div
          className={`rounded-lg px-4 py-2 text-sm ${
            msg.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Publish form */}
      <form onSubmit={publish} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-semibold text-slate-900">Publish new version</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={label}>Version code (must increase)</label>
            <input className={input} type="number" min="1" value={form.versionCode} onChange={set('versionCode')} />
          </div>
          <div>
            <label className={label}>Version name</label>
            <input className={input} placeholder="1.0.1" value={form.versionName} onChange={set('versionName')} />
          </div>
          <div>
            <label className={label}>Block versions below code</label>
            <input
              className={input}
              type="number"
              min="0"
              value={form.minSupportedVersionCode}
              onChange={set('minSupportedVersionCode')}
            />
          </div>
        </div>

        <div>
          <label className={label}>Release notes</label>
          <textarea className={input} rows={3} value={form.releaseNotes} onChange={set('releaseNotes')} />
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div>
            <label className={label}>APK file</label>
            <input
              ref={fileRef}
              type="file"
              accept=".apk,application/vnd.android.package-archive"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="text-sm"
            />
            {file && <span className="text-xs text-slate-500 ml-2">{mb(file.size)}</span>}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.forceUpdate} onChange={set('forceUpdate')} />
            Force update (users cannot skip)
          </label>
        </div>

        {uploading && (
          <div>
            <div className="h-2 rounded bg-slate-100 overflow-hidden">
              <div className="h-2 bg-blue-600" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs text-slate-500 mt-1">Uploading… {progress}%</p>
          </div>
        )}

        <button
          disabled={uploading}
          className="rounded-lg bg-blue-600 text-white text-sm font-semibold px-5 py-2 disabled:opacity-50"
        >
          {uploading ? 'Publishing…' : 'Publish update'}
        </button>
      </form>

      {/* Versions table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-left">
            <tr>
              <th className="px-4 py-3">Version</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Size</th>
              <th className="px-4 py-3">Published</th>
              <th className="px-4 py-3">Force</th>
              <th className="px-4 py-3">Min code</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && versions.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-slate-400">
                  No versions published yet
                </td>
              </tr>
            )}
            {versions.map((v) => (
              <tr key={v._id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-medium">{v.versionName}</td>
                <td className="px-4 py-3">{v.versionCode}</td>
                <td className="px-4 py-3">{mb(v.fileSize)}</td>
                <td className="px-4 py-3">{fmtDate(v.createdAt)}</td>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={!!v.forceUpdate}
                    onChange={(e) => patch(v, { forceUpdate: e.target.checked })}
                  />
                </td>
                <td className="px-4 py-3">
                  <button className="text-blue-600 underline" onClick={() => setMinSupported(v)}>
                    {v.minSupportedVersionCode}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => patch(v, { status: v.status === 'Active' ? 'Inactive' : 'Active' })}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      v.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {v.status}
                  </button>
                </td>
                <td className="px-4 py-3 space-x-3">
                  <a href={v.apkUrl} className="text-blue-600 underline" target="_blank" rel="noreferrer">
                    Download
                  </a>
                  <button className="text-red-600 underline" onClick={() => remove(v)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}