import React, { useState } from 'react';
import { Bookmark, Download, FileText, Search } from 'lucide-react';
import { apiRequest } from '../api';
import { CurrentAffair, Language, StudyMaterial, UserProfile } from '../types';
import { strings, t } from '../i18n';
import { GoogleDriveWorkspace } from './GoogleDriveWorkspace';

type MaterialWithBookmark = StudyMaterial & { isBookmarked?: boolean };

interface StudyLibraryViewProps {
  lang: Language;
  user: UserProfile | null;
  materials: MaterialWithBookmark[];
  currentAffairs: CurrentAffair[];
  onRequireAuth: () => void;
  onRefreshMaterials: () => void;
}

export const StudyLibraryView: React.FC<StudyLibraryViewProps> = ({
  lang,
  user,
  materials,
  currentAffairs,
  onRequireAuth,
  onRefreshMaterials,
}) => {
  const [subTab, setSubTab] = useState<'materials' | 'affairs' | 'drive'>('materials');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [bookmarksOnly, setBookmarksOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(materials[0]?.id ?? null);
  const [frequencyFilter, setFrequencyFilter] = useState<'All' | 'Daily' | 'Weekly' | 'Monthly'>('All');

  const subjects = ['all', ...Array.from(new Set(materials.map((m) => m.subject)))];
  const filteredMaterials = materials.filter((m) => {
    if (subjectFilter !== 'all' && m.subject !== subjectFilter) return false;
    if (bookmarksOnly && !m.isBookmarked) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        m.title.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.chapter.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeMaterial =
    filteredMaterials.find((m) => m.id === selectedMaterialId) || filteredMaterials[0] || null;

  const toggleBookmark = async (materialId: string) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    await apiRequest(`/api/materials/${materialId}/bookmark`, { method: 'POST' });
    onRefreshMaterials();
  };

  const downloadSheet = (mat: MaterialWithBookmark) => {
    const body = `ARMY PREP WITH KULDEEP\nSubject: ${mat.subject} | Chapter: ${mat.chapter}\nTitle: ${mat.title}\n\n${mat.summary}\n\n${mat.content}\n`;
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${mat.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredAffairs =
    frequencyFilter === 'All'
      ? currentAffairs
      : currentAffairs.filter((c) => c.frequency === frequencyFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t(strings.nav.study, lang)}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {lang === 'hi'
              ? 'विषयवार स्टडी शीट्स, बुकमार्क और रक्षा करंट अफेयर्स आर्काइव।'
              : 'Subject-wise revision notes, personal bookmarks, and Defence Current Affairs updates.'}
          </p>
        </div>

        <div className="flex gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
          <button
            onClick={() => setSubTab('materials')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'materials'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#141B29] dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t(strings.study.materialsTab, lang)}
          </button>
          <button
            onClick={() => setSubTab('affairs')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'affairs'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#141B29] dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t(strings.study.affairsTab, lang)}
          </button>
          <button
            onClick={() => setSubTab('drive')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'drive'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#141B29] dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {lang === 'hi' ? 'Google Drive' : 'Google Drive'}
          </button>
        </div>
      </div>

      {subTab === 'drive' ? (
        <GoogleDriveWorkspace lang={lang} />
      ) : subTab === 'materials' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
              {subjects.map((sub) => (
                <button
                  key={sub}
                  onClick={() => setSubjectFilter(sub)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    subjectFilter === sub
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#141B29] dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {sub === 'all' ? (lang === 'hi' ? 'सभी विषय' : 'All Subjects') : sub}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={lang === 'hi' ? 'नोट्स खोजें...' : 'Search notes...'}
                  className="rounded-lg border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 focus:border-[#4B5320] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                onClick={() => setBookmarksOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  bookmarksOnly
                    ? 'border-[#4B5320] bg-[#4B5320]/10 text-[#4B5320] dark:border-[#FF9933] dark:text-[#FF9933]'
                    : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>{t(strings.study.bookmarksOnly, lang)}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-5">
              {filteredMaterials.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#141B29]">
                  No study sheets match this filter.
                </div>
              ) : (
                filteredMaterials.map((mat) => {
                  const selected = activeMaterial?.id === mat.id;
                  return (
                    <div
                      key={mat.id}
                      onClick={() => setSelectedMaterialId(mat.id)}
                      className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                        selected
                          ? 'border-[#4B5320] bg-white dark:border-[#FF9933] dark:bg-[#141B29]'
                          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#141B29]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {mat.subject} · {mat.chapter}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleBookmark(mat.id);
                          }}
                          className={`rounded p-1 ${
                            mat.isBookmarked
                              ? 'text-[#FF9933]'
                              : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                          }`}
                          aria-label="Bookmark"
                        >
                          <Bookmark className="h-4 w-4" fill={mat.isBookmarked ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                        {lang === 'hi' ? mat.titleHi : mat.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{mat.summary}</p>
                    </div>
                  );
                })
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#141B29]">
              {activeMaterial ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {activeMaterial.subject} · {activeMaterial.chapter}
                      </div>
                      <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                        {lang === 'hi' ? activeMaterial.titleHi : activeMaterial.title}
                      </h3>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => toggleBookmark(activeMaterial.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                      >
                        <Bookmark
                          className="h-3.5 w-3.5"
                          fill={activeMaterial.isBookmarked ? 'currentColor' : 'none'}
                        />
                        <span>{activeMaterial.isBookmarked ? 'Saved' : 'Save'}</span>
                      </button>
                      <button
                        onClick={() => downloadSheet(activeMaterial)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#4B5320] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3A4118] dark:bg-[#FF9933] dark:text-[#0A1D37]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{t(strings.study.downloadSheet, lang)}</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{activeMaterial.summary}</p>
                  <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-[#F6F7F4] p-4 font-sans text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-[#0B111C] dark:text-slate-200">
                    {activeMaterial.content}
                  </pre>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center text-slate-500">
                  <FileText className="h-8 w-8 text-slate-400" />
                  <p className="mt-2 text-sm">Select a study sheet to read.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-1 w-fit dark:bg-slate-800">
            {(['All', 'Daily', 'Weekly', 'Monthly'] as const).map((freq) => (
              <button
                key={freq}
                onClick={() => setFrequencyFilter(freq)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  frequencyFilter === freq
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#141B29] dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {freq}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredAffairs.map((ca) => (
              <article
                key={ca.id}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#141B29]"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {ca.category} · {ca.frequency} · {ca.publishedDate}
                </div>
                <h3 className="mt-1.5 text-lg font-semibold text-slate-900 dark:text-white">
                  {lang === 'hi' ? ca.titleHi : ca.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {lang === 'hi' ? ca.contentHi : ca.content}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
