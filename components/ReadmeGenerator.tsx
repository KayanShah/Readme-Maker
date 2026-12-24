'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import { defaultFormData } from '@/lib/defaultData';
import { generateReadme } from '@/lib/generateReadme';
import type { FormData, Achievement, Badge, BadgeCategory, Goal } from '@/lib/types';

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

const STORAGE_KEY = 'readme-maker-draft-v2';
const STORAGE_EVENT = 'readme-maker-draft-change';

function subscribeToDraft(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(STORAGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(STORAGE_EVENT, onChange);
  };
}

function getDraftSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.error('Unable to access the saved README draft.', error);
    return null;
  }
}

function parseDraft(snapshot: string | null): FormData {
  if (!snapshot) return defaultFormData;
  try {
    const parsed: unknown = JSON.parse(snapshot);
    return isStoredFormData(parsed) ? parsed : defaultFormData;
  } catch (error) {
    console.error('Unable to parse the saved README draft.', error);
    return defaultFormData;
  }
}

function isStoredFormData(value: unknown): value is FormData {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  const stringFields = [
    'name', 'location', 'typingLines', 'tagline', 'bio', 'githubUsername', 'email',
    'whatIBuildLeftTitle', 'whatIBuildLeftDesc', 'whatIBuildRightTitle',
    'whatIBuildRightDesc', 'goalsYear', 'statsHeading', 'whatIBuildHeading',
    'achievementsHeading', 'techStackHeading', 'footerCallout', 'footerThanks',
    'shoutoutUsername', 'shoutoutMessage',
  ];
  const booleanFields = [
    'showTrophies', 'showChart', 'showTools', 'showOpenToCollab',
    'showLiveBadges', 'showCommitRank',
  ];
  return stringFields.every(field => typeof record[field] === 'string')
    && booleanFields.every(field => typeof record[field] === 'boolean')
    && Array.isArray(record.achievements)
    && Array.isArray(record.badgeCategories)
    && Array.isArray(record.featuredRepos)
    && Array.isArray(record.goals);
}

type Section =
  | 'profile'
  | 'build'
  | 'achievements'
  | 'techstack'
  | 'projects'
  | 'goals'
  | 'shoutout'
  | 'text'
  | 'options';

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'profile', label: 'Profile' },
  { id: 'build', label: 'What I build' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'techstack', label: 'Tech stack' },
  { id: 'projects', label: 'Projects' },
  { id: 'goals', label: 'Goals' },
  { id: 'shoutout', label: 'Shoutout' },
  { id: 'text', label: 'Headings and footer' },
  { id: 'options', label: 'Options' },
];

// ── Reusable input primitives ──────────────────────────────────────────────────

function Label({ children }: { children: React.ReactNode }) {
  return <span className="field-label">{children}</span>;
}

function Input({
  value,
  onChange,
  placeholder,
  className = '',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <input
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className={`field-control ${className}`}
    />
  );
}

function Textarea({
  value,
  onChange,
  placeholder,
  rows = 3,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="field-control field-textarea"
    />
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <div className="toggle-row">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`toggle-switch ${checked ? 'is-on' : ''}`}
      >
        <span />
      </button>
      <span className="toggle-label">{label}</span>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="section-title">{children}</h2>;
}

function FieldGroup({ children }: { children: React.ReactNode }) {
  return <div className="field-group">{children}</div>;
}

function AddButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      type="button"
      className="add-button"
    >
      <span className="text-base leading-none">+</span> {label}
    </button>
  );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      type="button"
      className="remove-button"
      title="Remove"
      aria-label="Remove item"
    >
      ×
    </button>
  );
}

// ── Section components ─────────────────────────────────────────────────────────

function ProfileSection({
  form,
  update,
}: {
  form: FormData;
  update: <K extends keyof FormData>(k: K, v: FormData[K]) => void;
}) {
  return (
    <div>
      <SectionTitle>Profile Info</SectionTitle>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <FieldGroup>
          <Label>Name</Label>
          <Input value={form.name} onChange={v => update('name', v)} placeholder="Kayan Shah" />
        </FieldGroup>
        <FieldGroup>
          <Label>Location</Label>
          <Input value={form.location} onChange={v => update('location', v)} placeholder="London" />
        </FieldGroup>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <FieldGroup>
          <Label>GitHub Username</Label>
          <Input value={form.githubUsername} onChange={v => update('githubUsername', v)} placeholder="KayanShah" />
        </FieldGroup>
        <FieldGroup>
          <Label>Email</Label>
          <Input value={form.email} onChange={v => update('email', v)} placeholder="hi@example.com" />
        </FieldGroup>
      </div>
      <FieldGroup>
        <Label>Typing SVG Lines (one per line)</Label>
        <Textarea
          value={form.typingLines}
          onChange={v => update('typingLines', v)}
          placeholder={"Hi there! I'm Kayan 👋\nBuilder. Leader. Engineer.\nWelcome to my GitHub!"}
          rows={4}
        />
        <p className="text-xs text-slate-400 mt-1">Each line scrolls one after another in your typing SVG header.</p>
      </FieldGroup>
      <FieldGroup>
        <Label>Tagline (blockquote)</Label>
        <Input
          value={form.tagline}
          onChange={v => update('tagline', v)}
          placeholder="Founder. Team Leader. Engineer."
        />
      </FieldGroup>
      <FieldGroup>
        <Label>Bio Paragraph (markdown supported)</Label>
        <Textarea
          value={form.bio}
          onChange={v => update('bio', v)}
          placeholder="I'm **Your Name** — a student engineer based in..."
          rows={5}
        />
      </FieldGroup>
    </div>
  );
}

function BuildSection({
  form,
  update,
}: {
  form: FormData;
  update: <K extends keyof FormData>(k: K, v: FormData[K]) => void;
}) {
  return (
    <div>
      <SectionTitle>What I Build</SectionTitle>
      <p className="text-xs text-slate-500 mb-4">These appear as a 2-column table under the GitHub Stats section.</p>
      <div className="bg-slate-50 rounded-lg p-4 mb-4">
        <p className="text-xs font-bold text-[#0F3460] mb-2 uppercase tracking-wide">Left Column</p>
        <FieldGroup>
          <Label>Title</Label>
          <Input value={form.whatIBuildLeftTitle} onChange={v => update('whatIBuildLeftTitle', v)} placeholder="AI & Software" />
        </FieldGroup>
        <FieldGroup>
          <Label>Description</Label>
          <Textarea
            value={form.whatIBuildLeftDesc}
            onChange={v => update('whatIBuildLeftDesc', v)}
            placeholder="Python, Swift/SwiftUI, and LLMs..."
            rows={2}
          />
        </FieldGroup>
      </div>
      <div className="bg-slate-50 rounded-lg p-4">
        <p className="text-xs font-bold text-[#0F3460] mb-2 uppercase tracking-wide">Right Column</p>
        <FieldGroup>
          <Label>Title</Label>
          <Input value={form.whatIBuildRightTitle} onChange={v => update('whatIBuildRightTitle', v)} placeholder="Engineering & Robotics" />
        </FieldGroup>
        <FieldGroup>
          <Label>Description</Label>
          <Textarea
            value={form.whatIBuildRightDesc}
            onChange={v => update('whatIBuildRightDesc', v)}
            placeholder="Full-scale electric cars to VEX competition robots..."
            rows={2}
          />
        </FieldGroup>
      </div>
    </div>
  );
}

function AchievementsSection({
  form,
  setAchievements,
}: {
  form: FormData;
  setAchievements: (fn: (prev: Achievement[]) => Achievement[]) => void;
}) {
  function addRow() {
    setAchievements(prev => [...prev, { id: uid(), emoji: '🏆', title: '', scope: '' }]);
  }

  function removeRow(id: string) {
    setAchievements(prev => prev.filter(a => a.id !== id));
  }

  function updateRow(id: string, field: keyof Achievement, value: string) {
    setAchievements(prev => prev.map(a => (a.id === id ? { ...a, [field]: value } : a)));
  }

  return (
    <div>
      <SectionTitle>Honours & Achievements</SectionTitle>
      <p className="text-xs text-slate-500 mb-4">Title supports markdown (bold, links, etc).</p>
      <div className="space-y-3">
        {form.achievements.map((a, i) => (
          <div key={a.id} className="bg-slate-50 rounded-lg p-3 border border-slate-100">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold text-slate-400">#{i + 1}</span>
              <div className="flex-1" />
              <RemoveButton onClick={() => removeRow(a.id)} />
            </div>
            <div className="grid grid-cols-[64px_1fr_140px] gap-2">
              <div>
                <Label>Emoji</Label>
                <Input value={a.emoji} onChange={v => updateRow(a.id, 'emoji', v)} placeholder="🏆" />
              </div>
              <div>
                <Label>Achievement (markdown)</Label>
                <Input value={a.title} onChange={v => updateRow(a.id, 'title', v)} placeholder="**Title** — description" />
              </div>
              <div>
                <Label>Scope</Label>
                <Input value={a.scope} onChange={v => updateRow(a.id, 'scope', v)} placeholder="🌍 Global" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <AddButton onClick={addRow} label="Add achievement" />
    </div>
  );
}

function BadgeChip({
  badge,
  onRemove,
}: {
  badge: Badge;
  onRemove: () => void;
}) {
  const color = badge.color.replace('#', '');
  const previewUrl = `https://img.shields.io/badge/${badge.label.replace(/ /g, '_').replace(/-/g, '--')}-${color}?style=flat-square${badge.logo ? `&logo=${badge.logo}` : ''}${badge.logoColor ? `&logoColor=${badge.logoColor}` : ''}`;

  return (
    <div className="flex items-center gap-1 bg-white border border-slate-200 rounded px-2 py-1 text-xs group">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={previewUrl} alt={badge.label} className="h-4 max-w-[120px] object-contain" />
      <button
        onClick={onRemove}
        className="text-slate-300 hover:text-red-400 transition-colors leading-none opacity-0 group-hover:opacity-100 ml-0.5"
      >
        ×
      </button>
    </div>
  );
}

function TechStackSection({
  form,
  setBadgeCategories,
}: {
  form: FormData;
  setBadgeCategories: (fn: (prev: BadgeCategory[]) => BadgeCategory[]) => void;
}) {
  const [newBadge, setNewBadge] = useState<Record<string, { label: string; color: string; logo: string; logoColor: string }>>({});
  const [expandedCat, setExpandedCat] = useState<string | null>(form.badgeCategories[0]?.id ?? null);

  function addCategory() {
    const id = uid();
    setBadgeCategories(prev => [...prev, { id, name: 'New Category', badges: [] }]);
    setExpandedCat(id);
  }

  function removeCategory(id: string) {
    setBadgeCategories(prev => prev.filter(c => c.id !== id));
  }

  function updateCategoryName(id: string, name: string) {
    setBadgeCategories(prev => prev.map(c => (c.id === id ? { ...c, name } : c)));
  }

  function removeBadge(catId: string, badgeId: string) {
    setBadgeCategories(prev =>
      prev.map(c => (c.id === catId ? { ...c, badges: c.badges.filter(b => b.id !== badgeId) } : c))
    );
  }

  function addBadge(catId: string) {
    const nb = newBadge[catId];
    if (!nb?.label?.trim()) return;
    const badge: Badge = {
      id: uid(),
      label: nb.label.trim(),
      color: nb.color.replace('#', '') || '555555',
      logo: nb.logo.trim(),
      logoColor: nb.logoColor.trim() || 'white',
    };
    setBadgeCategories(prev =>
      prev.map(c => (c.id === catId ? { ...c, badges: [...c.badges, badge] } : c))
    );
    setNewBadge(prev => ({ ...prev, [catId]: { label: '', color: '#555555', logo: '', logoColor: 'white' } }));
  }

  function getNb(catId: string) {
    return newBadge[catId] ?? { label: '', color: '#555555', logo: '', logoColor: 'white' };
  }

  function setNb(catId: string, field: string, val: string) {
    setNewBadge(prev => ({
      ...prev,
      [catId]: { ...(prev[catId] ?? { label: '', color: '#555555', logo: '', logoColor: 'white' }), [field]: val },
    }));
  }

  return (
    <div>
      <SectionTitle>Tech Stack</SectionTitle>
      <div className="space-y-2">
        {form.badgeCategories.map(cat => (
          <div key={cat.id} className="border border-slate-200 rounded-lg overflow-hidden">
            <div
              className="flex items-center gap-2 px-3 py-2 bg-slate-50 cursor-pointer"
              onClick={() => setExpandedCat(expandedCat === cat.id ? null : cat.id)}
            >
              <span className="text-sm font-semibold text-slate-700 flex-1">{cat.name}</span>
              <span className="text-xs text-slate-400">{cat.badges.length} badges</span>
              <span className="text-slate-400">{expandedCat === cat.id ? '▲' : '▼'}</span>
              <button
                onClick={e => { e.stopPropagation(); removeCategory(cat.id); }}
                className="text-slate-300 hover:text-red-400 transition-colors text-base leading-none"
              >
                ×
              </button>
            </div>

            {expandedCat === cat.id && (
              <div className="p-3">
                <FieldGroup>
                  <Label>Category Name</Label>
                  <Input
                    value={cat.name}
                    onChange={v => updateCategoryName(cat.id, v)}
                    placeholder="Languages"
                  />
                </FieldGroup>

                <div className="flex flex-wrap gap-2 mb-3">
                  {cat.badges.map(b => (
                    <BadgeChip
                      key={b.id}
                      badge={b}
                      onRemove={() => removeBadge(cat.id, b.id)}
                    />
                  ))}
                  {cat.badges.length === 0 && (
                    <p className="text-xs text-slate-400">No badges yet. Add one below.</p>
                  )}
                </div>

                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <p className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-wide">Add Badge</p>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <div>
                      <Label>Label</Label>
                      <Input
                        value={getNb(cat.id).label}
                        onChange={v => setNb(cat.id, 'label', v)}
                        placeholder="Python"
                      />
                    </div>
                    <div>
                      <Label>Color (hex)</Label>
                      <div className="flex gap-1">
                        <input
                          type="color"
                          value={getNb(cat.id).color.startsWith('#') ? getNb(cat.id).color : `#${getNb(cat.id).color}`}
                          onChange={e => setNb(cat.id, 'color', e.target.value)}
                          className="w-8 h-[30px] rounded border border-slate-200 cursor-pointer"
                        />
                        <Input
                          value={getNb(cat.id).color}
                          onChange={v => setNb(cat.id, 'color', v)}
                          placeholder="3670A0"
                          className="flex-1"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <div>
                      <Label>Logo (Simple Icons name)</Label>
                      <Input
                        value={getNb(cat.id).logo}
                        onChange={v => setNb(cat.id, 'logo', v)}
                        placeholder="python"
                      />
                    </div>
                    <div>
                      <Label>Logo Color</Label>
                      <Input
                        value={getNb(cat.id).logoColor}
                        onChange={v => setNb(cat.id, 'logoColor', v)}
                        placeholder="white"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => addBadge(cat.id)}
                    className="w-full py-1.5 bg-[#0F3460] text-white text-xs font-semibold rounded-md hover:bg-[#0F3460]/90 transition-colors"
                  >
                    Add Badge
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <AddButton onClick={addCategory} label="Add category" />
    </div>
  );
}

function ProjectsSection({
  form,
  update,
}: {
  form: FormData;
  update: <K extends keyof FormData>(k: K, v: FormData[K]) => void;
}) {
  const repos = [...form.featuredRepos];
  while (repos.length < 4) repos.push('');

  function updateRepo(index: number, value: string) {
    const next = [...repos];
    next[index] = value;
    update('featuredRepos', next);
  }

  return (
    <div>
      <SectionTitle>Featured Projects</SectionTitle>
      <p className="text-xs text-slate-500 mb-4">
        Up to 4 repos from your GitHub. Leave blank to skip. Cards are shown 2 per row.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {repos.slice(0, 4).map((repo, i) => (
          <FieldGroup key={i}>
            <Label>Repo {i + 1}</Label>
            <Input
              value={repo}
              onChange={v => updateRepo(i, v)}
              placeholder={`your-repo-name`}
            />
          </FieldGroup>
        ))}
      </div>
      <p className="text-xs text-slate-400 mt-2">
        Project cards are generated by <a href="https://gh.kayanshah.com/pin/" target="_blank" rel="noreferrer">gh.kayanshah.com/pin</a>.
      </p>
    </div>
  );
}

function GoalsSection({
  form,
  update,
  setGoals,
}: {
  form: FormData;
  update: <K extends keyof FormData>(k: K, v: FormData[K]) => void;
  setGoals: (fn: (prev: Goal[]) => Goal[]) => void;
}) {
  function addGoal() {
    setGoals(prev => [...prev, { id: uid(), text: '', completed: false, note: '' }]);
  }

  function removeGoal(id: string) {
    setGoals(prev => prev.filter(g => g.id !== id));
  }

  function updateGoal(id: string, field: keyof Goal, value: string | boolean) {
    setGoals(prev => prev.map(g => (g.id === id ? { ...g, [field]: value } : g)));
  }

  return (
    <div>
      <SectionTitle>Goals</SectionTitle>
      <FieldGroup>
        <Label>Year</Label>
        <Input value={form.goalsYear} onChange={v => update('goalsYear', v)} placeholder="2026" className="w-24" />
      </FieldGroup>
      <div className="space-y-3">
        {form.goals.map((g, i) => (
          <div key={g.id} className="bg-slate-50 rounded-lg p-3 border border-slate-100">
            <div className="flex items-center gap-2 mb-2">
              <input
                type="checkbox"
                checked={g.completed}
                onChange={e => updateGoal(g.id, 'completed', e.target.checked)}
                className="w-4 h-4 accent-[#0F3460]"
              />
              <span className="text-xs text-slate-400">#{i + 1} {g.completed ? '(completed)' : ''}</span>
              <div className="flex-1" />
              <RemoveButton onClick={() => removeGoal(g.id)} />
            </div>
            <FieldGroup>
              <Label>Goal text (markdown supported)</Label>
              <Input value={g.text} onChange={v => updateGoal(g.id, 'text', v)} placeholder="Reach **1,000 GitHub followers**" />
            </FieldGroup>
            {g.completed && (
              <FieldGroup>
                <Label>Completion note (shown in italics)</Label>
                <Input value={g.note} onChange={v => updateGoal(g.id, 'note', v)} placeholder="Won the Judges Award at VEX Worlds 2026" />
              </FieldGroup>
            )}
          </div>
        ))}
      </div>
      <AddButton onClick={addGoal} label="Add goal" />
    </div>
  );
}

function ShoutoutSection({
  form,
  update,
}: {
  form: FormData;
  update: <K extends keyof FormData>(k: K, v: FormData[K]) => void;
}) {
  return (
    <div>
      <SectionTitle>Shoutout</SectionTitle>
      <FieldGroup>
        <Label>GitHub Username (without @)</Label>
        <Input
          value={form.shoutoutUsername}
          onChange={v => update('shoutoutUsername', v)}
          placeholder="PanshulVempalli"
        />
      </FieldGroup>
      <FieldGroup>
        <Label>Message</Label>
        <Textarea
          value={form.shoutoutMessage}
          onChange={v => update('shoutoutMessage', v)}
          placeholder="go check out his profile! I do loads of projects with him!"
          rows={2}
        />
      </FieldGroup>
      <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-500 font-mono">
        🤝 Shoutout to [<span className="text-[#0F3460]">**@{form.shoutoutUsername || 'username'}**</span>](...) — {form.shoutoutMessage || 'message'}
      </div>
    </div>
  );
}

function TextSection({
  form,
  update,
}: {
  form: FormData;
  update: <K extends keyof FormData>(k: K, v: FormData[K]) => void;
}) {
  return (
    <div>
      <SectionTitle>Headings & Footer Text</SectionTitle>

      <div className="mb-5">
        <p className="text-xs font-bold text-[#0F3460] uppercase tracking-wide mb-3">Section Headings</p>
        <div className="space-y-3">
          <FieldGroup>
            <Label>GitHub Stats heading</Label>
            <Input value={form.statsHeading} onChange={v => update('statsHeading', v)} placeholder="GitHub Stats" />
          </FieldGroup>
          <FieldGroup>
            <Label>What I Build heading</Label>
            <Input value={form.whatIBuildHeading} onChange={v => update('whatIBuildHeading', v)} placeholder="What I Build" />
          </FieldGroup>
          <FieldGroup>
            <Label>Achievements heading</Label>
            <Input value={form.achievementsHeading} onChange={v => update('achievementsHeading', v)} placeholder="Honours & Achievements" />
          </FieldGroup>
          <FieldGroup>
            <Label>Tech Stack heading</Label>
            <Input value={form.techStackHeading} onChange={v => update('techStackHeading', v)} placeholder="Tech Stack" />
          </FieldGroup>
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-[#0F3460] uppercase tracking-wide mb-3">Footer Text</p>
        <FieldGroup>
          <Label>Call-to-action line</Label>
          <Input
            value={form.footerCallout}
            onChange={v => update('footerCallout', v)}
            placeholder="⭐ If something here was useful..."
          />
          <p className="text-xs text-slate-400 mt-1">Appears after the shoutout. Leave blank to omit.</p>
        </FieldGroup>
        <FieldGroup>
          <Label>Thanks line (markdown supported)</Label>
          <Input
            value={form.footerThanks}
            onChange={v => update('footerThanks', v)}
            placeholder="*Thanks for visiting...*"
          />
          <p className="text-xs text-slate-400 mt-1">Leave blank to omit.</p>
        </FieldGroup>
      </div>
    </div>
  );
}

function OptionsSection({
  form,
  update,
}: {
  form: FormData;
  update: <K extends keyof FormData>(k: K, v: FormData[K]) => void;
}) {
  return (
    <div>
      <SectionTitle>Display Options</SectionTitle>
      <div className="space-y-3">
        <Toggle checked={form.showOpenToCollab} onChange={v => update('showOpenToCollab', v)} label="Show Open to Collaborations badge" />
        <Toggle checked={form.showLiveBadges} onChange={v => update('showLiveBadges', v)} label="Show live follower, stars & UK rank badges" />
        <Toggle checked={form.showCommitRank} onChange={v => update('showCommitRank', v)} label="Show GitHub commit rank badge" />
        <Toggle checked={form.showTrophies} onChange={v => update('showTrophies', v)} label="Show GitHub trophies" />
        <Toggle checked={form.showChart} onChange={v => update('showChart', v)} label="Show GitHub contribution chart" />
        <Toggle checked={form.showTools} onChange={v => update('showTools', v)} label="Show collapsible tools section" />
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function ReadmeGenerator() {
  const draftSnapshot = useSyncExternalStore(subscribeToDraft, getDraftSnapshot, () => null);
  const [formOverride, setFormOverride] = useState<FormData | null>(null);
  const form = useMemo(() => formOverride ?? parseDraft(draftSnapshot), [draftSnapshot, formOverride]);
  const [section, setSection] = useState<Section>('profile');
  const [previewMode, setPreviewMode] = useState<'raw' | 'rendered'>('raw');
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState('Your README stays in this browser');

  const readme = useMemo(() => generateReadme(form), [form]);

  function setForm(updateForm: (previous: FormData) => FormData) {
    const nextForm = updateForm(form);
    setFormOverride(nextForm);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextForm));
      setFormOverride(null);
      window.dispatchEvent(new Event(STORAGE_EVENT));
      setNotice('Saved on this device');
    } catch (error) {
      console.error('Unable to save the README draft.', error);
      setNotice('Browser storage is unavailable. Your changes will not be saved.');
    }
  }

  function update<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm(prev => ({ ...prev, [key]: value }));
  }

  // Functional updaters for lists — avoid stale-closure bugs
  function setGoals(fn: (prev: Goal[]) => Goal[]) {
    setForm(prev => ({ ...prev, goals: fn(prev.goals) }));
  }
  function setAchievements(fn: (prev: Achievement[]) => Achievement[]) {
    setForm(prev => ({ ...prev, achievements: fn(prev.achievements) }));
  }
  function setBadgeCategories(fn: (prev: BadgeCategory[]) => BadgeCategory[]) {
    setForm(prev => ({ ...prev, badgeCategories: fn(prev.badgeCategories) }));
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(readme);
      setCopied(true);
      setNotice('README copied to clipboard');
      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Unable to copy the README to the clipboard.', error);
      setNotice('Clipboard access was blocked. Download the README instead.');
    }
  }

  function handleDownload() {
    const blob = new Blob([readme], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'README.md';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleReset() {
    if (confirm('Reset all fields to default values?')) {
      setForm(() => structuredClone(defaultFormData));
    }
  }

  return (
    <main className="maker-shell">
      <header className="maker-topbar">
        <div className="maker-brand">
          <span className="brand-icon" aria-hidden="true">KS</span>
          <span>
            <strong>README Maker</strong>
            <small>GitHub profile studio</small>
          </span>
        </div>
        <div className="topbar-links">
          <a href="https://github.com/KayanShah" target="_blank" rel="noreferrer">By Kayan Shah</a>
          <a href="https://www.kayanshah.com/" target="_blank" rel="noreferrer">Portfolio <span aria-hidden="true">↗</span></a>
        </div>
      </header>

      <div className="studio-intro">
        <div>
          <p className="eyebrow">YOUR PROFILE, YOUR STORY</p>
          <h1>Make your GitHub README stand out.</h1>
          <p className="intro-copy">Shape your story, preview every change, and download a README that’s ready to ship.</p>
        </div>
        <div className="top-actions">
          <button
            type="button"
            onClick={handleReset}
            className="action-button action-quiet"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="action-button action-secondary"
          >
            <svg aria-hidden="true" width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="action-button action-primary"
          >
            {copied ? (
              <>
                <svg aria-hidden="true" width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Copied
              </>
            ) : (
              <>
                <svg aria-hidden="true" width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copy README
              </>
            )}
          </button>
        </div>
      </div>

      <div className="workspace">
        <section className="editor-pane" aria-label="README editor">
          <aside className="section-sidebar">
            <p className="sidebar-group-label">Profile builder</p>
            <nav className="section-nav" aria-label="README sections">
              {SECTIONS.map((s, index) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => setSection(s.id)}
                  aria-current={section === s.id ? 'page' : undefined}
                  className={`section-tab ${section === s.id ? 'is-active' : ''}`}
                >
                  <span className="section-number">{String(index + 1).padStart(2, '0')}</span>
                  {s.label}
                </button>
              ))}
            </nav>
            <a className="sidebar-owner" href="https://github.com/KayanShah" target="_blank" rel="noreferrer">
              <span className="sidebar-owner-mark">KS</span>
              <span><strong>Kayan Shah</strong><small>Creator of README Maker</small></span>
            </a>
          </aside>
          <div className="editor-content">
            <div className="pane-heading">
              <div>
                <p className="eyebrow">CUSTOMIZE</p>
                <h2>Build your profile</h2>
              </div>
              <span className="save-status"><span />{notice}</span>
            </div>

            <div className="form-scroll">
              {section === 'profile' && <ProfileSection form={form} update={update} />}
              {section === 'build' && <BuildSection form={form} update={update} />}
              {section === 'achievements' && <AchievementsSection form={form} setAchievements={setAchievements} />}
              {section === 'techstack' && <TechStackSection form={form} setBadgeCategories={setBadgeCategories} />}
              {section === 'projects' && <ProjectsSection form={form} update={update} />}
              {section === 'goals' && <GoalsSection form={form} update={update} setGoals={setGoals} />}
              {section === 'shoutout' && <ShoutoutSection form={form} update={update} />}
              {section === 'text' && <TextSection form={form} update={update} />}
              {section === 'options' && <OptionsSection form={form} update={update} />}
            </div>
          </div>
        </section>

        <section className="preview-pane" aria-label="README preview">
          <div className="preview-toolbar">
            <div className="preview-label">
              <span className="preview-live-dot" />
              <div><strong>Live preview</strong><small>Updates as you edit</small></div>
            </div>
            <div className="preview-controls">
              <button
                type="button"
                onClick={() => setPreviewMode('raw')}
                className={`preview-mode ${previewMode === 'raw' ? 'is-active' : ''}`}
                aria-pressed={previewMode === 'raw'}
              >
                Source
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('rendered')}
                className={`preview-mode ${previewMode === 'rendered' ? 'is-active' : ''}`}
                aria-pressed={previewMode === 'rendered'}
              >
                Rendered
              </button>
            </div>
            <span className="preview-count">
              {readme.length.toLocaleString()} chars <span>·</span> {readme.split('\n').length} lines
            </span>
          </div>

          <div className={`preview-content ${previewMode === 'raw' ? 'is-source' : 'is-rendered'}`}>
            {previewMode === 'raw' ? (
              <div className="source-document">
                <pre>
                  {readme}
                </pre>
              </div>
            ) : (
              <div className="rendered-document">
                <div className="preview-note">
                  External badges and stats render on GitHub and may not load in this preview.
                </div>
                <div className="prose prose-sm max-w-none prose-img:inline prose-img:m-0 prose-p:my-2 rendered-markdown">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeRaw, rehypeSanitize]}
                  >
                    {readme}
                  </ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
      <footer className="maker-footer">
        <span>Made with care by <a href="https://github.com/KayanShah" target="_blank" rel="noreferrer">Kayan Shah</a>.</span>
        <span>{notice}</span>
      </footer>
    </main>
  );
}
