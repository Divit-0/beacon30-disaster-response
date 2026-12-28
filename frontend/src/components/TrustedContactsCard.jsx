import { useState } from 'react';
import { UserPlus, Pencil, Trash2, Users, Mail, Phone, X } from 'lucide-react';

const EMPTY_FORM = { name: '', email: '', phone: '' };

export default function TrustedContactsCard({ contacts, onChange }) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  const canAddMore = contacts.length < 2;

  function openAdd() {
    setEditingIndex(null);
    setForm(EMPTY_FORM);
    setError('');
    setFormOpen(true);
  }

  function openEdit(index) {
    const target = contacts[index];
    if (!target) return;
    setEditingIndex(index);
    setForm({
      name: target.name || '',
      email: target.email || '',
      phone: target.phone || '',
    });
    setError('');
    setFormOpen(true);
  }

  function handleSave(e) {
    e.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();

    if (!name) {
      setError('Name is required.');
      return;
    }
    if (!email || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }

    const entry = { name, email, phone };
    const next = [...contacts];

    if (editingIndex !== null) {
      next[editingIndex] = entry;
    } else if (next.length < 2) {
      next.push(entry);
    }

    onChange(next);
    setFormOpen(false);
    setEditingIndex(null);
    setForm(EMPTY_FORM);
    setError('');
  }

  function handleRemove(index) {
    const next = contacts.filter((_, idx) => idx !== index);
    onChange(next);
    if (editingIndex === index) {
      setFormOpen(false);
      setEditingIndex(null);
    }
  }

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-sky-400" />
          <h3 className="text-sm font-black uppercase tracking-wider text-white">
            Trusted Contacts ({contacts.length}/2)
          </h3>
        </div>

        {canAddMore && !formOpen && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-300 transition hover:bg-sky-500/25"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add
          </button>
        )}
      </div>

      <p className="mt-1 text-xs text-slate-400">
        Saved locally on this device and auto-alerted via email when you send SOS.
      </p>

      {/* Contact list */}
      {contacts.length > 0 && (
        <ul className="mt-3 space-y-2">
          {contacts.map((contact, idx) => (
            <li
              key={`${contact.email}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">
                  {contact.name}
                </p>
                <p className="flex items-center gap-1.5 truncate text-xs text-slate-400">
                  <Mail className="h-3 w-3 shrink-0" />
                  <span className="truncate">{contact.email}</span>
                </p>
                {contact.phone && (
                  <p className="flex items-center gap-1.5 text-xs text-slate-400">
                    <Phone className="h-3 w-3 shrink-0" />
                    <span>{contact.phone}</span>
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={`Edit ${contact.name}`}
                  onClick={() => openEdit(idx)}
                  className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${contact.name}`}
                  onClick={() => handleRemove(idx)}
                  className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Inline add/edit form */}
      {formOpen && (
        <form
          onSubmit={handleSave}
          className="mt-3 space-y-2.5 rounded-2xl border border-slate-700 bg-slate-950/90 p-3.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
              {editingIndex !== null ? 'Edit Contact' : 'New Trusted Contact'}
            </span>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setError('');
              }}
              aria-label="Cancel contact form"
              className="cursor-pointer rounded p-0.5 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Full name *"
            maxLength={80}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />

          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder="Email address *"
            maxLength={120}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />

          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            placeholder="Phone number (optional)"
            maxLength={25}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />

          {error && (
            <p className="text-xs font-semibold text-rose-300">{error}</p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setError('');
              }}
              className="cursor-pointer rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500"
            >
              Save Contact
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
