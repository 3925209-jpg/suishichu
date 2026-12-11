import React from 'react';
import { POLLUTANTS, PollutantId } from '../data/pollutants';

interface LibraryViewProps {
  onSimulate: (id: PollutantId) => void;
  compact?: boolean;
  onSwitchToDetailed?: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  onSimulate,
  compact = false,
  onSwitchToDetailed,
}) => {
  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          {compact ? '汚濁成分のまとめ' : '汚濁成分の解説・対策図鑑'}
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          {compact
            ? '6種類の成分について、水との混ざり方・主な影響・対策のポイントを簡潔にまとめています。'
            : '各成分の水中での化学変化、日本の環境基準・水道水質基準、歴史的な教訓、そして現場でとられている具体的な浄化・予防対策をまとめています。'}
        </p>
      </div>

      {compact ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {POLLUTANTS.map((p) => (
            <article
              key={p.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    {p.simple.diseaseHint}
                  </span>
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: p.color }}
                    aria-hidden="true"
                  />
                </div>
                <h2 className="text-lg font-bold text-slate-900">{p.name}</h2>
                <div className="space-y-1.5 text-xs text-slate-700 pt-1">
                  <div>
                    <span className="text-slate-400">主な入り方: </span>
                    <span className="font-semibold text-slate-900">{p.simple.mainRoute}</span>
                  </div>
                  <p className="leading-relaxed">
                    <span className="text-slate-400">主な症状: </span>
                    {p.simple.symptomText}
                  </p>
                  <p className="leading-relaxed">
                    <span className="text-slate-400">防ぐ方法: </span>
                    {p.simple.preventionText}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSimulate(p.id)}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  動きを見る
                </button>
                {onSwitchToDetailed && (
                  <button
                    type="button"
                    onClick={onSwitchToDetailed}
                    className="text-xs text-slate-500 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                  >
                    くわしく見る
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {POLLUTANTS.map((p) => (
            <article
              key={p.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2">
                      <span>{p.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-700">{p.formula}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.sourceLabel}</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 mt-1">
                      {p.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSimulate(p.id)}
                    className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    シミュレーションへ
                  </button>
                </div>

                <div className="px-3.5 py-2.5 bg-slate-50 border border-slate-200/80 rounded-lg font-mono text-xs text-slate-800 overflow-x-auto">
                  {p.equation}
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {p.mixingDetails}
                </p>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <dt className="text-slate-500">基準値・目標値</dt>
                    <dd className="font-mono tabular-nums font-medium text-slate-900 mt-0.5">
                      {p.standardLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">環境中の残留性</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {p.persistenceYears}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">体内半減期</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {p.halfLifeInBody}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">特に影響を受けやすい層</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">
                      {p.vulnerableGroup}
                    </dd>
                  </div>
                </dl>

                <div className="pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-semibold text-slate-900">
                    社会的背景・教訓
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {p.historicalNote}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-semibold text-slate-900">
                    主な対策・浄化方法
                  </h3>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-700 list-disc list-inside">
                    {p.countermeasures.map((item) => (
                      <li key={item} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="text-xs text-slate-500 leading-relaxed max-w-3xl">
        ※ 本アプリのシミュレーション数値は環境省・厚生労働省の基準値や代表的な挙動特性をもとに作成した学習用モデルです。
      </p>
    </div>
  );
};
