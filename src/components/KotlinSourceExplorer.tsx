import React, { useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderOpen } from 'lucide-react';
import cardKt from '../../android/app/src/main/java/com/kenyanmaumau/data/Card.kt?raw';
import gameStateKt from '../../android/app/src/main/java/com/kenyanmaumau/data/MauMauGameState.kt?raw';
import cardItemKt from '../../android/app/src/main/java/com/kenyanmaumau/ui/components/CardItem.kt?raw';
import screenKt from '../../android/app/src/main/java/com/kenyanmaumau/ui/screens/MauMauScreen.kt?raw';
import themeKt from '../../android/app/src/main/java/com/kenyanmaumau/ui/theme/Theme.kt?raw';
import mainActivityKt from '../../android/app/src/main/java/com/kenyanmaumau/MainActivity.kt?raw';
import appBuildGradle from '../../android/app/build.gradle.kts?raw';
import rootBuildGradle from '../../android/build.gradle.kts?raw';
import settingsGradle from '../../android/settings.gradle.kts?raw';
import manifestXml from '../../android/app/src/main/AndroidManifest.xml?raw';
import stringsXml from '../../android/app/src/main/res/values/strings.xml?raw';
import themesXml from '../../android/app/src/main/res/values/themes.xml?raw';
import { buildZipBlob } from '../utils/zipBuilder';

interface ProjectFile {
  id: string;
  label: string;
  packageGroup: string;
  zipPath: string;
  content: string;
}

const PROJECT_FILES: ProjectFile[] = [
  {
    id: 'card',
    label: 'data/Card.kt',
    packageGroup: 'data',
    zipPath: 'KenyanMauMau/app/src/main/java/com/kenyanmaumau/data/Card.kt',
    content: cardKt,
  },
  {
    id: 'gamestate',
    label: 'data/MauMauGameState.kt',
    packageGroup: 'data',
    zipPath:
      'KenyanMauMau/app/src/main/java/com/kenyanmaumau/data/MauMauGameState.kt',
    content: gameStateKt,
  },
  {
    id: 'carditem',
    label: 'ui/components/CardItem.kt',
    packageGroup: 'ui/components',
    zipPath:
      'KenyanMauMau/app/src/main/java/com/kenyanmaumau/ui/components/CardItem.kt',
    content: cardItemKt,
  },
  {
    id: 'screen',
    label: 'ui/screens/MauMauScreen.kt',
    packageGroup: 'ui/screens',
    zipPath:
      'KenyanMauMau/app/src/main/java/com/kenyanmaumau/ui/screens/MauMauScreen.kt',
    content: screenKt,
  },
  {
    id: 'theme',
    label: 'ui/theme/Theme.kt',
    packageGroup: 'ui/theme',
    zipPath:
      'KenyanMauMau/app/src/main/java/com/kenyanmaumau/ui/theme/Theme.kt',
    content: themeKt,
  },
  {
    id: 'mainactivity',
    label: 'MainActivity.kt',
    packageGroup: 'root',
    zipPath: 'KenyanMauMau/app/src/main/java/com/kenyanmaumau/MainActivity.kt',
    content: mainActivityKt,
  },
  {
    id: 'appgradle',
    label: 'app/build.gradle.kts',
    packageGroup: 'gradle',
    zipPath: 'KenyanMauMau/app/build.gradle.kts',
    content: appBuildGradle,
  },
  {
    id: 'manifest',
    label: 'AndroidManifest.xml',
    packageGroup: 'gradle',
    zipPath: 'KenyanMauMau/app/src/main/AndroidManifest.xml',
    content: manifestXml,
  },
];

const EXTRA_ANDROID_FILES = [
  { path: 'KenyanMauMau/build.gradle.kts', content: rootBuildGradle },
  { path: 'KenyanMauMau/settings.gradle.kts', content: settingsGradle },
  {
    path: 'KenyanMauMau/app/src/main/res/values/strings.xml',
    content: stringsXml,
  },
  {
    path: 'KenyanMauMau/app/src/main/res/values/themes.xml',
    content: themesXml,
  },
];

export const KotlinSourceExplorer: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>('gamestate');
  const [copied, setCopied] = useState(false);

  const activeFile =
    PROJECT_FILES.find((f) => f.id === selectedId) ?? PROJECT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownloadZip = () => {
    const entries = [
      ...PROJECT_FILES.map((f) => ({ path: f.zipPath, content: f.content })),
      ...EXTRA_ANDROID_FILES,
    ];
    const blob = buildZipBlob(entries);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'KenyanMauMau-Android-Compose.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const lines = activeFile.content.split('\n');

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#D8A524]/25">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF7EE]">
            Native Android Kotlin Jetpack Compose Source
          </h1>
          <p className="mt-1.5 text-sm text-[#D7E2D4]">
            Complete modular Android project under package com.kenyanmaumau with
            Material 3 and StateFlow ViewModel.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D8A524] text-[#1A1400] text-sm font-bold hover:bg-[#F3CA52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download Android Project (.zip)</span>
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Package Tree Sidebar */}
        <aside className="lg:col-span-4 rounded-xl bg-[#0E270E] border border-[#D8A524]/25 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#D8A524]/20 flex items-center gap-2 text-xs font-semibold tracking-wide text-[#D8A524]">
            <FolderOpen className="w-4 h-4" />
            <span>com.kenyanmaumau</span>
          </div>
          <nav className="p-2 flex flex-col gap-1" aria-label="Kotlin project files">
            {PROJECT_FILES.map((file) => {
              const active = file.id === activeFile.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setSelectedId(file.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left text-sm transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#173B17] text-[#F3CA52] font-semibold'
                      : 'text-[#D7E2D4] hover:bg-[#173B17]/50 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <FileCode2 className="w-4 h-4 shrink-0 text-[#D8A524]/80" />
                    <span className="truncate font-mono-code text-xs sm:text-[13px]">
                      {file.label}
                    </span>
                  </span>
                  <span className="text-[11px] text-[#D7E2D4]/60 tabular-nums shrink-0">
                    {file.content.split('\n').length}L
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Source Code Viewer */}
        <div className="lg:col-span-8 rounded-xl bg-[#0A1D0A] border border-[#D8A524]/25 overflow-hidden">
          <div className="px-4 py-3 bg-[#0E270E] border-b border-[#D8A524]/20 flex items-center justify-between gap-4">
            <div className="truncate">
              <span className="font-mono-code text-xs sm:text-sm font-semibold text-[#FAF7EE]">
                {activeFile.zipPath}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#173B17] border border-[#D8A524]/40 text-xs font-semibold text-[#FAF7EE] hover:bg-[#1E4B1E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#F3CA52]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#D8A524]" />
                  <span>Copy File</span>
                </>
              )}
            </button>
          </div>

          <div className="max-h-[640px] overflow-auto p-4 font-mono-code text-xs leading-relaxed">
            <table className="w-full border-collapse">
              <tbody>
                {lines.map((line, index) => (
                  <tr key={index} className="hover:bg-[#173B17]/35">
                    <td className="select-none pr-4 text-right text-[#D7E2D4]/40 w-10 align-top tabular-nums">
                      {index + 1}
                    </td>
                    <td className="whitespace-pre text-[#E8EFE6]">{line}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
